import journal from "../../drizzle/migrations/meta/_journal.json";
import {
  migrationStatus,
  type MigrationStatus,
} from "./migration-status.shared";

/**
 * Production migrations are applied by hand (scripts/neon/setup.mjs), not on deploy, so a
 * release can ship code ahead of its schema. Compares the migrations bundled with this
 * build with the ones the database recorded. null = unknown (no direct database
 * connection, or the drizzle table is unreadable), never "up to date".
 */
export async function readMigrationStatus(): Promise<MigrationStatus | null> {
  try {
    const { db } = await import("@/selfhost/server/db");
    const rows = await db().unsafe<{ at: string | null }[]>(
      "select max(created_at)::text as at from drizzle.__drizzle_migrations",
    );
    const at = rows[0]?.at;
    return migrationStatus(journal.entries, at == null ? null : Number(at));
  } catch {
    return null;
  }
}
