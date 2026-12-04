/**
 * "Change database passwords" in the admin panel: new random passwords for the PostgreSQL
 * superuser and for the app's own login (eahub_app), applied to the database and to where the
 * deployment keeps them, and never shown to anyone.
 *
 * The app cannot do it itself: it signs in as eahub_app, has no superuser password, no access
 * to .env (Docker Compose) and no Kubernetes token. So, as "Update now", it only records the
 * request (selfhost_ops.jobs, kind 'db-password'); an agent that is allowed to runs it and
 * records the result:
 *   - Docker Compose: the server's agent, update.sh --panel-run (sudo ./update.sh --panel on),
 *     which runs selfhost/scripts/rotate-secrets.sh postgres app-db (new values in .env).
 *   - Helm: the chart's <release>-db-password Deployment (dbPassword.panel), which may read and
 *     change only this release's Secret and restart only its web Deployment
 *     (selfhost/scripts/db-password-agent.mjs).
 * Each agent records that it is alive (selfhost_ops.state 'db_password_agent'): the panel
 * offers the button only then.
 */
import { db } from "./db";
import { platform } from "./platform";

export class DbPasswordError extends Error {}

export type DbPasswordJob = {
  id: string;
  status: "pending" | "running" | "done" | "failed";
  detail: string | null;
  requestedBy: string | null;
  createdAt: string;
  finishedAt: string | null;
};

/** The agent that ran in the last 3 minutes ('cron' or 'kubernetes'), or null. */
export async function dbPasswordAgent(): Promise<string | null> {
  try {
    const rows = await db().unsafe<{ value: string }[]>(
      `select value from selfhost_ops.state
        where key = 'db_password_agent' and updated_at > now() - interval '3 minutes'`,
    );
    return rows[0]?.value ?? null;
  } catch {
    return null;
  }
}

/** Where the button is missing: what turns it on here. */
export function dbPasswordHint(): string {
  switch (platform()) {
    case "compose":
      return "Turn on the server's agent once: sudo ./update.sh --panel on (Linux). Or by hand: selfhost/scripts/rotate-secrets.sh postgres, then app-db.";
    case "kubernetes":
    case "openshift":
      return "Helm: the chart's dbPassword.panel (on by default with the bundled PostgreSQL); then the <release>-db-password Deployment must be running.";
    default:
      return "Change them where the database runs (your provider's console), then in the app's settings.";
  }
}

function toJob(r: Record<string, string | null>): DbPasswordJob {
  return {
    id: String(r["id"]),
    status: r["status"] as DbPasswordJob["status"],
    detail: r["detail"] ?? null,
    requestedBy: r["requested_by"] ?? null,
    createdAt: String(r["created_at"]),
    finishedAt: r["finished_at"] ?? null,
  };
}

const COLUMNS =
  "id::text, status, detail, requested_by, created_at::text, finished_at::text";

export async function lastDbPasswordJob(): Promise<DbPasswordJob | null> {
  const rows = await db().unsafe<Record<string, string | null>[]>(
    `select ${COLUMNS} from selfhost_ops.jobs where kind = 'db-password'
      order by id desc limit 1`,
  );
  return rows[0] ? toJob(rows[0]) : null;
}

export async function dbPasswordInfo(): Promise<Record<string, unknown>> {
  const agent = await dbPasswordAgent();
  return {
    available: Boolean(agent),
    agent,
    hint: agent ? null : dbPasswordHint(),
    last: await lastDbPasswordJob().catch(() => null),
  };
}

/** Records the request; the agent picks it up within a minute. */
export async function requestDbPassword(
  requestedBy: string,
): Promise<DbPasswordJob> {
  if (!(await dbPasswordAgent())) throw new DbPasswordError(dbPasswordHint());
  const busy = await db().unsafe(
    "select 1 from selfhost_ops.jobs where kind = 'db-password' and status in ('pending', 'running') limit 1",
  );
  if (busy.length)
    throw new DbPasswordError("a password change is already on its way");
  const [row] = await db().unsafe<Record<string, string | null>[]>(
    `insert into selfhost_ops.jobs (kind, requested_by) values ('db-password', $1)
     returning ${COLUMNS}`,
    [requestedBy],
  );
  return toJob(row!);
}
