-- E20E-Hub Neon backend (Vercel serverless): runs after 90-post-migrate.sql (scripts/neon/setup.mjs).
-- Idempotent. Only what differs from the self-hosted server: no disk, no long-lived LISTEN.

-- The app logs in as the database owner (Neon's neondb_owner, not a superuser) and switches to
-- the API roles per request, as PostgREST does. Since PostgreSQL 16 the creator of a role is
-- not automatically allowed to SET ROLE to it.
do $$
begin
  execute format('grant anon, authenticated, service_role to %I', current_user);
end
$$;

-- ---------- file bytes (STORAGE_BACKEND=postgres, src/selfhost/neon/pg-blobs.ts) ----------
-- No foreign key to storage.objects: the bytes are written on another connection while the
-- metadata row is still uncommitted. Only the login role reads it; storage.objects and its
-- RLS policies decide who may see a file.
create table if not exists selfhost.object_bytes (
  bucket_id text not null,
  name text not null,
  data bytea not null,
  content_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (bucket_id, name)
);
revoke all on selfhost.object_bytes from public, anon, authenticated, service_role;

-- ---------- realtime (src/selfhost/neon/realtime.ts) ----------
-- Instead of NOTIFY (90-post-migrate.sql), changes of the supabase_realtime tables go to a
-- small log that short-lived SSE streams poll. Pruned by the app (entries older than 10 min).
create table if not exists selfhost.realtime_changes (
  id bigserial primary key,
  schema_name text not null,
  table_name text not null,
  op text not null,
  row_id text,
  changed_at timestamptz not null default clock_timestamp()
);
create index if not exists realtime_changes_changed_at_idx on selfhost.realtime_changes (changed_at);
revoke all on selfhost.realtime_changes from public, anon, authenticated, service_role;

create or replace function selfhost.log_change() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into selfhost.realtime_changes (schema_name, table_name, op, row_id)
  values (tg_table_schema, tg_table_name, tg_op, rec ->> 'id');
  return null;
end
$$;
revoke all on function selfhost.log_change() from public;

-- Same trigger name as 90-post-migrate.sql, so this replaces the NOTIFY trigger.
do $$
declare r record;
begin
  for r in select schemaname, tablename from pg_publication_tables where pubname = 'supabase_realtime' loop
    execute format('drop trigger if exists selfhost_realtime on %I.%I', r.schemaname, r.tablename);
    execute format(
      'create trigger selfhost_realtime after insert or update or delete on %I.%I for each row execute function selfhost.log_change()',
      r.schemaname, r.tablename);
  end loop;
end
$$;
