/**
 * Off-server copies to SFTP, SMB (Windows share, NAS), WebDAV (Nextcloud, ownCloud…) and a
 * folder on the server where an NFS share or a second disk is mounted. The app image carries
 * the rclone binary; it runs as a child process with only its own settings in its environment
 * (never the app's), so database passwords and keys never reach it.
 *
 * Settings come from the admin panel (integrations.ts: OFFSITE_KIND, OFFSITE_REMOTE_*), the
 * S3 kind stays in offsite.ts (no rclone needed).
 */
import { spawn } from "node:child_process";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { algorithmsFor, parseHostKey } from "./ssh-hostkey";

export type RcloneKind = "sftp" | "smb" | "webdav" | "folder";

export type RcloneTarget = {
  kind: RcloneKind;
  /** rclone remote path, e.g. "dest:backups/ea-hub" or "/offsite-folder/ea-hub". */
  remote: string;
  /** Shown in the panel: no secrets. */
  label: string;
  /** Settings without secrets: a change means a new destination. */
  identity: string;
  host?: string;
  port?: number;
  /** The settings, secrets included: for the child's environment only. */
  settings: Record<string, string>;
};

/** Where docker-compose mounts the host's offsite folder (an NFS share or a second disk). */
export const folderMount = () =>
  process.env["OFFSITE_FOLDER_MOUNT"]?.trim() || "/offsite-folder";

const env = (k: string) => process.env[k]?.trim() ?? "";
const cleanPath = (p: string) => p.replace(/^\/+|\/+$/g, "");

export class OffsiteSetupError extends Error {}

/** The destination from the panel settings, or null when none is chosen. */
export function rcloneTarget(kind: string): RcloneTarget | null {
  const host = env("OFFSITE_REMOTE_HOST");
  const user = env("OFFSITE_REMOTE_USER");
  const pass = env("OFFSITE_REMOTE_PASSWORD");
  const sub = cleanPath(env("OFFSITE_REMOTE_PATH"));
  const port = Number(env("OFFSITE_REMOTE_PORT")) || 0;
  switch (kind) {
    case "sftp": {
      const key = env("OFFSITE_REMOTE_SSH_KEY");
      if (!host || !user || (!pass && !key)) return null;
      const p = port || 22;
      const dir = sub || "ea-hub-backups";
      return {
        kind,
        host,
        port: p,
        remote: `dest:${dir}`,
        label: `sftp://${user}@${host}:${p}/${dir}/`,
        identity: `sftp ${user}@${host}:${p}/${dir}`,
        settings: {
          type: "sftp",
          host,
          port: String(p),
          user,
          ...(pass ? { pass } : {}),
          ...(key ? { key_pem: key } : {}),
          host_key: env("OFFSITE_REMOTE_HOST_KEY"),
        },
      };
    }
    case "smb": {
      // The path starts with the share name: "backups" or "backups/ea-hub".
      if (!host || !user || !pass || !sub) return null;
      const p = port || 445;
      const domain = env("OFFSITE_REMOTE_DOMAIN");
      return {
        kind,
        host,
        port: p,
        remote: `dest:${sub}`,
        label: `smb://${host}${p === 445 ? "" : `:${p}`}/${sub}/`,
        identity: `smb ${domain ? `${domain}\\` : ""}${user}@${host}:${p}/${sub}`,
        settings: {
          type: "smb",
          host,
          port: String(p),
          user,
          pass,
          ...(domain ? { domain } : {}),
        },
      };
    }
    case "webdav": {
      const url = env("OFFSITE_REMOTE_URL").replace(/\/+$/, "");
      if (!url) return null;
      const dir = sub || "ea-hub-backups";
      const vendor = env("OFFSITE_REMOTE_VENDOR") || "other";
      return {
        kind,
        remote: `dest:${dir}`,
        label: `${url}/${dir}/`,
        identity: `webdav ${user}@${url}/${dir}`,
        settings: {
          type: "webdav",
          url,
          vendor,
          ...(user ? { user } : {}),
          ...(pass ? { pass } : {}),
        },
      };
    }
    case "folder": {
      const dir = sub || "ea-hub-backups";
      const remote = path.posix.join(folderMount(), dir);
      return {
        kind,
        remote,
        label: `${remote}/`,
        identity: `folder ${remote}`,
        settings: {},
      };
    }
    default:
      return null;
  }
}

type Run = { code: number; stdout: string; stderr: string };

