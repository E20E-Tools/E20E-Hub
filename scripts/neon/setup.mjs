// Prepares a Neon database for the Neon backend (EAHUB_BACKEND=neon). Safe to run again.
//
//   NEON_DATABASE_URL_UNPOOLED=postgres://… node scripts/neon/setup.mjs
//
// 1. selfhost/db/00-bootstrap.sql   roles anon/authenticated/service_role, auth + storage schemas
// 2. drizzle/migrations             the app's own migrations, unchanged (drizzle migrator)
// 3. selfhost/db/90-post-migrate.sql buckets, single-row settings, NOTIFY trigger (as the fork)
// 4. selfhost/db/95-neon.sql        file bytes table, realtime change log, owner role grants
//
// Uses the direct (unpooled) endpoint: migrations need a session (advisory lock, DDL).
// Connection strings are never printed.
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { hostOf } from "../../selfhost/scripts/lib.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const log = (msg) => console.log(`[neon-setup] ${msg}`);

export function adminUrl(env = process.env) {
  const raw = (
    env.NEON_DATABASE_URL_UNPOOLED ||
    env.DATABASE_ADMIN_URL ||
    ""
  ).trim();
  if (!raw) throw new Error("NEON_DATABASE_URL_UNPOOLED is not set");
  const url = new URL(raw);
  // postgres.js would send it as a startup parameter; it does not do channel binding.
  url.searchParams.delete("channel_binding");
  if (url.hostname.includes("-pooler."))
    throw new Error(
      "use the unpooled endpoint (NEON_DATABASE_URL_UNPOOLED) for setup",
    );
  return url.href;
}

export async function setup(url, { files = root } = {}) {
  const sql = postgres(url, {
    max: 1,
    onnotice: () => {},
    connect_timeout: 30,
  });
  try {
    log(`database on ${hostOf(url)}`);
    await sql`select pg_advisory_lock(727274001)`;
    log("bootstrap (roles, auth, storage) …");
    await sql.unsafe(
      await readFile(`${files}selfhost/db/00-bootstrap.sql`, "utf8"),
    );
    log("migrations …");
    await migrate(drizzle(sql), {
      migrationsFolder: `${files}drizzle/migrations`,
    });
    const [{ count }] =
      await sql`select count(*)::int as count from drizzle.__drizzle_migrations`;
    log(`${count} migrations applied in total`);
    log("post-migrate (buckets, settings rows) …");
    await sql.unsafe(
      await readFile(`${files}selfhost/db/90-post-migrate.sql`, "utf8"),
    );
    log("neon (file bytes, realtime log, role grants) …");
    await sql.unsafe(await readFile(`${files}selfhost/db/95-neon.sql`, "utf8"));
    const [{ bypass }] =
      await sql`select rolbypassrls as bypass from pg_roles where rolname = 'service_role'`;
    log(
      `service_role ${bypass ? "has BYPASSRLS" : "runs as the table owner (owner mode)"}`,
    );
    await sql`select pg_advisory_unlock(727274001)`;
    log("done");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  try {
    await setup(adminUrl());
  } catch (error) {
    console.error(`[neon-setup] failed: ${error?.message ?? error}`);
    process.exitCode = 1;
  }
}
