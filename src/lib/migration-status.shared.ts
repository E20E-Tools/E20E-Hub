export type JournalEntry = { when: number; tag: string };
export type MigrationStatus = {
  pending: string[];
  latestApplied: string | null;
};

/**
 * Which shipped migrations the database has not run yet. Uses drizzle's own rule
 * (migrator.js): a migration runs when its journal `when` is later than the newest
 * `created_at` in drizzle.__drizzle_migrations. `lastAppliedAt` null means none ran.
 */
export function migrationStatus(
  journal: readonly JournalEntry[],
  lastAppliedAt: number | null,
): MigrationStatus {
  const applied = journal.filter(
    (entry) => lastAppliedAt !== null && entry.when <= lastAppliedAt,
  );
  return {
    pending: journal
      .filter((entry) => lastAppliedAt === null || entry.when > lastAppliedAt)
      .map((entry) => entry.tag),
    latestApplied: applied.at(-1)?.tag ?? null,
  };
}
