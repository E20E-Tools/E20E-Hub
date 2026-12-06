/**
 * Off-server copies of the backups, set in the admin panel (Settings → Application health →
 * Mail and keys → Off-server backup copies): any S3-compatible storage (AWS S3, Backblaze B2,
 * Cloudflare R2, Wasabi, MinIO, DigitalOcean Spaces…).
 *
 * Every hour the app copies each finished backup in the backups folder to
 * <bucket>/<prefix>/<backup name>/<file>; files already there are skipped, files over 64 MB go
 * up in parts (S3 multipart upload). With backup encryption on, only the *.enc files leave the
 * server. The result is recorded in selfhost.backups (offsite_at / offsite_detail), which the
 * panel shows and the alerts read. One replica copies at a time (a row in selfhost.alerts).
 * Docker Compose only (it needs the backups folder); on Kubernetes use backup.offsite (rclone).
 *
 * Besides S3 (OFFSITE_KIND empty or "s3"), the destination can be SFTP, SMB, WebDAV or a
 * folder where an NFS share is mounted (OFFSITE_KIND sftp | smb | webdav | folder): those go
 * through rclone (rclone.ts). When the destination changes, every backup counts as not copied
 * again, so the panel never shows a copy in a place it never reached.
 */
import { createHash } from "node:crypto";
import { open } from "node:fs/promises";
import path from "node:path";
import { db } from "./db";
import { backupDir, folderBackups } from "./ops";
import {
  checkFolder,
  COMMON_FLAGS,
  prepare,
  TEST_FLAGS,
  rcloneError,
  rcloneTarget,
  runRclone,
  type RcloneTarget,
} from "./rclone";
import { objectUrl, signRequest, type S3Settings } from "./s3";
import { fetchHostKey, parseHostKey, type HostKey } from "./ssh-hostkey";

const PART = 64 * 1024 * 1024;
const EMPTY_SHA256 =
  "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
/** Leave a just-written backup alone for a while: encryption replaces its files first. */
const SETTLE_MINUTES = 10;

const sha256 = (data: Buffer | string) =>
  createHash("sha256").update(data).digest("hex");

export function offsiteSettings(): (S3Settings & { prefix: string }) | null {
  const env = (k: string) => process.env[k]?.trim() ?? "";
  const bucket = env("OFFSITE_S3_BUCKET");
  const accessKeyId = env("OFFSITE_S3_ACCESS_KEY_ID");
  const secretAccessKey = env("OFFSITE_S3_SECRET_ACCESS_KEY");
  if (!bucket || !accessKeyId || !secretAccessKey) return null;
  const endpoint = env("OFFSITE_S3_ENDPOINT").replace(/\/+$/, "");
  return {
    bucket,
    region: env("OFFSITE_S3_REGION") || (endpoint ? "auto" : "us-east-1"),
    endpoint,
    accessKeyId,
    secretAccessKey,
    forcePathStyle: Boolean(endpoint),
    prefix:
      env("OFFSITE_S3_PREFIX").replace(/^\/+|\/+$/g, "") || "ea-hub-backups",
  };
}

export type OffsiteTarget =
  | {
      kind: "s3";
      s3: S3Settings & { prefix: string };
      label: string;
      identity: string;
    }
  | RcloneTarget;

/** The chosen kind: OFFSITE_KIND, else S3 when its settings are there (older versions). */
export function offsiteKind(): string {
  const kind = process.env["OFFSITE_KIND"]?.trim() ?? "";
  return kind || (offsiteSettings() ? "s3" : "");
}

/** The destination in use, or null when off-server copies are not set (or not complete). */
export function offsiteTarget(): OffsiteTarget | null {
  const kind = offsiteKind();
  if (kind === "s3") {
    const s = offsiteSettings();
    if (!s) return null;
    return {
      kind,
      s3: s,
      label: `${s.endpoint || "AWS S3"} · ${s.bucket}/${s.prefix}/`,
      identity: `s3 ${s.endpoint} ${s.bucket}/${s.prefix}`,
    };
  }
  return rcloneTarget(kind);
}

/**
 * Records which destination the copies went to: when it changes, every backup counts as
 * not copied again (files already at the new place are skipped, so nothing is sent twice).
 */
