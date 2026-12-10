# How the self-hosted version works (for developers)

## The idea

The original E20E-Hub is built on Supabase (Auth, PostgREST, Storage, Realtime) and Vercel (hosting, Cron). This version replaces both without rewriting the app's code:

- **`@supabase/supabase-js` is no longer shipped.** `vite.config.ts` aliases the package to [`src/selfhost/supabase-js`](../../src/selfhost/supabase-js), a small replacement that implements, with the same interface, only the part the app uses: `from().select().eq()…`, `rpc`, `auth`, `storage` and `channel`. The imports in the original code stay as they are. The real package is installed only for its types (devDependency) and is not part of the build.
- **On the server**, [`src/selfhost/server`](../../src/selfhost/server) runs the requests directly on PostgreSQL, inside a transaction that takes on the request's role, as PostgREST does:
  ```sql
  set_config('role', 'anon' | 'authenticated' | 'service_role', true)
  set_config('request.jwt.claims', '{...}', true)
  ```
  So the RLS policies and the `auth.uid()`, `auth.role()` and `auth.jwt()` functions written in the original migrations work as they are, with the same protection.
- **In the browser**, every request goes to the app itself under `/api/selfhost/*` (same origin, no keys in the bundle). The server runs it as `anon`, or `authenticated` with a valid session.

## The replacement parts

| Supabase / Vercel | Replacement | File |
|---|---|---|
| The platform: the `anon`/`authenticated`/`service_role` roles, the `auth` and `storage` schemas, the `supabase_realtime` publication | Plain SQL applied before the migrations | [`selfhost/db/00-bootstrap.sql`](../../selfhost/db/00-bootstrap.sql) |
| PostgREST | A QuerySpec → SQL compiler with bound parameters; identifiers are checked against the catalog | `server/compile.ts`, `server/execute.ts` |
| GoTrue (Auth) | `auth.users` with scrypt, HS256 JWTs, rotated refresh tokens stored as hashes, one-time recovery links, rate limiting | `server/auth.ts` |
| Storage | Files on a persistent volume (or S3), metadata in `storage.objects` (storage RLS policies still apply), HMAC-signed links | `server/storage.ts` |
| Realtime | A trigger sends `NOTIFY` for `supabase_realtime` tables; the browser receives SSE, and every row is read again with the subscriber's role, so RLS decides what they see | `server/realtime.ts`, `selfhost/db/90-post-migrate.sql` |
| Vercel Cron | The `cron` service in Compose (`selfhost/scripts/cron.mjs`), CronJobs in Helm | |
| Vercel's IP header | `X-Forwarded-For` from the trusted proxy (`TRUST_PROXY_HOPS`) becomes the `cf-connecting-ip` the original code reads | `server/http.ts` |
| Resend only | A bridge that sends Resend requests over SMTP when `SMTP_HOST` is set | `server/mail.ts` |

The internal secrets (JWT signing, file-link signing, the "service key") are derived with HKDF from `APP_ENCRYPTION_KEY`, so there are no extra keys to enter.

## The database and its roles

- `postgres` (the owner): runs the migrations only.
- `eahub_app`: the login role the app uses. Not a superuser; a member of `anon`, `authenticated` and `service_role` so it can take them on. It has `BYPASSRLS` only for the direct queries that ran as the owner on Supabase (newsletter, team trials). Every request through the replacement layer runs with a less privileged role, where RLS applies.
- The original migrations in `drizzle/migrations` are applied unchanged with drizzle-orm.

## What changed in the original files

Three files, with a few lines marked `Self-host`:

- `vite.config.ts`: the alias and VITE defaults.
- `src/server.ts`: hands each request to `selfhostFetch` first.
- `package.json`: supabase-js moved to devDependencies; `nodemailer`, `postgres` and `drizzle-orm` added as runtime dependencies; the `selfhost:migrate` script.

`README.md` and `.env.example` are replaced entirely and protected during the sync by `.gitattributes`.

## Known limits

- The compiler supports what E20E-Hub uses from PostgREST: the basic filters, nested `or()`, many-to-one and one-to-many embedding with `!inner`, `count`, `range`, `single`. If upstream needs a new feature, a clear error is returned and the tests fail, so it gets added.
- Realtime supports `postgres_changes` with a simple filter (`col=eq.value`), which the live chat panel uses.
- Several app replicas need uploads in S3 (`STORAGE_BACKEND=s3`) or a shared (RWX) volume.
- The original's old local mode (`npm start` with Tinbase) belongs to upstream. To develop here, use a real PostgreSQL as in the README.

## Tests

- `src/selfhost/test/compile.test.ts`: the compiler, without a database.
- `src/selfhost/test/adapter.integration.test.ts`: with a real database as `eahub_app` (`SELFHOST_TEST_DATABASE_URL`): reads, writes, RLS, rpc, sign-in, refresh, sign-out, files, embedding and Realtime.
- CI ([`ci.yml`](../../.github/workflows/ci.yml)) also runs all of upstream's tests, `docker compose up` from scratch, the setup wizard, upgrades from the previous release, Helm on kind, OpenShift, the operator, a security scan and a load test.
