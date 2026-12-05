/**
 * Operations shown to administrators (Settings → Application health) and used by the e-mail
 * alerts (alerts.ts): the latest published release, the backups the backup service wrote,
 * and the free space of the data volumes.
 *
 * Backups: docker-compose mounts ./backups read-only into the app (BACKUP_DIR=/backups).
 * Without it (Helm, Kubernetes) the panel says backups are not visible here.
 * Downloads use a link signed for 10 minutes, because a backup can be gigabytes and a browser
 * download cannot carry the Authorization header.
 */
import { createReadStream } from "node:fs";
import { readdir, stat, statfs } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { selfhostConfig } from "./config";
import { hmac, safeEqual } from "./crypto";

// ---------- latest release ----------

export type Release = {
  version: string;
  url: string;
  publishedAt: string;
  /** What changed: the titles under "What's Changed" in the release notes (at most 8). */
  changes?: string[];
};

/**
 * The pull-request titles of GitHub's generated release notes ("* <title> by @x in <url>"),
 * as plain text: no release bump, no control characters, at most 8 of at most 160 characters.
 */
export function releaseChanges(body: unknown): string[] {
  if (typeof body !== "string") return [];
  const at = body.indexOf("## What's Changed");
  if (at < 0) return [];
  const out: string[] = [];
  for (const line of body.slice(at).split("\n").slice(1)) {
    if (/^\s*#/.test(line)) break;
    const m =
      /^\s*[*-]\s+(.+?)(?:\s+by\s+@\S+)?(?:\s+in\s+https?:\/\/\S+)?\s*$/.exec(
        line,
      );
    if (!m) continue;
    // Plain text only: control characters dropped.
    const title = [...m[1]!]
      .filter((c) => c.charCodeAt(0) > 0x1f && c.charCodeAt(0) !== 0x7f)
      .join("")
      .trim()
      .slice(0, 160);
    if (!title || /^release v?\d+\.\d+\.\d+$/i.test(title)) continue;
    out.push(title);
    if (out.length === 8) break;
  }
  return out;
}

const REPO = () =>
  process.env["UPDATE_REPO"]?.trim() || "E20E-Tools/ea-hub-selfhost";
let releaseCache:
  { at: number; ttl: number; value: Release | null } | undefined;

/** Numeric x.y.z comparison: true when `candidate` is newer than `current`. */
export function isNewer(candidate: string, current: string): boolean {
  const parse = (v: string) =>
    /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v.trim())?.slice(1).map(Number);
  const a = parse(candidate);
  const b = parse(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i]! > b[i]!;
  return false;
}

/**
 * The latest release on GitHub, cached for 6 hours (1 hour after a failure). Off with
 * UPDATE_CHECK=false (air-gapped installations); then and on any error: null.
 */