export async function syncOffsiteTarget(): Promise<void> {
  const t = offsiteTarget();
  const id = t ? sha256(t.identity).slice(0, 16) : "none";
  const rows = await db().unsafe<{ detail: string }[]>(
    "select detail from selfhost.alerts where kind = 'offsite:target'",
  );
  if (rows[0]?.detail === id) return;
  if (rows.length)
    await db().unsafe(
      "update selfhost.backups set offsite_at = null, offsite_detail = null where offsite_at is not null or offsite_detail is not null",
    );
  await db().unsafe(
    `insert into selfhost.alerts (kind, detail, sent_at) values ('offsite:target', $1, now())
     on conflict (kind) do update set detail = excluded.detail, sent_at = now()`,
    [id],
  );
}

async function request(
  s: S3Settings,
  method: "GET" | "PUT" | "POST" | "HEAD" | "DELETE",
  key: string,
  query: Record<string, string> = {},
  body?: Buffer,
  timeoutMs = 120_000,
): Promise<Response> {
  const url = objectUrl(s, key);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  const headers = signRequest(
    s,
    method,
    url,
    body ? sha256(body) : EMPTY_SHA256,
  );
  const init: RequestInit = {
    method,
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  };
  if (body) init.body = new Uint8Array(body);
  return fetch(url, init);
}

async function check(res: Response, what: string): Promise<string> {
  const text = await res.text().catch(() => "");
  // S3 can answer 200 with an <Error> body (CompleteMultipartUpload).
  if (res.ok && !/<Error>/.test(text)) return text;
  const code = /<Code>([^<]+)<\/Code>/.exec(text)?.[1] ?? res.statusText;
  throw new Error(`${what}: HTTP ${res.status} ${code}`);
}

async function exists(
  s: S3Settings,
  key: string,
  size: number,
): Promise<boolean> {
  const res = await request(s, "HEAD", key, {}, undefined, 30_000);
  await res.body?.cancel();
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`check ${key}: HTTP ${res.status}`);
  return Number(res.headers.get("content-length") ?? -1) === size;
}

/** Uploads one file: one PUT up to 64 MB, else a multipart upload (aborted on failure). */
export async function uploadFile(
  s: S3Settings,
  key: string,
  file: string,
  size: number,
): Promise<void> {
  const fh = await open(file, "r");
  try {
    const read = async (pos: number, len: number) => {
      const buf = Buffer.alloc(len);
      const { bytesRead } = await fh.read(buf, 0, len, pos);
      return buf.subarray(0, bytesRead);
    };
    if (size <= PART) {
      await check(
        await request(s, "PUT", key, {}, await read(0, size), 600_000),
        `upload ${key}`,
      );
      return;
    }
    const init = await check(
      await request(s, "POST", key, { uploads: "" }),
      `start ${key}`,
    );
    const uploadId = /<UploadId>([^<]+)<\/UploadId>/.exec(init)?.[1];
    if (!uploadId) throw new Error(`start ${key}: no UploadId`);
    try {
      const parts: string[] = [];
      for (let n = 1, pos = 0; pos < size; n++, pos += PART) {
        const res = await request(
          s,
          "PUT",
          key,
          { partNumber: String(n), uploadId },
          await read(pos, Math.min(PART, size - pos)),
          600_000,
        );
        await check(res, `upload ${key} part ${n}`);
        const etag = res.headers.get("etag");
        if (!etag) throw new Error(`upload ${key} part ${n}: no ETag`);
        parts.push(
          `<Part><PartNumber>${n}</PartNumber><ETag>${etag}</ETag></Part>`,
        );
      }
      const xml = Buffer.from(
        `<CompleteMultipartUpload>${parts.join("")}</CompleteMultipartUpload>`,
      );
      await check(
        await request(s, "POST", key, { uploadId }, xml, 300_000),
        `finish ${key}`,
      );
    } catch (error) {
      await request(s, "DELETE", key, { uploadId })
        .then((r) => r.body?.cancel())
        .catch(() => {});
      throw error;
    }
  } finally {
    await fh.close();
  }
}

export type OffsiteTest =
  | { ok: string }
  /** SFTP: the server's key, to be trusted in the panel first (or it changed: `changed`). */
  | { ok: null; hostKey: HostKey; changed: boolean };

/**
 * Writes and removes a small file at the destination: proves the address, sign-in and
 * permissions work. SFTP: first compares the server's key with the trusted one.
 */
