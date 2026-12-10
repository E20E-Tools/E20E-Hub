/**
 * Backup tasks from the admin panel (Docker Compose): back up now, restore test, restore a
 * backup, import an uploaded backup. The app only records them (selfhost_ops.jobs); the backup
 * service runs them (selfhost/backup/backup.sh jobs, every 10 seconds) and records the result.
 * The app never gets access to Docker or to the database files.
 *
 * "Update now" is a task of the same list (kind 'update'), run on the server itself by
 * update.sh --panel-run (cron, installed with ./update.sh --panel on), or on a Helm install by
 * the chart's updater CronJob (selfUpdate.enabled, files/self-update.sh). Both record that they
 * are alive: the panel offers the button only then (updateAgent()).
 *
 * While a restore runs the backup service sets selfhost_ops.state 'maintenance': every page
 * then answers 503 with a page that reloads itself, except what the panel needs to follow it.
 */
import { createWriteStream } from "node:fs";
import { mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { randomUUID } from "node:crypto";
import { db } from "./db";
import { helmUpdater } from "./platform";

export type JobKind = "backup" | "verify" | "restore" | "import" | "update";
export type Job = {
  id: string;
  kind: JobKind;
  arg: string | null;
  status: "pending" | "running" | "done" | "failed";
  detail: string | null;
  requestedBy: string | null;
  createdAt: string;
  finishedAt: string | null;
};

const BACKUP_NAME = /^\d{4}-\d{2}-\d{2}_\d{4}$/;
const UPLOAD_ID = /^[0-9a-f-]{36}$/;
const UPLOAD_FILES = ["database.dump", "storage.tar.gz"] as const;

export class JobError extends Error {}

export async function requestJob(
  kind: unknown,
  arg: unknown,
  requestedBy: string,
): Promise<Job> {
  const k = String(kind);
  const a =
    k === "update" || arg === undefined || arg === null ? "" : String(arg);
  if (k === "backup") {
    /* no argument */
  } else if (k === "update") {
    // Always the newest release: the request carries nothing the server uses.
    if (!(await updateAgent()))
      throw new JobError(
        helmUpdater()
          ? "the update agent has not run in the last 3 minutes: check the CronJob <release>-updater"
          : "updates from the panel are off on this server: run sudo ./update.sh --panel on",
      );
    const busy = await db().unsafe(
      "select 1 from selfhost_ops.jobs where kind = 'update' and status in ('pending', 'running') limit 1",
    );
    if (busy.length) throw new JobError("an update is already on its way");
  } else if (k === "verify" || k === "restore") {
    if (!BACKUP_NAME.test(a)) throw new JobError("choose a backup");
  } else if (k === "import") {
    if (!UPLOAD_ID.test(a)) throw new JobError("unknown upload");
    await stat(path.join(incomingDir(), a, "database.dump")).catch(() => {
      throw new JobError("upload database.dump first");
    });
  } else throw new JobError("unknown task");
  // One restore at a time, and none while another task is still waiting.
  if (k === "restore") {
    const busy = await db().unsafe(
      "select 1 from selfhost_ops.jobs where status in ('pending', 'running') limit 1",
    );
    if (busy.length)
      throw new JobError("another task is still running: wait for it");
  }
  const [row] = await db().unsafe<Record<string, string | null>[]>(
    `insert into selfhost_ops.jobs (kind, arg, requested_by) values ($1, $2, $3)
     returning id::text, kind, arg, status, detail, requested_by, created_at::text, finished_at::text`,
    [k, a || null, requestedBy],
  );
  return toJob(row!);
}

function toJob(r: Record<string, string | null>): Job {
  return {
    id: String(r["id"]),
    kind: r["kind"] as JobKind,
    arg: r["arg"] ?? null,
    status: r["status"] as Job["status"],
    detail: r["detail"] ?? null,
    requestedBy: r["requested_by"] ?? null,
    createdAt: String(r["created_at"]),
    finishedAt: r["finished_at"] ?? null,
  };
}

export async function recentJobs(limit = 15): Promise<Job[]> {
  const rows = await db().unsafe<Record<string, string | null>[]>(
    `select id::text, kind, arg, status, detail, requested_by, created_at::text, finished_at::text
       from selfhost_ops.jobs order by id desc limit $1`,
    [limit],
  );
  return rows.map(toJob);
}

/** The server's update agent (update.sh --panel-run) ran in the last 3 minutes. */
export async function updateAgent(): Promise<boolean> {
  try {
    const rows = await db().unsafe(
      "select 1 from selfhost_ops.state where key = 'update_agent' and updated_at > now() - interval '3 minutes'",
    );
    return rows.length > 0;
  } catch {
    return false;
  }
}

// ---------- maintenance (during a restore) ----------

let maintenanceCache: { at: number; value: string | null } = {
  at: 0,
  value: null,
};

/** The maintenance reason, or null. Read at most every 3 seconds. */
export async function maintenance(
  now = Date.now(),
  fresh = false,
): Promise<string | null> {
  if (!fresh && now - maintenanceCache.at < 3000) return maintenanceCache.value;
  let value: string | null = null;
  try {
    const rows = await db().unsafe<{ value: string }[]>(
      "select value from selfhost_ops.state where key = 'maintenance'",
    );
    value = rows[0]?.value ?? null;
  } catch {
    value = null; // no table yet, or the database is being restored: carry on
  }
  maintenanceCache = { at: now, value };
  return value;
}

/** Still answered during maintenance: health checks and what the panel follows the task with. */
const DURING_MAINTENANCE =
  /^\/(healthz$|api\/selfhost\/(health|backups\/jobs|auth\/token|tls\/allowed))/;

export async function maintenancePage(
  request: Request,
): Promise<Response | null> {
  if (!process.env["BACKUP_DIR"]) return null; // tasks run on Docker Compose only
  const url = new URL(request.url);
  if (DURING_MAINTENANCE.test(url.pathname)) return null;
  const reason = await maintenance();
  if (!reason) return null;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="10">
<title>E20E-Hub</title><style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;
min-height:100vh;margin:0;background:#f6f7f9;color:#222}main{max-width:32rem;padding:2rem;text-align:center}
p{color:#555}</style></head><body><main><h1>الموقع قيد الصيانة</h1>
<p>نستعيد نسخة احتياطية. سيعود الموقع خلال دقائق، وتُحدَّث هذه الصفحة تلقائياً.</p>
<h2 lang="en" dir="ltr">Under maintenance</h2>
<p lang="en" dir="ltr">A backup is being restored. The site is back in a few minutes; this page reloads by itself.</p>
</main></body></html>`;
  return new Response(html, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "retry-after": "30",
      "cache-control": "no-store",
    },
  });
}

// ---------- uploads ----------

export function incomingDir(): string {
  return process.env["BACKUP_INCOMING"]?.trim() || "/backup-incoming";
}
const MAX_UPLOAD_BYTES = () =>
  Math.max(1, Number(process.env["BACKUP_UPLOAD_MAX_GB"] ?? 20) || 20) *
  1024 ** 3;

/**
 * POST backups/upload?id=<id>&file=database.dump|storage.tar.gz: one file of a backup made
 * elsewhere, streamed to the shared incoming folder. Without id a new upload starts (the id is
 * returned); the backup service checks the files when the import task runs.
 */
export async function receiveUpload(
  request: Request,
): Promise<{ id: string; file: string; size: number }> {
  const url = new URL(request.url);
  const file = url.searchParams.get("file") ?? "";
  if (!(UPLOAD_FILES as readonly string[]).includes(file))
    throw new JobError("upload database.dump or storage.tar.gz");
  const id = url.searchParams.get("id") || randomUUID();
  if (!UPLOAD_ID.test(id)) throw new JobError("unknown upload");
  if (!request.body) throw new JobError("empty upload");
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES())
    throw new JobError(
      `the file is larger than ${MAX_UPLOAD_BYTES() / 1024 ** 3} GB`,
    );
  const dir = path.join(incomingDir(), id);
  await mkdir(dir, { recursive: true });
  const target = path.join(dir, file);
  let size = 0;
  const limit = MAX_UPLOAD_BYTES();
  const counted = Readable.fromWeb(
    request.body as import("node:stream/web").ReadableStream,
  ).on("data", (chunk: Buffer) => {
    size += chunk.length;
    if (size > limit) counted.destroy(new JobError("the file is too large"));
  });
  try {
    await pipeline(counted, createWriteStream(target, { mode: 0o644 }));
  } catch (e) {
    await rm(target, { force: true });
    throw e instanceof JobError
      ? e
      : new JobError(`upload failed: ${(e as Error).message}`);
  }
  return { id, file, size };
}
