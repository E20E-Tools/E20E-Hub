/**
 * Neon backend on Vercel: maps the environment the hosted app has (the Vercel Neon integration
 * with prefix NEON, the existing Supabase-era names) to the names src/selfhost/server reads.
 * Runs once per server instance, before anything reads the configuration. Never logs values.
 *
 *   NEON_DATABASE_URL           pooled endpoint (PgBouncer, transaction mode) used at runtime
 *   SELFHOST_ROOT_SECRET        new secret: signs sessions and file links (HKDF, config.ts)
 *   SUPABASE_SERVICE_ROLE_KEY   kept as is: it is also the app's encryption root
 *                               (src/lib/server-keys.server.ts), so values encrypted on Supabase
 *                               still open. It becomes the adapter's internal service key.
 */
type Env = Record<string, string | undefined>;

/** postgres.js settings that work behind Neon's PgBouncer in transaction mode. */
export function runtimeDatabaseUrl(raw: string): string {
  const url = new URL(raw.trim());
  // postgres.js forwards unknown query parameters as startup parameters; it does not
  // implement channel binding, and the pooler cannot keep prepared statements per session.
  url.searchParams.delete("channel_binding");
  url.searchParams.set("prepare", "false");
  if (
    !url.searchParams.has("sslmode") &&
    !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)
  )
    url.searchParams.set("sslmode", "require");
  return url.href;
}

function siteUrl(env: Env): string | undefined {
  const explicit = env["APP_URL"]?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const host =
    env["VERCEL_ENV"] === "production"
      ? env["VERCEL_PROJECT_PRODUCTION_URL"]
      : env["VERCEL_BRANCH_URL"] || env["VERCEL_URL"];
  return host
    ? `https://${host.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`
    : undefined;
}

export function applyNeonEnv(env: Env = process.env): void {
  const raw = env["NEON_DATABASE_URL"]?.trim() || env["DATABASE_URL"]?.trim();
  if (!raw) throw new Error("NEON_DATABASE_URL is not set");
  const url = runtimeDatabaseUrl(raw);
  env["DATABASE_URL"] = url;
  // Forced, not defaulted: Production still has POSTGRES_URL pointing at Supabase, and the
  // newsletter and team-trial code connect with it directly.
  env["POSTGRES_URL"] = url;
  if (!env["DATABASE_POOL_SIZE"]?.trim()) env["DATABASE_POOL_SIZE"] = "3";
  if (!env["STORAGE_BACKEND"]?.trim()) env["STORAGE_BACKEND"] = "postgres";
  const app = siteUrl(env);
  if (app) env["APP_URL"] = app;
  if (!env["SUPABASE_URL"]?.trim())
    env["SUPABASE_URL"] = app || "http://localhost:3000";
  if (!env["SUPABASE_PUBLISHABLE_KEY"]?.trim())
    env["SUPABASE_PUBLISHABLE_KEY"] = "selfhost-anon";
  const service = env["SUPABASE_SERVICE_ROLE_KEY"]?.trim();
  if (service && !env["SELFHOST_SERVICE_KEY"]?.trim())
    env["SELFHOST_SERVICE_KEY"] = service;
}