export async function testOffsite(): Promise<OffsiteTest> {
  const t = offsiteTarget();
  if (!t) {
    const kind = offsiteKind();
    throw new Error(
      kind && kind !== "s3"
        ? "fill in the destination's settings first"
        : "set the bucket and both keys first",
    );
  }
  if (t.kind === "s3") return { ok: await testS3(t.s3) };
  if (t.kind === "folder") await checkFolder(backupDir() ?? "/backups");
  if (t.kind === "sftp") {
    const key = await fetchHostKey(t.host!, t.port!);
    const saved = parseHostKey(t.settings["host_key"] ?? "");
    const same =
      saved?.type === key.type && saved.blob === key.line.split(" ")[2];
    if (!same) return { ok: null, hostKey: key, changed: Boolean(saved) };
  }
  const { env, cleanup } = await prepare(t);
  try {
    const file = `${t.remote}/.ea-hub-connection-test`;
    let r = await runRclone(["rcat", file, ...TEST_FLAGS], env, {
      input: new Date().toISOString(),
      timeoutMs: 120_000,
    });
    if (r.code) throw new Error(`write: ${rcloneError(r)}`);
    r = await runRclone(["deletefile", file, ...TEST_FLAGS], env, {
      timeoutMs: 120_000,
    });
    if (r.code) throw new Error(`delete: ${rcloneError(r)}`);
  } finally {
    await cleanup();
  }
  return { ok: t.label };
}

async function testS3(s: S3Settings & { prefix: string }): Promise<string> {
  const key = `${s.prefix}/.ea-hub-connection-test`;
  await check(
    await request(
      s,
      "PUT",
      key,
      {},
      Buffer.from(new Date().toISOString()),
      30_000,
    ),
    "write",
  );
  await check(await request(s, "DELETE", key, {}, undefined, 30_000), "delete");
  return `${s.endpoint || "AWS S3"} · ${s.bucket}/${s.prefix}/`;
}

// ---------- deleting old copies there (OFFSITE_KEEP_DAYS) ----------

const BACKUP_NAME = /^\d{4}-\d{2}-\d{2}_\d{4}$/;
/** The newest copies there are never deleted, however old. */
const KEEP_AT_LEAST = 3;
const DAY = 86_400_000;
const nameTime = (n: string) =>
  Date.parse(`${n.slice(0, 10)}T${n.slice(11, 13)}:${n.slice(13)}:00Z`);

/** Days to keep copies at the destination, or null: keep them all (the default). */
export function offsiteKeepDays(): number | null {
  const raw = process.env["OFFSITE_KEEP_DAYS"]?.trim() ?? "";
  if (!/^\d{1,4}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 7 && n <= 3650 ? n : null;
}

/**
 * The backup folders at the destination to delete: older than `keepDays`, never the newest
 * three, and none at all when no copy there is newer than that (copies stopped arriving:
 * a broken backup must never empty the only place left).
 */
export function expiredCopies(
  names: string[],
  keepDays: number,
  now: number,
): string[] {
  const cutoff = now - keepDays * DAY;
  const sorted = [...new Set(names.filter((n) => BACKUP_NAME.test(n)))]
    .sort()
    .reverse();
  if (!sorted.some((n) => nameTime(n) >= cutoff)) return [];
  return sorted.slice(KEEP_AT_LEAST).filter((n) => nameTime(n) < cutoff);
}

async function s3List(
  s: S3Settings,
  prefix: string,
  delimiter: boolean,
): Promise<{ prefixes: string[]; keys: string[] }> {
  const prefixes: string[] = [];
  const keys: string[] = [];
  let token = "";
  do {
    const q: Record<string, string> = { "list-type": "2", prefix };
    if (delimiter) q["delimiter"] = "/";
    if (token) q["continuation-token"] = token;
    const xml = await check(
      await request(s, "GET", "", q, undefined, 60_000),
      `list ${prefix}`,
    );
    for (const m of xml.matchAll(
      /<CommonPrefixes>\s*<Prefix>([^<]*)<\/Prefix>/g,
    ))
      prefixes.push(m[1]!);
    for (const m of xml.matchAll(/<Contents>[\s\S]*?<Key>([^<]*)<\/Key>/g))
      keys.push(m[1]!);
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml)
      ? (/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/.exec(
          xml,
        )?.[1] ?? "")
      : "";
  } while (token);
  return { prefixes, keys };
}