export async function latestRelease(now = Date.now()): Promise<Release | null> {
  if ((process.env["UPDATE_CHECK"] ?? "").trim().toLowerCase() === "false")
    return null;
  if (releaseCache && now - releaseCache.at < releaseCache.ttl)
    return releaseCache.value;
  let value: Release | null = null;
  try {
    const res = await fetch(
      `https://api.github.com/repos/${REPO()}/releases/latest`,
      {
        headers: {
          accept: "application/vnd.github+json",
          "user-agent": "ea-hub-selfhost",
        },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (res.ok) {
      const body = (await res.json()) as Record<string, unknown>;
      const version = String(body["tag_name"] ?? "").replace(/^v/, "");
      if (/^\d+\.\d+\.\d+$/.test(version))
        value = {
          version,
          url: String(body["html_url"] ?? ""),
          publishedAt: String(body["published_at"] ?? ""),
          changes: releaseChanges(body["body"]),
        };
    }
  } catch {
    value = null;
  }
  releaseCache = { at: now, ttl: (value ? 6 : 1) * 3600_000, value };
  return value;
}

export function resetReleaseCache(): void {
  releaseCache = undefined;
}

// ---------- backups ----------

const BACKUP_NAME = /^\d{4}-\d{2}-\d{2}_\d{4}$/;
const BACKUP_FILES = [
  "database.dump",
  "storage.tar.gz",
  "database.dump.enc",
  "storage.tar.gz.enc",
] as const;

export type Backup = {
  name: string;
  /** When it was taken (from the folder name, UTC). */
  takenAt: string;
  size: number;
  /** Files in the backups folder here, which an admin can download (empty on Kubernetes). */
  files: { name: string; size: number }[];
  /** Weekly restore test (backup.sh verify): true passed, false failed, null not tested/skipped. */
  verifyOk?: boolean | null;
  verifiedAt?: string | null;
  verifyDetail?: string | null;
  /** When the off-server copy finished (offsite.ts), or why it did not. */
  offsiteAt?: string | null;
  offsiteDetail?: string | null;
};

export function backupDir(): string | null {
  return process.env["BACKUP_DIR"]?.trim() || null;
}

function takenAt(name: string): string {
  const [d, t] = name.split("_");
  return `${d}T${t!.slice(0, 2)}:${t!.slice(2)}:00Z`;
}

/** Finished backups in the folder, newest first. null when the folder is not mounted here. */
export async function folderBackups(): Promise<Backup[] | null> {
  const dir = backupDir();
  if (!dir) return null;
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return null;
  }
  const out: Backup[] = [];
  for (const name of names.filter((n) => BACKUP_NAME.test(n))) {
    const files: { name: string; size: number }[] = [];
    for (const file of BACKUP_FILES) {
      try {
        const s = await stat(path.join(dir, name, file));
        if (s.isFile()) files.push({ name: file, size: s.size });
      } catch {
        /* not there */
      }
    }
    if (files.length)
      out.push({
        name,
        takenAt: takenAt(name),
        size: files.reduce((a, f) => a + f.size, 0),
        files,
      });
  }
  return out.sort((a, b) => b.name.localeCompare(a.name));
}

type BackupRow = {
  name: string;
  taken_at: string;
  size_bytes: string | number | null;
  verified_at: string | null;
  verify_ok: boolean | null;
  verify_detail: string | null;
  offsite_at: string | null;
  offsite_detail: string | null;
};

/** The history backup.sh records (selfhost.backups); null when it cannot be read. */
export async function databaseBackups(): Promise<BackupRow[] | null> {
  try {
    const { db } = await import("./db");
    return await db().unsafe<BackupRow[]>(
      `select name, taken_at::text, size_bytes, verified_at::text, verify_ok, verify_detail, offsite_at::text, offsite_detail
         from selfhost.backups order by name desc limit 60`,
    );
  } catch {
    return null;
  }
}

/** The folder (downloadable files) and the database history, newest first. */
export function mergeBackups(
  folder: Backup[] | null,
  rows: BackupRow[] | null,
): Backup[] | null {
  // No folder and no recorded backup: this installation has no backup service (cloud
  // templates, Helm with backup.enabled=false). null, so nothing warns about missing backups.
  if (!folder && !rows?.length) return null;
  const byName = new Map<string, Backup>();
  for (const b of folder ?? []) byName.set(b.name, { ...b });
  for (const r of rows ?? []) {
    if (!BACKUP_NAME.test(r.name)) continue;
    const here = byName.get(r.name);
    // On a server with the folder, a backup that is gone from it (kept days passed) is gone.
    if (folder && !here) continue;
    byName.set(r.name, {
      name: r.name,
      takenAt: here?.takenAt ?? takenAt(r.name),
      size: here?.size ?? Number(r.size_bytes ?? 0),
      files: here?.files ?? [],
      verifyOk: r.verify_ok,
      verifiedAt: r.verified_at,
      verifyDetail: r.verify_detail,
      offsiteAt: r.offsite_at,
      offsiteDetail: r.offsite_detail,
    });
  }
  return [...byName.values()].sort((a, b) => b.name.localeCompare(a.name));
}

/**
 * All known backups, newest first: the folder where it is mounted (Docker Compose) and the
 * history backup.sh records in the database (also on Kubernetes). null when neither is there.
 */
export async function listBackups(): Promise<Backup[] | null> {
  return mergeBackups(await folderBackups(), await databaseBackups());
}

/** The newest restore test, or null when none has run. */
export function latestRestoreTest(backups: Backup[] | null): Backup | null {
  return backups?.find((b) => b.verifiedAt) ?? null;
}

const LINK_SECONDS = 600;

function linkSignature(name: string, file: string, exp: number): string {
  return hmac(
    selfhostConfig().storageSigningKey,
    `backup:${name}/${file}:${exp}`,
  );
}

/** A download URL for one backup file, valid for 10 minutes. */
export function backupLink(
  name: string,
  file: string,
  now = Date.now(),
): string | null {
  if (
    !BACKUP_NAME.test(name) ||
    !(BACKUP_FILES as readonly string[]).includes(file)
  )
    return null;
  const exp = Math.floor(now / 1000) + LINK_SECONDS;
  const q = new URLSearchParams({
    name,
    file,
    exp: String(exp),
    sig: linkSignature(name, file, exp),
  });
  return `/api/selfhost/backups/download?${q.toString()}`;
}

/** GET /api/selfhost/backups/download?name&file&exp&sig: streams the file. */
export async function serveBackupFile(url: URL): Promise<Response> {
  const name = url.searchParams.get("name") ?? "";
  const file = url.searchParams.get("file") ?? "";
  const exp = Number(url.searchParams.get("exp") ?? 0);
  const sig = url.searchParams.get("sig") ?? "";
  const dir = backupDir();
  const refuse = (status: number, message: string) =>
    Response.json({ message }, { status });
  if (
    !dir ||
    !BACKUP_NAME.test(name) ||
    !(BACKUP_FILES as readonly string[]).includes(file) ||
    !Number.isInteger(exp)
  )
    return refuse(404, "Not found");
  if (exp < Date.now() / 1000) return refuse(403, "Link expired");
  if (!safeEqual(sig, linkSignature(name, file, exp)))
    return refuse(403, "Bad signature");
  const full = path.join(dir, name, file);
  let size: number;
  try {
    const s = await stat(full);
    if (!s.isFile()) return refuse(404, "Not found");
    size = s.size;
  } catch {
    return refuse(404, "Not found");
  }
  const body = Readable.toWeb(createReadStream(full)) as ReadableStream;
  return new Response(body, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(size),
      "content-disposition": `attachment; filename="ea-hub-backup-${name}-${file}"`,
      "cache-control": "no-store",
    },
  });
}

// ---------- disk space ----------

export type Disk = {
  label: "storage" | "backups";
  free: number;
  total: number;
};

/** Free and total bytes of the uploads volume and, when mounted, the backups folder. */
export async function diskSpace(): Promise<Disk[]> {
  const out: Disk[] = [];
  const places: [Disk["label"], string | null][] = [
    ["storage", selfhostConfig().storageDir],
    ["backups", backupDir()],
  ];
  for (const [label, dir] of places) {
    if (!dir) continue;
    try {
      const s = await statfs(dir);
      out.push({ label, free: s.bavail * s.bsize, total: s.blocks * s.bsize });
    } catch {
      /* not mounted */
    }
  }
  return out;
}

/** Below this share of free space the panel and the alerts warn. */
export const LOW_DISK = 0.1;
/** A daily backup older than this counts as missing. */
export const BACKUP_MAX_AGE_HOURS = 26;
