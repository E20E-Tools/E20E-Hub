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
 */
import { createHash } from "node:crypto";
import { open } from "node:fs/promises";
import path from "node:path";
import { db } from "./db";
import { backupDir, folderBackups } from "./ops";
import { objectUrl, signRequest, type S3Settings } from "./s3";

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

/** Writes and removes a small object: proves the bucket, keys and permissions work. */
export async function testOffsite(): Promise<string> {
  const s = offsiteSettings();
  if (!s) throw new Error("set the bucket and both keys first");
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

/** Copies what is missing. `busy`: another round (here or on another replica) is copying. */
export async function runOffsite(
  now = Date.now(),
): Promise<{ copied: string[]; busy: boolean }> {
  if (running) return { copied: [], busy: true };
  running = true;
  try {
    return await offsiteRound(now);
  } finally {
    running = false;
  }
}

async function offsiteRound(
  now: number,
): Promise<{ copied: string[]; busy: boolean }> {
  const s = offsiteSettings();
  if (!s || !backupDir()) return { copied: [], busy: false };
  const backups = await folderBackups();
  if (!backups?.length) return { copied: [], busy: false };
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
      now - Date.parse(b.takenAt) > SETTLE_MINUTES * 60_000,
  );
  if (!todo.length) return { copied: [], busy: false };
  if (!(await lock())) return { copied: [], busy: true };
  // With encryption on (BACKUP_PUBLIC_KEY), plain files never leave the server: a backup is
  // copied once its *.enc files are there.
  const encryptionOn = Boolean(process.env["BACKUP_PUBLIC_KEY"]?.trim());
  const copied: string[] = [];
  try {
    for (const b of todo) {
      const encrypted =
        encryptionOn || b.files.some((f) => f.name.endsWith(".enc"));
      const files = b.files.filter(
        (f) => f.name.endsWith(".enc") === encrypted,
      );
      if (!files.length) continue; // not encrypted yet: the next round
      try {
        for (const f of files) {
          const key = `${s.prefix}/${b.name}/${f.name}`;
          if (!(await exists(s, key, f.size)))
            await uploadFile(
              s,
              key,
              path.join(backupDir()!, b.name, f.name),
              f.size,
            );
          await keepLock(); // a long copy keeps the other replicas out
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
        break; // the same problem would fail the older ones too
      }
    }
  } finally {
    await unlock();
  }
  return { copied, busy: false };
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
