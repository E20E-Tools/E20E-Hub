import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";

/**
 * Runs migration 0091's run_daily_maintenance on PGlite against the minimal tables it
 * touches: old tour identities are blanked, old receipts and replies removed, recent rows kept,
 * and more rows than one batch are removed in a single run.
 */
async function database() {
  const db = await PGlite.create();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT 'service_role'::text $$;
    CREATE TABLE public.rate_limit_events (id bigserial PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.retention_policies (data_type text PRIMARY KEY, days integer);
    CREATE TABLE public.site_visits (visitor_key text, day date, first_seen_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.application_telemetry (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.assistant_registrations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.archy_tour_visits (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      started_at timestamptz NOT NULL DEFAULT now(),
      visitor_name text NOT NULL DEFAULT '',
      visitor_email text NOT NULL DEFAULT ''
    );
    CREATE TABLE public.journey_event_receipts (event_key uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.assistant_replies (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.admin_activity (actor_id uuid, actor_email text, action text, target text);
    CREATE FUNCTION public.purge_expired_chats_bounded() RETURNS integer LANGUAGE sql AS $$ SELECT 0 $$;
  `);
  await db.exec(
    await readFile(
      "drizzle/migrations/0091_retention_tour_identity_and_receipts.sql",
      "utf8",
    ),
  );
  return db;
}

// PGlite starts a whole Postgres in WebAssembly: slow when the full suite runs in parallel.
describe("0091 daily maintenance", { timeout: 60_000 }, () => {
  it("blanks old tour identities and removes old receipts and replies, keeping recent rows", async () => {
    const db = await database();
    await db.exec(`
      INSERT INTO public.archy_tour_visits (started_at, visitor_name, visitor_email) VALUES
        (now() - interval '100 days', 'Old', 'old@example.com'),
        (now() - interval '10 days', 'New', 'new@example.com');
      INSERT INTO public.journey_event_receipts (event_key, created_at) VALUES
        (gen_random_uuid(), now() - interval '8 days'),
        (gen_random_uuid(), now() - interval '1 day');
      INSERT INTO public.assistant_replies (created_at) VALUES
        (now() - interval '120 days'), (now() - interval '5 days');
    `);
    const { rows } = await db.query<{ r: Record<string, number> }>(
      "SELECT public.run_daily_maintenance(5000) AS r",
    );
    expect(rows[0]!.r).toMatchObject({
      tour_identities: 1,
      receipts: 1,
      old_replies: 1,
    });
    const tours = await db.query<{
      visitor_name: string;
      visitor_email: string;
    }>(
      "SELECT visitor_name, visitor_email FROM public.archy_tour_visits ORDER BY started_at",
    );
    expect(tours.rows).toEqual([
      { visitor_name: "", visitor_email: "" },
      { visitor_name: "New", visitor_email: "new@example.com" },
    ]);
    const left = await db.query<{ n: number }>(
      "SELECT (SELECT count(*) FROM public.journey_event_receipts)::int + (SELECT count(*) FROM public.assistant_replies)::int AS n",
    );
    expect(left.rows[0]!.n).toBe(2);
    await db.close();
  });

  it("removes more expired rows than one batch in a single run", async () => {
    const db = await database();
    await db.exec(`
      INSERT INTO public.rate_limit_events (created_at)
        SELECT now() - interval '8 days' FROM generate_series(1, 25);
      INSERT INTO public.site_visits (visitor_key, day, first_seen_at)
        SELECT 'k' || g, current_date, now() - interval '100 days' FROM generate_series(1, 25) g;
    `);
    const { rows } = await db.query<{ r: Record<string, number> }>(
      "SELECT public.run_daily_maintenance(10) AS r",
    );
    expect(rows[0]!.r).toMatchObject({ rate_limits: 25, visits: 25 });
    await db.close();
  });
});