/** Runs rclone with an argument list (no shell) and only the given environment. */
export function runRclone(
  args: string[],
  childEnv: Record<string, string>,
  { input, timeoutMs = 3600_000 }: { input?: string; timeoutMs?: number } = {},
): Promise<Run> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.env["RCLONE_BIN"] || "rclone", args, {
      env: {
        PATH: process.env["PATH"] ?? "/usr/local/bin:/usr/bin:/bin",
        HOME: os.tmpdir(),
        // No config file: the remote comes from RCLONE_CONFIG_DEST_* only.
        RCLONE_CONFIG: path.join(os.tmpdir(), "ea-hub-no-rclone.conf"),
        ...childEnv,
      },
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const cap = (s: string, add: Buffer) => (s + add.toString()).slice(-64_000);
    child.stdout.on("data", (d: Buffer) => (stdout = cap(stdout, d)));
    child.stderr.on("data", (d: Buffer) => (stderr = cap(stderr, d)));
    const timer = setTimeout(() => child.kill("SIGTERM"), timeoutMs);
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(
        (e as NodeJS.ErrnoException).code === "ENOENT"
          ? new OffsiteSetupError(
              "rclone is not in this image (update E20E-Hub to 1.4.9 or later)",
            )
          : e,
      );
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr });
    });
    child.stdin.end(input ?? "");
  });
}

/** rclone keeps passwords "obscured" in its settings; plain text would fail to sign in. */
async function obscure(secret: string): Promise<string> {
  const r = await runRclone(
    ["obscure", "-"],
    {},
    {
      input: secret + "\n",
      timeoutMs: 30_000,
    },
  );
  if (r.code !== 0) throw new Error("rclone obscure failed");
  return r.stdout.trim();
}

/** The last useful rclone error lines, without secrets (rclone does not print them). */
export function rcloneError(r: Run): string {
  const lines = r.stderr
    .split("\n")
    .map((l) => l.replace(/^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d /, "").trim())
    .filter((l) => l && !/^NOTICE: Config file .* not found/.test(l));
  const errors = lines.filter((l) =>
    /ERROR|Failed|error|denied|refused/i.test(l),
  );
  return (
    (errors.length ? errors : lines).slice(-3).join(" · ").slice(0, 300) ||
    `rclone exited with ${r.code}`
  );
}

/**
 * Prepares one rclone run: the child's environment and a private folder (known_hosts for
 * SFTP), removed by `cleanup`.
 */
export async function prepare(
  t: RcloneTarget,
): Promise<{ env: Record<string, string>; cleanup: () => Promise<void> }> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "ea-hub-rclone-"));
  const cleanup = () => rm(dir, { recursive: true, force: true });
  try {
    const out: Record<string, string> = {};
    const set = (k: string, v: string) => {
      out[`RCLONE_CONFIG_DEST_${k.toUpperCase()}`] = v;
    };
    for (const [k, v] of Object.entries(t.settings)) {
      if (k === "host_key") continue;
      set(
        k,
        k === "pass"
          ? await obscure(v)
          : // rclone reads the key on one line, its line breaks written as \n.
            k === "key_pem"
            ? v.replace(/\r?\n/g, "\\n")
            : v,
      );
    }
    if (t.kind === "sftp") {
      const saved = parseHostKey(t.settings["host_key"] ?? "");
      if (!saved)
        throw new OffsiteSetupError(
          "the server's SSH key is not trusted yet: use Test connection, then Trust this key",
        );
      const file = path.join(dir, "known_hosts");
      const name = t.port === 22 ? t.host! : `[${t.host}]:${t.port}`;
      await writeFile(file, `${name} ${saved.type} ${saved.blob}\n`, {
        mode: 0o600,
      });
      set("known_hosts_file", file);
      set("host_key_algorithms", algorithmsFor(saved.type));
      // No shell commands on the server (md5sum…): plain SFTP only.
      set("shell_type", "none");
      set("disable_hashcheck", "true");
    }
    return { env: out, cleanup };
  } catch (e) {
    await cleanup();
    throw e;
  }
}

/**
 * A folder destination must be a different disk from the backups: an NFS share or a second
 * disk mounted there. Otherwise "off-server" copies would land next to the originals.
 */
export async function checkFolder(backups: string): Promise<void> {
  const mount = folderMount();
  const [a, b] = await Promise.all([
    stat(mount).catch(() => null),
    stat(backups).catch(() => null),
  ]);
  if (!a?.isDirectory())
    throw new OffsiteSetupError(
      `${mount} is not there: mount the NFS share on the server first (selfhost/scripts/mount-offsite.sh)`,
    );
  if (b && a.dev === b.dev)
    throw new OffsiteSetupError(
      "the offsite folder is on the same disk as the backups: mount the NFS share (or a second disk) on the server first (selfhost/scripts/mount-offsite.sh)",
    );
}

/** The connection test answers within a minute: one try, short timeouts. */
export const TEST_FLAGS = [
  "--contimeout",
  "15s",
  "--timeout",
  "30s",
  "--retries",
  "1",
  "--low-level-retries",
  "1",
  "--stats",
  "0",
];

export const COMMON_FLAGS = [
  "--contimeout",
  "30s",
  "--timeout",
  "5m",
  "--retries",
  "3",
  "--low-level-retries",
  "10",
  "--stats",
  "0",
];
