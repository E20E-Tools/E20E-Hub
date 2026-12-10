-- E20E-Hub self-host: runs after drizzle/migrations on every start (idempotent).

-- Storage buckets used by the app (on Supabase they were created in the dashboard).
insert into storage.buckets (id, name, public) values
  ('library-assets', 'library-assets', false),
  ('request-attachments', 'request-attachments', false)
on conflict (id) do nothing;

-- Realtime: announce row changes of every table in the supabase_realtime publication.
create schema if not exists selfhost;
revoke all on schema selfhost from public;

create or replace function selfhost.notify_change() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  perform pg_notify(
    'ea_hub_realtime',
    json_build_object('schema', tg_table_schema, 'table', tg_table_name, 'type', tg_op, 'id', rec ->> 'id')::text
  );
  return null;
end
$$;

do $$
declare r record;
begin
  for r in select schemaname, tablename from pg_publication_tables where pubname = 'supabase_realtime' loop
    execute format('drop trigger if exists selfhost_realtime on %I.%I', r.schemaname, r.tablename);
    execute format(
      'create trigger selfhost_realtime after insert or update or delete on %I.%I for each row execute function selfhost.notify_change()',
      r.schemaname, r.tablename);
  end loop;
end
$$;

-- Single-row settings tables (primary key `id boolean = true`). Supabase production already
-- had these rows; a fresh install needs them so admin "save" updates have a row to change.
-- Tables whose columns have no defaults are left for the app to create.
do $$
declare r record;
begin
  for r in
    select c.table_name
    from information_schema.columns c
    join information_schema.table_constraints tc
      on tc.table_schema = c.table_schema and tc.table_name = c.table_name and tc.constraint_type = 'PRIMARY KEY'
    join information_schema.key_column_usage k
      on k.constraint_name = tc.constraint_name and k.table_schema = c.table_schema and k.column_name = c.column_name
    where c.table_schema = 'public' and c.column_name = 'id' and c.data_type = 'boolean'
  loop
    begin
      execute format('insert into public.%I (id) values (true) on conflict do nothing', r.table_name);
    exception when not_null_violation or check_violation then
      null;
    end;
  end loop;
end
$$;

-- Mail (SMTP) and optional keys entered in the admin panel (Settings → Application health →
-- Mail and keys). Values are encrypted by the app with APP_ENCRYPTION_KEY; only the server
-- process reads this table, never the API roles.
create table if not exists selfhost.settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
revoke all on selfhost.settings from public, anon, authenticated, service_role;

-- E-mail alerts to the administrators (alerts.ts): when each one was last sent, so it is not
-- repeated too often and only one replica sends it.
create table if not exists selfhost.alerts (
  kind text primary key,
  detail text,
  sent_at timestamptz not null default now()
);
revoke all on selfhost.alerts from public, anon, authenticated, service_role;

-- Backup history (written by selfhost/backup/backup.sh, which connects as the database owner):
-- each backup, the weekly restore test and the off-server copy. The admin panel and the
-- e-mail alerts read it, also where the app cannot see the backups folder (Kubernetes).
create table if not exists selfhost.backups (
  name text primary key,
  taken_at timestamptz not null default now(),
  size_bytes bigint,
  files text,
  verified_at timestamptz,
  verify_ok boolean,
  verify_detail text,
  offsite_at timestamptz,
  offsite_detail text
);
revoke all on selfhost.backups from public, anon, authenticated, service_role;

-- Backup tasks from the admin panel (back up now, restore test, restore, import an upload),
-- run by the backup service (selfhost/backup/backup.sh), and the maintenance flag shown while
-- a restore runs. Its own schema, never in a backup: a restore must not bring back old tasks.
create schema if not exists selfhost_ops;
revoke all on schema selfhost_ops from public;
create table if not exists selfhost_ops.jobs (
  id bigserial primary key,
  kind text not null check (kind in ('backup', 'verify', 'restore', 'import')),
  arg text,
  requested_by text,
  status text not null default 'pending' check (status in ('pending', 'running', 'done', 'failed')),
  detail text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create table if not exists selfhost_ops.state (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
-- 'update': "Update now" in the admin panel, run on the server by update.sh --panel-run (not by
-- the backup service, which leaves it alone).
alter table selfhost_ops.jobs drop constraint if exists jobs_kind_check;
alter table selfhost_ops.jobs add constraint jobs_kind_check
  check (kind in ('backup', 'verify', 'restore', 'import', 'update', 'db-password'));
revoke all on all tables in schema selfhost_ops from public, anon, authenticated, service_role;

-- Admin audit log: granting or removing the admin role, whoever does it (first-run setup, SSO
-- with an admin group, the command line, SQL). Written to the app's own public.admin_activity,
-- so it shows in the admin console's Security → Activity log tab. The actor is the signed-in user of the
-- request when there is one, otherwise the system id. Never blocks the change itself.
create or replace function selfhost.audit_user_roles() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare
  uid uuid;
  claims jsonb;
  who text;
begin
  begin
    if tg_op = 'DELETE' then uid := old.user_id; else uid := new.user_id; end if;
    claims := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
    select email into who from auth.users where id = uid;
    insert into public.admin_activity (actor_id, actor_email, action, target)
    values (
      coalesce((claims ->> 'sub')::uuid, '00000000-0000-0000-0000-000000000000'),
      coalesce(claims ->> 'email', ''),
      case when tg_op = 'DELETE' then 'admin.removed' else 'admin.added' end,
      left(coalesce(who, uid::text), 200)
    );
  exception when others then
    null; -- the audit log must not block a role change
  end;
  return null;
end
$$;
do $$
begin
  if to_regclass('public.user_roles') is not null and to_regclass('public.admin_activity') is not null then
    drop trigger if exists selfhost_audit on public.user_roles;
    create trigger selfhost_audit after insert or delete on public.user_roles
      for each row execute function selfhost.audit_user_roles();
  end if;
end
$$;

-- Repair metadata stored as a JSON string instead of an object. Before 1.6.10 the server bound
-- JSON.stringify(...) to $n::jsonb, which postgres.js encoded twice ("{\"a\":1}" instead of {"a":1}).
-- Each such value is parsed once more; one that is not valid JSON inside is left as it is.
do $$
declare
  r record;
begin
  for r in
    select 'auth.users'::text as tbl, 'raw_user_meta_data'::text as col, id, raw_user_meta_data as v
      from auth.users where jsonb_typeof(raw_user_meta_data) = 'string'
    union all
    select 'auth.users', 'raw_app_meta_data', id, raw_app_meta_data
      from auth.users where jsonb_typeof(raw_app_meta_data) = 'string'
    union all
    select 'storage.objects', 'metadata', id, metadata
      from storage.objects where jsonb_typeof(metadata) = 'string'
  loop
    begin
      execute format('update %s set %I = $1 where id = $2', r.tbl, r.col)
        using (r.v #>> '{}')::jsonb, r.id;
    exception when others then
      null; -- not JSON inside: keep the value
    end;
  end loop;
end
$$;
