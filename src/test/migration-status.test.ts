import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { migrationStatus } from "@/lib/migration-status.shared";

const db = vi.hoisted(() => ({
  rows: [] as { at: string | null }[],
  fail: false,
  sql: "",
}));
vi.mock("@/selfhost/server/db", () => ({
  db: () => ({
    unsafe: async (sql: string) => {
      db.sql = sql;
      if (db.fail) throw new Error("no connection");
      return db.rows;
    },
  }),
}));

const journal = [
  { when: 100, tag: "0001_a" },
  { when: 200, tag: "0002_b" },
  { when: 300, tag: "0003_c" },
];

describe("migration status", () => {
  it("lists the journal entries newer than the last applied migration", () => {
    expect(migrationStatus(journal, 200)).toEqual({
      pending: ["0003_c"],
      latestApplied: "0002_b",
    });
    expect(migrationStatus(journal, 300)).toEqual({
      pending: [],
      latestApplied: "0003_c",
    });
    expect(migrationStatus(journal, null)).toEqual({
      pending: ["0001_a", "0002_b", "0003_c"],
      latestApplied: null,
    });
  });

  describe("readMigrationStatus", () => {
    const shipped = JSON.parse(
      readFileSync("drizzle/migrations/meta/_journal.json", "utf8"),
    ) as { entries: { when: number; tag: string }[] };
    const last = shipped.entries.at(-1)!;
    beforeEach(() => {
      db.rows = [];
      db.fail = false;
    });

    it("compares the bundled journal with drizzle's table", async () => {
      const { readMigrationStatus } =
        await import("@/lib/migration-status.server");
      db.rows = [{ at: String(last.when) }];
      expect(await readMigrationStatus()).toEqual({
        pending: [],
        latestApplied: last.tag,
      });
      expect(db.sql).toMatch(/from drizzle\.__drizzle_migrations/);
      db.rows = [{ at: String(shipped.entries.at(-2)!.when) }];
      expect((await readMigrationStatus())?.pending).toEqual([last.tag]);
    });

    it("reports unknown, not up to date, when the database cannot be read", async () => {
      const { readMigrationStatus } =
        await import("@/lib/migration-status.server");
      db.fail = true;
      expect(await readMigrationStatus()).toBeNull();
    });
  });
});