/** Deletes the expired backup folders at the destination; returns their names. */
async function pruneOffsite(
  t: OffsiteTarget,
  keepDays: number,
  now: number,
  rcEnv: () => Promise<Record<string, string>>,
): Promise<string[]> {
  const removed: string[] = [];
  if (t.kind === "s3") {
    const base = `${t.s3.prefix}/`;
    // Every object under the prefix (no delimiter: not every S3 service groups by it).
    const { keys: all } = await s3List(t.s3, base, false);
    const names = all
      .map((k) => k.slice(base.length).split("/"))
      .filter((p) => p.length > 1)
      .map((p) => p[0]!);
    for (const name of expiredCopies(names, keepDays, now)) {
      const folder = `${base}${name}/`;
      const keys = all.filter((k) => k.startsWith(folder));
      for (const key of keys) {
        // Only the backup's own files: never anything else in the bucket.
        if (
          !key.startsWith(folder) ||
          !/^[\w.-]+$/.test(key.slice(folder.length))
        )
          continue;
        await check(
          await request(t.s3, "DELETE", key, {}, undefined, 60_000),
          `delete ${key}`,
        );
      }
      removed.push(name);
      await keepLock();
    }
    return removed;
  }
  const env = await rcEnv();
  const list = await runRclone(
    ["lsf", t.remote, "--dirs-only", ...COMMON_FLAGS],
    env,
    { timeoutMs: 600_000 },
  );
  if (list.code) {
    // Nothing copied there yet: nothing to delete.
    if (/not found|doesn't exist|no such file/i.test(list.stderr)) return [];
    throw new Error(`list: ${rcloneError(list)}`);
  }
  const names = list.stdout.split("\n").map((l) => l.trim().replace(/\/$/, ""));
  for (const name of expiredCopies(names, keepDays, now)) {
    const r = await runRclone(
      ["purge", `${t.remote}/${name}`, ...COMMON_FLAGS],
      env,
      { timeoutMs: 3600_000 },
    );
    if (r.code) throw new Error(`delete ${name}: ${rcloneError(r)}`);
    removed.push(name);
    await keepLock();
  }
  return removed;
}

/** Only one replica copies at a time (released after an hour at the latest). */
async function lock(): Promise<boolean> {
  const rows = await db().unsafe(
    `insert into selfhost.alerts as a (kind, detail, sent_at) values ('job:offsite', 'running', now())
     on conflict (kind) do update set detail = 'running', sent_at = now()
     where a.detail <> 'running' or a.sent_at < now() - interval '1 hour'
     returning kind`,
  );
  return rows.length > 0;
}
async function keepLock(): Promise<void> {
  await db().unsafe(
    "update selfhost.alerts set sent_at = now() where kind = 'job:offsite'",
  );
}
async function unlock(): Promise<void> {
  await db().unsafe(
    "update selfhost.alerts set detail = 'idle' where kind = 'job:offsite'",
  );
}

let running = false;

/** What one round did: copied there, deleted there (OFFSITE_KEEP_DAYS), or `busy`. */
export type OffsiteRound = {
  copied: string[];
  removed: string[];
  busy: boolean;
};

/** Copies what is missing. `busy`: another round (here or on another replica) is copying. */
export async function runOffsite(now = Date.now()): Promise<OffsiteRound> {
  if (running) return { copied: [], removed: [], busy: true };
  running = true;
  try {
    return await offsiteRound(now);
  } finally {
    running = false;
  }
}

async function offsiteRound(now: number): Promise<OffsiteRound> {
  const idle = { copied: [], removed: [], busy: false };
  const t = offsiteTarget();
  if (!t || !backupDir()) return idle;
  await syncOffsiteTarget();
  const backups = await folderBackups();
  if (!backups?.length) return idle;
  const keepDays = offsiteKeepDays();
  // A backup older than the copies kept there is not sent (it would be deleted again).
  const cutoff = keepDays ? now - keepDays * DAY : -Infinity;
  const done = new Set(
    (
      await db().unsafe<{ name: string }[]>(
        "select name from selfhost.backups where offsite_at is not null",
      )
    ).map((r) => r.name),
  );
  const todo = backups.filter(
    (b) =>
      !done.has(b.name) &&
      now - Date.parse(b.takenAt) > SETTLE_MINUTES * 60_000 &&
      Date.parse(b.takenAt) >= cutoff,
  );
  if (!todo.length && keepDays === null) return idle;
  if (!(await lock())) return { ...idle, busy: true };
  // With encryption on (BACKUP_PUBLIC_KEY), plain files never leave the server: a backup is
  // copied once its *.enc files are there.
  const encryptionOn = Boolean(process.env["BACKUP_PUBLIC_KEY"]?.trim());
  const copied: string[] = [];
  let removed: string[] = [];
  let failed = false;
  // One large file can take longer than the lock's hour: keep it while the round runs.
  const beat = setInterval(() => void keepLock().catch(() => {}), 300_000);
  beat.unref?.();
  let rc: Awaited<ReturnType<typeof prepare>> | null = null;
  try {
    for (const b of todo) {
      const encrypted =
        encryptionOn || b.files.some((f) => f.name.endsWith(".enc"));
      const files = b.files.filter(
        (f) => f.name.endsWith(".enc") === encrypted,
      );
      if (!files.length) continue; // not encrypted yet: the next round
      try {
        if (t.kind === "s3") {
          for (const f of files) {
            const key = `${t.s3.prefix}/${b.name}/${f.name}`;
            if (!(await exists(t.s3, key, f.size)))
              await uploadFile(
                t.s3,
                key,
                path.join(backupDir()!, b.name, f.name),
                f.size,
              );
            await keepLock(); // a long copy keeps the other replicas out
          }
        } else {
          if (!rc) {
            if (t.kind === "folder") await checkFolder(backupDir()!);
            rc = await prepare(t);
          }
          // Files already there with the same size and time are skipped.
          const r = await runRclone(
            [
              "copy",
              path.join(backupDir()!, b.name),
              `${t.remote}/${b.name}`,
              "--files-from-raw",
              "-",
              ...COMMON_FLAGS,
            ],
            rc.env,
            {
              input: files.map((f) => f.name).join("\n") + "\n",
              // A large file on a slow link may take hours; rclone's own --timeout ends a stall.
              timeoutMs: 24 * 3600_000,
            },
          );
          if (r.code) throw new Error(rcloneError(r));
          await keepLock();
        }
        await db().unsafe(
          `insert into selfhost.backups (name, taken_at, offsite_at) values ($1, $2::timestamptz, now())
           on conflict (name) do update set offsite_at = now(), offsite_detail = null`,
          [b.name, b.takenAt],
        );
        copied.push(b.name);
      } catch (error) {
        const reason = String((error as Error)?.message ?? error).slice(0, 300);
        await db().unsafe(
          `insert into selfhost.backups (name, taken_at, offsite_detail) values ($1, $2::timestamptz, $3)
           on conflict (name) do update set offsite_detail = excluded.offsite_detail`,
          [b.name, b.takenAt, reason],
        );
        console.error(
          `[selfhost] off-server copy of ${b.name} failed: ${reason}`,
        );
        failed = true;
        break; // the same problem would fail the older ones too
      }
    }
    // Old copies there go only after a round that reached the place without an error.
    if (keepDays !== null && !failed) {
      try {
        removed = await pruneOffsite(t, keepDays, now, async () => {
          if (!rc) {
            if (t.kind === "folder") await checkFolder(backupDir()!);
            rc = await prepare(t as RcloneTarget);
          }
          return rc.env;
        });
        if (removed.length)
          console.log(
            `[selfhost] off-server copies older than ${keepDays} days deleted: ${removed.join(", ")}`,
          );
      } catch (error) {
        console.error(
          `[selfhost] deleting old off-server copies failed: ${String((error as Error)?.message ?? error).slice(0, 300)}`,
        );
      }
    }
  } finally {
    clearInterval(beat);
    await rc?.cleanup();
    await unlock();
  }
  return { copied, removed, busy: false };
}

let timer: ReturnType<typeof setInterval> | undefined;
export function startOffsite(): void {
  if (timer) return;
  const round = () =>
    void runOffsite().catch((e) => {
      if ((e as { code?: string })?.code !== "42P01")
        console.error(
          `[selfhost] off-server copies: ${(e as Error)?.message ?? e}`,
        );
    });
  setTimeout(round, 120_000).unref?.();
  timer = setInterval(round, 3600_000);
  timer.unref?.();
}
