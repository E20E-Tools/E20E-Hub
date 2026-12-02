import { db } from "./db";

/**
 * Server actions in the admin audit log. They go to the app's own table,
 * public.admin_activity, so they show in the admin console's Security → Activity log tab (filters, search,
 * CSV) next to the app's entries. Each one is also printed as one JSON line ({"audit": …}) so
 * a log collector keeps a copy outside the database.
 *
 * Only names are stored: which keys changed, never their values; no passwords or file contents.
 * Best effort, like the app's logActivity: a failed write never blocks the action itself.
 *
 * Granting or removing the admin role is recorded by a trigger on public.user_roles
 * (selfhost/db/90-post-migrate.sql), and a finished restore by the backup service (backup.sh),
 * because a restore replaces this table with the backup's copy.
 */

/** The actor for actions without a signed-in user (the same id the app uses for jobs). */
export const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000000";

export type AuditActor = { id: string; email: string };

export function actorFrom(
  claims: Record<string, unknown> | null | undefined,
): AuditActor {
  const sub = claims?.["sub"];
  const email = claims?.["email"];
  return {
    id:
      typeof sub === "string" && /^[0-9a-f-]{36}$/i.test(sub)
        ? sub
        : SYSTEM_ACTOR,
    email: typeof email === "string" ? email : "",
  };
}

/** The row as stored: action at most 60 characters, target at most 200 (the table's checks). */
export function auditRow(actor: AuditActor, action: string, target = "") {
  return {
    actor_id: actor.id,
    actor_email: actor.email.slice(0, 320),
    action: action.slice(0, 60),
    target: target.replace(/[\r\n]+/g, " ").slice(0, 200),
  };
}

export async function recordActivity(
  actor: AuditActor,
  action: string,
  target = "",
): Promise<void> {
  const row = auditRow(actor, action, target);
  console.log(
    JSON.stringify({ audit: { ...row, at: new Date().toISOString() } }),
  );
  try {
    await db().unsafe(
      "insert into public.admin_activity (actor_id, actor_email, action, target) values ($1, $2, $3, $4)",
      [row.actor_id, row.actor_email, row.action, row.target],
    );
  } catch {
    // The audit log must not undo or block a confirmed admin action.
  }
}
