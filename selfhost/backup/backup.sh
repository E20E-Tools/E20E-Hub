#!/bin/sh
# E20E-Hub backups (runs inside the postgres:16 image; PG* variables come from compose/Helm).
#
#   backup.sh loop              daily backup at BACKUP_HOUR_UTC, keeps BACKUP_KEEP_DAYS days
#   backup.sh now               one backup right now
#   backup.sh scheduled         one backup, plus the restore test on BACKUP_VERIFY_DAY (Kubernetes)
#   backup.sh verify [<name>]   restore test: the backup (default: the newest) into a temporary
#                               database, compared with the live one, then dropped
#   backup.sh list              list backups
#   backup.sh restore <name>    restore database (+ uploads if present) from /backups/<name>
#   backup.sh restore-upload <name> [--yes]
#                               restore a backup uploaded in the admin panel in full (another
#                               E20E-Hub version), only for a file you trust; asks to confirm
#   backup.sh jobs              run the tasks the admin panel asked for (selfhost_ops.jobs):
#                               back up now, restore test, restore, import an uploaded backup
#                               (the loop does this every 10 seconds)
#
# Every backup and restore test is recorded in selfhost.backups, which the admin panel and the
# e-mail alerts read. The restore test runs weekly, on the backup of BACKUP_VERIFY_DAY
# (0 = Sunday … 6; "off" = never), before that backup gets its final name: so before the
# encryption service can touch it.
#
# A backup is a folder /backups/<YYYY-MM-DD_HHMM>/ with:
#   database.dump   pg_dump custom format (pg_restore can read it)
#   storage.tar.gz  uploaded files (when /data/storage is mounted)
set -eu

BACKUPS=${BACKUP_DIR:-/backups}
STORAGE=${STORAGE_DIR:-/data/storage}
KEEP=${BACKUP_KEEP_DAYS:-14}
HOUR=${BACKUP_HOUR_UTC:-1}
# Uploaded backups wait here (written by the app, shared volume) until imported.
INCOMING=${BACKUP_INCOMING:-/incoming}
VERIFY_DAY=${BACKUP_VERIFY_DAY:-0}
# Docker Compose keeps ./backups on the server itself, where other accounts must not read the
# dumps: BACKUP_UMASK=027 there (the app reads them as group root). Backups made before that
# lose their access for others once. Kubernetes: a volume only these pods mount.
umask "${BACKUP_UMASK:-022}"
case "${BACKUP_UMASK:-}" in ?*7) chmod -R o-rwx "$BACKUPS" 2>/dev/null || true ;; esac

log() { echo "[backup] $(date -u +%FT%TZ) $*"; }

# SQL with values passed as psql variables (never pasted into the statement).
db_record() { # db_record "SQL with :'name' :'v1' :'v2'" name v1 v2
  sql=$1; shift
  printf '%s\n' "$sql" | psql -qAt -v ON_ERROR_STOP=1 -v name="$1" -v v1="${2:-}" -v v2="${3:-}" >/dev/null 2>&1     || log "could not record this in the database (it is updated by the next start)"
}

record_backup() { # record_backup NAME
  dir="$BACKUPS/$1"
  bytes=$(( $(du -sk "$dir" | cut -f1) * 1024 ))
  files=$(ls -1 "$dir" | tr '
' ',' | sed 's/,$//')
  db_record "insert into selfhost.backups (name, taken_at, size_bytes, files)
    values (:'name', now(), :'v1'::bigint, :'v2')
    on conflict (name) do update set size_bytes = excluded.size_bytes, files = excluded.files;
    delete from selfhost.backups where taken_at < now() - make_interval(days => ${KEEP} + 1);" "$1" "$bytes" "$files"
}

verify_result() { # verify_result NAME true|false|null "detail"
  db_record "update selfhost.backups set verified_at = now(), verify_ok = nullif(:'v1', 'null')::boolean,
    verify_detail = :'v2' where name = :'name'" "$1" "$2" "$3"
  log "restore test $1: $2 · $3"
}

newest() { ls -1 "$BACKUPS" 2>/dev/null | grep -E '^[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{4}$' | sort | tail -n 1; }

# Restore test: proves the newest backup can be restored, without touching the live data.
verify() { # verify [NAME]
  name=${1:-$(newest)}
  [ -n "$name" ] || { log "restore test: no backup yet"; return 0; }
  dir="$BACKUPS/$name"
  if [ ! -f "$dir/database.dump" ]; then
    # Encrypted: keep the result of the test made before it was encrypted.
    earlier=$(printf '%s\n' "select case when verify_ok then 'true' else 'false' end || ' · ' || coalesce(verify_detail, '')
      from selfhost.backups where name = :'name' and verify_ok is not null" |
      psql -qAt -v name="$name" 2>/dev/null || true)
    if [ -n "$earlier" ]; then
      log "restore test $name: $earlier (tested before it was encrypted)"
    else
      verify_result "$name" null "encrypted: it cannot be tested without the private key (the weekly test runs before encryption)"
    fi
    return 0
  fi
  restore_test "$name" "$dir/database.dump"
  verify_result "$name" "$test_ok" "$test_detail"
}

restore_test() { # restore_test NAME DUMP → test_ok (true|false|null) and test_detail
  # A test cut off earlier (restart, update) leaves its database behind: drop those first.
  psql -qAt -c "select datname from pg_database where datname like 'eahub_restore_test_%'" 2>/dev/null |
    while read -r old; do dropdb --if-exists "$old" >/dev/null 2>&1 || true; done
  tmp="eahub_restore_test_$(date -u +%s)"
  if ! createdb "$tmp" 2>/tmp/verify.err; then
    test_ok=null
    test_detail="skipped: this database user cannot create a test database ($(head -c 150 /tmp/verify.err | tr '\n' ' '))"
    return 0
  fi
  # Counted first: the encryption service may take the file while it is being tested.
  expected=$(dump_tables "$2")
  if imported "$1"; then
    # Uploaded: this site's own tables (from the live database), then the backup's rows only.
    pg_dump --schema-only --no-owner --no-privileges --exclude-schema=selfhost_ops "$PGDATABASE" 2>/tmp/verify.err |
      psql -q -d "$tmp" >/dev/null 2>>/tmp/verify.err || true
    if ! load_rows "$2" "$tmp" >/tmp/verify.err 2>&1; then
      dropdb --if-exists "$tmp" >/dev/null 2>&1 || log "could not drop $tmp"
      test_ok=false test_detail="uploaded backup: $(head -c 200 /tmp/verify.err | tr '\n' ' ')"
      return 0
    fi
  else
    pg_restore --no-owner --no-privileges --dbname="$tmp" "$2" 2>/tmp/verify.err || true
  fi
  # Compared with the dump's own table list, so an older backup (another schema) tests fine.
  # "<id>; <oid> <oid> TABLE <schema> <name> …" (not "TABLE DATA", the rows of each table).
  restored=$(psql -qAt -d "$tmp" -c "select count(*) from information_schema.tables
    where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema')" 2>/dev/null || echo 0)
  products=$(psql -qAt -d "$tmp" -c "select count(*) from public.products" 2>/dev/null || echo "?")
  users=$(psql -qAt -d "$tmp" -c "select count(*) from auth.users" 2>/dev/null || echo "?")
  dropdb --if-exists "$tmp" >/dev/null 2>&1 || log "could not drop $tmp"
  if [ "$restored" != 0 ] && [ "$restored" = "$expected" ] && [ "$products" != "?" ] && [ "$users" != "?" ]; then
    test_ok=true test_detail="$restored tables, $products products, $users accounts restored"
  else
    test_ok=false test_detail="restored $restored of $expected tables; $(head -c 200 /tmp/verify.err | tr '\n' ' ')"
  fi
}

dump_tables() { # dump_tables FILE → number of tables in a backup's database.dump
  pg_restore -l "$1" 2>/dev/null | awk '$4 == "TABLE" && $5 != "DATA"' | wc -l | tr -d ' '
}
dump_migrations() { # dump_migrations FILE → database updates (migrations) recorded in it
  pg_restore -a -n drizzle -t __drizzle_migrations -f - "$1" 2>/dev/null |
    awk '/^COPY /{on=1; next} /^\\\.$/{on=0} on' | wc -l | tr -d ' '
}
live_migrations() { psql -qAt -c "select count(*) from drizzle.__drizzle_migrations" 2>/dev/null || echo 0; }
other_version() { # other_version FILE → a note when the backup is of another E20E-Hub version, else nothing
  have=$(dump_migrations "$1") live=$(live_migrations)
  [ "$have" = "$live" ] && return 0
  if [ "$have" -lt "$live" ]; then
    echo "it is from an older E20E-Hub version ($have database updates, this server $live): an uploaded backup is restored as rows only, so it must be from the same version. Update the server it comes from and back it up again, or restore it from the command line (docs/en/backup.md)"
  else
    echo "it is from a newer E20E-Hub version ($have database updates, this server $live): update this server first, then restore it"
  fi
}

# ---------- backups uploaded in the admin panel: their rows only ----------
# A backup made on this server is restored with pg_restore. One uploaded in the admin panel
# (marked by a .imported file) may have been made by anyone: pg_restore would run what it holds (table
# definitions, functions, constraints) as the database superuser. Its rows go into this site's
# own tables instead: nothing of the file runs as SQL. Its tables must be this site's tables,
# and anything else in it (large objects, INSERT statements) refuses the whole restore.
imported() { [ -f "$BACKUPS/$1/.imported" ]; }

load_rows() { # load_rows FILE DATABASE: the backup's rows replace those of the same tables
  file=$1 into=$2
  pg_restore --data-only -f /tmp/rows.sql "$file" 2>/tmp/rows.err || { echo "the backup's rows cannot be read"; return 1; }
  # The tables of this site, named as pg_dump names them (quote_ident follows the same rules).
  psql -d "$into" -qAt -c "select quote_ident(n.nspname) || '.' || quote_ident(c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p') and n.nspname not in ('information_schema', 'selfhost_ops')
      and n.nspname !~ '^pg_'" >/tmp/rows.tables || { echo "could not read this site's tables"; return 1; }
  : >/tmp/rows.list
  awk -v tables=/tmp/rows.tables -v list=/tmp/rows.list '
    function no(why) { print "refused: " why > "/dev/stderr"; bad = 1; exit 1 }
    function ident(s) { return s ~ /^[a-z_][a-z0-9_$]*$/ || s ~ /^"[A-Za-z0-9_ $-]+"$/ }
    BEGIN { while ((getline t < tables) > 0) site[t] = 1 }
    rows { print; if ($0 == "\\.") rows = 0; next }
    /^$/ || /^--/ { next }
    /^\\(un)?restrict [A-Za-z0-9]+$/ { next }
    /^SET client_encoding = / { if ($0 != "SET client_encoding = '\''UTF8'\'';") no("not UTF-8"); next }
    /^SET [a-z_]+ = [^;]*;$/ && $2 != "role" && $2 != "session_authorization" { next }
    $0 == "SELECT pg_catalog.set_config('\''search_path'\'', '\'''\'', false);" { next }
    /^SELECT pg_catalog\.setval\('\''[A-Za-z0-9_."$]+'\'', [0-9]+, (true|false)\);$/ { print; next }
    /^COPY [^ ]+ \(.*\) FROM stdin;$/ {
      table = $2; cols = $0; sub(/^COPY [^ ]+ \(/, "", cols); sub(/\) FROM stdin;$/, "", cols)
      if (!(table in site)) no("rows for " table ", which is not a table of this site")
      n = split(cols, c, /, /)
      for (i = 1; i <= n; i++) if (!ident(c[i])) no("a column name of " table)
      print "COPY " table " (" cols ") FROM stdin;"; print table > list; rows = 1; next
    }
    { no("an unexpected line: " substr($0, 1, 80)) }
    END { if (!bad && rows) no("rows without their end") }
  ' /tmp/rows.sql >/tmp/rows.load 2>/tmp/rows.err || { cat /tmp/rows.err; return 1; }
  [ -s /tmp/rows.list ] || { echo "the backup holds no rows of this site's tables"; return 1; }
  # One transaction: all rows or none. Triggers and foreign keys wait (as pg_restore
  # --disable-triggers); the tables in the backup are emptied first.
  { echo "begin;"
    echo "set session_replication_role = replica;"
    echo "truncate $(paste -sd, /tmp/rows.list) cascade;"
    cat /tmp/rows.load
    echo "commit;"
  } | psql -d "$into" -q -v ON_ERROR_STOP=1 >/dev/null 2>/tmp/rows.err ||
    { echo "the rows could not be loaded: $(head -c 300 /tmp/rows.err)"; return 1; }
}

# An encrypted backup restored from the admin panel: the admin typed the private key, and the
# app decrypted the backup into the shared uploads folder (the key itself is never written).
# What the app wrote is restored as rows only, like an upload, and removed afterwards.
decrypted_copy() { # decrypted_copy NAME → that folder, when NAME is encrypted and it is there
  case "$1" in "" | *[!0-9_-]*) return 0 ;; esac
  [ ! -f "$BACKUPS/$1/database.dump" ] && [ -f "$BACKUPS/$1/database.dump.enc" ] &&
    [ -f "$INCOMING/decrypted-$1/database.dump" ] && echo "$INCOMING/decrypted-$1"
  return 0
}
drop_decrypted_copy() { # drop_decrypted_copy NAME
  case "$1" in "" | *[!0-9_-]*) return 0 ;; esac
  rm -rf "$INCOMING/decrypted-$1"
}
safe_tar() { # safe_tar FILE: only plain files and folders inside, no links, no "/" or ".."
  tar -tzf "$1" >/tmp/tar.list 2>/dev/null || return 1
  ! grep -qE '^/|(^|/)\.\.(/|$)' /tmp/tar.list && ! tar -tvzf "$1" 2>/dev/null | grep -qE '^[lhcbp]'
}

restore_check() { # restore_check NAME: why it cannot be restored here, or nothing
  dir="$BACKUPS/$1"
  src=$(decrypted_copy "$1")
  if [ -n "$src" ]; then
    if [ -f "$src/storage.tar.gz" ] && ! safe_tar "$src/storage.tar.gz"; then
      echo "the uploaded files of backup $1 cannot be read"; return
    fi
  else
    if [ ! -f "$dir/database.dump" ] && [ -f "$dir/database.dump.enc" ]; then
      echo "backup $1 is encrypted: type its private key when restoring it, or decrypt it first (docs/en/backup.md)"; return
    fi
    src=$dir
  fi
  [ -f "$src/database.dump" ] || { echo "no such backup: $1"; return; }
  pg_restore -l "$src/database.dump" >/dev/null 2>&1 || { echo "backup $1 cannot be read"; return; }
  # A backup from another E20E-Hub version has another database layout than this app expects.
  have=$(dump_migrations "$src/database.dump"); want=$(live_migrations)
  if [ "$have" != "$want" ]; then
    echo "backup $1 is from another E20E-Hub version ($have database updates, this one has $want):" \
      "restore it from the command line (docs/en/backup.md, another version), then: docker compose up -d"
  fi
}

audit_restore() { # audit_restore WHO TARGET: the restore in the admin audit log
  printf '%s\n' "insert into public.admin_activity (actor_id, actor_email, action, target)
    values ('00000000-0000-0000-0000-000000000000', left(:'who', 320), 'server.restore', left(:'v1', 200))" |
    psql -q -v ON_ERROR_STOP=1 -v who="$1" -v v1="$2" >/dev/null 2>&1 || log "could not write the restore to the admin audit log"
}

restore_backup() { # restore_backup NAME [WHO]
  name=$1 who=${2:-command line}
  dir="$BACKUPS/$name"
  rows_only=
  if imported "$name" && [ "${TRUSTED:-}" != 1 ]; then rows_only=1; fi
  copy=$(decrypted_copy "$name")
  if [ -n "$copy" ]; then
    dir=$copy rows_only=1
  elif [ ! -f "$dir/database.dump" ] && [ -f "$dir/database.dump.enc" ]; then
    echo "backup $name is encrypted: decrypt it first (docs/en/backup.md, backup-crypt.mjs decrypt-dir)"; return 1
  fi
  [ -f "$dir/database.dump" ] || { echo "no such backup: $dir"; return 1; }
  log "restoring database from $name …"
  # The admin panel's settings (address, mail, keys) stay as they are now: those in a backup
  # may be of another server, encrypted with another key.
  psql -qAt -c "copy (select key, value from selfhost.settings) to stdout" >/tmp/settings.keep 2>/dev/null || : >/tmp/settings.keep
  # The admin audit log stays whole: the entries since the backup are put back after it.
  psql -qAt -c "copy (select id, actor_id, actor_email, action, target, created_at from public.admin_activity) to stdout" \
    >/tmp/activity.keep 2>/dev/null || : >/tmp/activity.keep
  # --clean replaces existing objects; roles and the Supabase-compatible schemas are
  # recreated by the migrate step, so run `migrate` first on a brand-new server.
  if [ -n "$rows_only" ]; then
    # Came through the app (uploaded, or decrypted for this restore): its rows into this
    # site's tables, all or none (see load_rows).
    if ! load_rows "$dir/database.dump" "$PGDATABASE" >/tmp/restore.err 2>&1; then
      audit_restore "$who" "$name (failed: $(head -c 150 /tmp/restore.err))"
      why=$(other_version "$dir/database.dump")
      what="uploaded backup"
      if [ -n "$copy" ]; then what=backup; fi
      echo "the $what was not restored, nothing changed: ${why:-$(head -c 300 /tmp/restore.err)}"
      return 1
    fi
  else
    pg_restore --clean --if-exists --no-owner --dbname="$PGDATABASE" "$dir/database.dump" 2>/tmp/restore.err || \
      log "pg_restore reported warnings (usually harmless 'does not exist' notices)"
  fi
  if [ -s /tmp/settings.keep ]; then
    { echo "begin; delete from selfhost.settings;"; echo "copy selfhost.settings (key, value) from stdin;"
      cat /tmp/settings.keep; printf '%s\n' '\.' 'commit;'; } | psql -q -v ON_ERROR_STOP=1 >/dev/null 2>&1 \
      || log "could not put back the admin panel's settings"
  fi
  { echo "begin;"
    if [ -s /tmp/activity.keep ]; then
      echo "create temp table activity_keep (id uuid, actor_id uuid, actor_email text, action text, target text, created_at timestamptz) on commit drop;"
      echo "copy activity_keep from stdin;"; cat /tmp/activity.keep; printf '%s\n' '\.'
      echo "insert into public.admin_activity (id, actor_id, actor_email, action, target, created_at)"
      echo "  select * from activity_keep on conflict (id) do nothing;"
    fi
    # A backup from before the audit trigger existed brings back user_roles without it.
    echo "do \$\$ begin if to_regprocedure('selfhost.audit_user_roles()') is not null"
    echo "  and to_regclass('public.user_roles') is not null then"
    echo "  drop trigger if exists selfhost_audit on public.user_roles;"
    echo "  create trigger selfhost_audit after insert or delete on public.user_roles"
    echo "    for each row execute function selfhost.audit_user_roles(); end if; end \$\$;"
    echo "commit;"
  } | psql -q -v ON_ERROR_STOP=1 >/dev/null 2>&1 \
    || log "could not put back the admin audit log"
  # Every table of the backup must be there now.
  expected=$(dump_tables "$dir/database.dump")
  present=$(pg_restore -l "$dir/database.dump" 2>/dev/null | awk '$4 == "TABLE" && $5 != "DATA" {print $5 "." $6}' |
    while read -r t; do
      # The table name comes from the backup file: a psql variable, never pasted into the SQL.
      printf '%s\n' "select to_regclass(:'t') is not null" | psql -qAt -v t="$t" 2>/dev/null
    done | grep -c '^t$' || true)
  if [ "$present" != "$expected" ]; then
    audit_restore "$who" "$name (failed: $present of $expected tables)"
    echo "only $present of $expected tables came back: $(grep -i error /tmp/restore.err | head -c 300)"
    return 1
  fi
  audit_restore "$who" "$name"
  if [ -f "$dir/storage.tar.gz" ]; then
    if [ -w "$STORAGE" ]; then
      log "restoring uploads …"
      find "$STORAGE" -mindepth 1 -delete
      tar -xzf "$dir/storage.tar.gz" -C "$STORAGE"
    else
      log "uploads volume is read-only here; skipped (see docs/en/backup.md)"
    fi
  fi
  log "restore finished"
}

# An uploaded backup restored in full (pg_restore), not as rows only: for one from another
# E20E-Hub version, by an operator on the server who knows where the file comes from. The admin
# panel never does this. The data as it is now is backed up first.
restore_upload() { # restore_upload NAME [--yes]
  # backup_now and restore_backup set $name: keep the target in its own variable.
  target=$1 name=$1
  case "$name" in "" | *[!0-9_-]*) echo "not a backup name: $name"; return 1 ;; esac
  dir="$BACKUPS/$name"
  [ -d "$dir" ] || { echo "no such backup: $name (backup.sh list)"; return 1; }
  imported "$name" || { echo "$name was not uploaded in the admin panel: restore it with  backup.sh restore $name"; return 1; }
  if [ ! -f "$dir/database.dump" ]; then restore_check "$name"; return 1; fi
  pg_restore -l "$dir/database.dump" >/dev/null 2>&1 || { echo "backup $name cannot be read"; return 1; }
  note=$(other_version "$dir/database.dump")
  echo "WARNING: $name was uploaded in the admin panel. Restored in full, everything the file holds"
  echo "runs with the database's own rights (tables, functions, triggers). Go on only if you know"
  echo "where the file comes from. The data as it is now is backed up first."
  echo "تحذير: هذه النسخة رُفعت من لوحة الإدارة. استعادتها كاملة تنفّذ كل ما في الملف بصلاحيات قاعدة"
  echo "البيانات. تابع فقط إن كنت تعرف مصدر الملف. تُؤخذ نسخة من البيانات الحالية أولاً."
  if [ -n "$note" ]; then echo "Note: $note"; fi
  if [ "${2:-}" != --yes ]; then
    if [ -t 0 ]; then
      printf 'Type the backup name to restore it / اكتب اسم النسخة للتأكيد: '
      read -r answer
      [ "$answer" = "$name" ] || { echo "not restored / لم تُستعد"; return 1; }
    else
      echo "not restored: run it in a terminal, or add --yes to confirm"; return 1
    fi
  fi
  maintenance "restore $name"
  if ! backup_now >/tmp/before.out 2>&1; then
    maintenance off; echo "the backup before the restore failed, nothing changed: $(tail -c 200 /tmp/before.out)"; return 1
  fi
  before=$(grep -o 'saved [^ ]*' /tmp/before.out | tail -n 1 | cut -d' ' -f2)
  TRUSTED=1
  if restore_backup "$target" "command line (uploaded backup, in full)"; then
    TRUSTED=; maintenance off
    echo "restored $target in full (the data before it is in backup $before)"
    echo "Now bring the database up to this E20E-Hub version and start the site:  docker compose up -d"
    echo "الآن حدّث قاعدة البيانات إلى هذا الإصدار وشغّل الموقع:  docker compose up -d"
  else
    TRUSTED=; maintenance off
    echo "the restore failed (the data before it is in backup $before: backup.sh restore $before)"
    return 1
  fi
}

# ---------- tasks from the admin panel (selfhost_ops.jobs) ----------
ops() { # ops "SQL with :'id' :'v1'" id v1   (values as psql variables)
  printf '%s\n' "$1" | psql -qAt -v ON_ERROR_STOP=1 -v id="${2:-}" -v v1="${3:-}" 2>/dev/null
}
maintenance() { # maintenance "reason" | maintenance off
  if [ "$1" = off ]; then ops "delete from selfhost_ops.state where key = 'maintenance'" >/dev/null || true
  else ops "insert into selfhost_ops.state (key, value) values ('maintenance', :'v1')
    on conflict (key) do update set value = excluded.value, updated_at = now()" "" "$1" >/dev/null || true; fi
}
finish_job() { # finish_job ID done|failed "detail"
  printf '%s\n' "update selfhost_ops.jobs set status = :'v1', finished_at = now(), detail = :'v2' where id = :'id'::bigint" |
    psql -qAt -v ON_ERROR_STOP=1 -v id="$1" -v v1="$2" -v v2="$3" >/dev/null 2>&1 || log "could not record task $1 as $2"
}
import_upload() { # import_upload UPLOAD-ID → prints the new backup's name
  up="$INCOMING/$1"
  case "$1" in "" | *[!A-Za-z0-9-]*) echo "bad upload id"; return 1 ;; esac
  [ -f "$up/database.dump" ] || { echo "no database.dump in the upload"; return 1; }
  pg_restore -l "$up/database.dump" >/dev/null 2>&1 || { echo "database.dump is not a pg_dump backup"; return 1; }
  if [ -f "$up/storage.tar.gz" ]; then
    tar -tzf "$up/storage.tar.gz" >/dev/null 2>&1 || { echo "storage.tar.gz is not a tar.gz archive"; return 1; }
    safe_tar "$up/storage.tar.gz" || { echo "storage.tar.gz holds links or paths outside the uploads folder"; return 1; }
  fi
  name=$(date -u +%Y-%m-%d_%H%M)
  while [ -e "$BACKUPS/$name" ]; do sleep 60; name=$(date -u +%Y-%m-%d_%H%M); done
  mkdir -p "$BACKUPS/$name"
  for f in database.dump storage.tar.gz; do [ -f "$up/$f" ] && mv "$up/$f" "$BACKUPS/$name/$f"; done
  : >"$BACKUPS/$name/.imported" # restored as rows only (load_rows)
  rm -rf "$up"
  record_backup "$name"
  echo "$name"
}
run_jobs() {
  while :; do
    job=$(ops "update selfhost_ops.jobs set status = 'running', started_at = now()
      where id = (select id from selfhost_ops.jobs where status = 'pending'
        and kind in ('backup', 'verify', 'restore', 'import') order by id limit 1 for update skip locked)
      returning id || '|' || kind || '|' || coalesce(arg, '')") || return 0
    [ -n "$job" ] || return 0
    id=${job%%|*}; rest=${job#*|}; kind=${rest%%|*}; arg=${rest#*|}
    log "task $id: $kind $arg"
    case "$kind" in
      backup)
        if backup_now >/tmp/job.out 2>&1; then finish_job "$id" done "$(grep -o 'saved .*' /tmp/job.out | tail -n 1)"
        else finish_job "$id" failed "$(tail -c 300 /tmp/job.out)"; fi ;;
      verify)
        verify "$arg" >/tmp/job.out 2>&1 || true
        result=$(grep -o 'restore test .*' /tmp/job.out | tail -n 1)
        case "$result" in
          *": false"*) finish_job "$id" failed "$result" ;;
          *) finish_job "$id" done "$result" ;;
        esac ;;
      restore)
        case "$arg" in *[!0-9_-]* | "") finish_job "$id" failed "not a backup name: $arg"; continue ;; esac
        # Checked before the site goes into maintenance.
        why=$(restore_check "$arg")
        if [ -n "$why" ]; then drop_decrypted_copy "$arg"; finish_job "$id" failed "$why"; continue; fi
        maintenance "restore $arg"
        # A backup of the data as it is now comes first, so the restore can be undone.
        if ! backup_now >/tmp/job.out 2>&1; then
          maintenance off; drop_decrypted_copy "$arg"
          finish_job "$id" failed "the backup before the restore failed: $(tail -c 200 /tmp/job.out)"; continue
        fi
        before=$(grep -o 'saved [^ ]*' /tmp/job.out | tail -n 1 | cut -d' ' -f2)
        who=$(ops "select coalesce(requested_by, '') from selfhost_ops.jobs where id = :'id'::bigint" "$id")
        if restore_backup "$arg" "$who" >/tmp/job.out 2>&1; then
          finish_job "$id" done "restored $arg (the data before it is in backup $before)"
        else
          finish_job "$id" failed "$(tail -c 300 /tmp/job.out) (the data before it is in backup $before)"
        fi
        drop_decrypted_copy "$arg"
        maintenance off ;;
      import)
        if out=$(import_upload "$arg" 2>&1); then
          note=$(other_version "$BACKUPS/$out/database.dump")
          finish_job "$id" done "imported as $out${note:+ · note: $note}"
        else finish_job "$id" failed "$out"; fi ;;
      *) finish_job "$id" failed "unknown task" ;;
    esac
  done
}

verify_due() { [ "$VERIFY_DAY" != off ] && [ "$(date -u +%w)" = "$VERIFY_DAY" ]; }

backup_now() { # backup_now [test]: "test" also runs the restore test on the new backup
  name=$(date -u +%Y-%m-%d_%H%M)
  # Never replace an existing backup (one a restore is about to use may have this minute's name),
  # and never share a name with another backup started in the same minute (the daily one of the
  # backup service and the one before the migrations, when the site starts in the backup hour):
  # creating the .partial folder claims the name, the other waits for the next minute.
  while [ -e "$BACKUPS/$name" ] || ! mkdir "$BACKUPS/$name.partial" 2>/dev/null; do
    sleep 5; name=$(date -u +%Y-%m-%d_%H%M)
  done
  dir="$BACKUPS/$name"
  # selfhost_ops (tasks, maintenance flag) is never in a backup: a restore must not bring it back.
  # "|| return": where the caller uses "backup_now || …", set -e does not apply in here.
  pg_dump --format=custom --no-owner --exclude-schema=selfhost_ops --file="$dir.partial/database.dump" ||
    { rm -rf "$dir.partial"; return 1; }
  if [ -d "$STORAGE" ]; then
    tar -czf "$dir.partial/storage.tar.gz" -C "$STORAGE" . || { rm -rf "$dir.partial"; return 1; }
  fi
  # Tested while still ".partial": the encryption service only takes finished backups.
  test_ok= test_detail=
  if [ "${1:-}" = test ]; then
    restore_test "$name" "$dir.partial/database.dump" || test_ok=null test_detail="the restore test could not run"
  fi
  mv "$dir.partial" "$dir"
  log "saved $name ($(du -sh "$dir" | cut -f1))"
  record_backup "$name"
  if [ -n "$test_ok" ]; then verify_result "$name" "$test_ok" "$test_detail"; fi
  # Keep the newest backups only.
  find "$BACKUPS" -mindepth 1 -maxdepth 1 -type d -name '20*' -mtime +"$KEEP" -exec rm -rf {} + || true
}

case "${1:-now}" in
  now)
    backup_now
    ;;
  scheduled)
    if verify_due; then backup_now test; else backup_now; fi
    ;;
  verify)
    verify "${2:-}"
    ;;
  list)
    ls -1 "$BACKUPS" | grep -v partial || echo "(no backups yet)"
    ;;
  restore)
    restore_backup "${2:?usage: backup.sh restore <backup-folder-name>}"
    ;;
  restore-upload)
    restore_upload "${2:?usage: backup.sh restore-upload <backup-folder-name> [--yes]}" "${3:-}"
    ;;
  jobs)
    run_jobs
    ;;
  loop)
    log "daily backups at ${HOUR}:00 UTC, keeping ${KEEP} days, into $BACKUPS"
    mkdir -p "$INCOMING" && chmod 1777 "$INCOMING" 2>/dev/null || true # the app writes uploads here
    # A task cut off by a restart: mark it failed and lift the maintenance page.
    ops "update selfhost_ops.jobs set status = 'failed', finished_at = now(),
      detail = 'interrupted (the backup service restarted)' where status = 'running' and kind not in ('update', 'db-password')" >/dev/null 2>&1 || true
    maintenance off
    last=""
    while true; do
      today=$(date -u +%F)
      if [ "$(date -u +%H | sed 's/^0//')" = "$HOUR" ] && [ "$last" != "$today" ]; then
        if verify_due; then backup_now test || log "backup failed"; else backup_now || log "backup failed"; fi
        last=$today
      fi
      run_jobs || true
      # Uploads never imported (a closed browser) are removed after a day.
      find "$INCOMING" -mindepth 1 -maxdepth 1 -type d -mmin +1440 -exec rm -rf {} + 2>/dev/null || true
      sleep 10
    done
    ;;
  *)
    echo "usage: backup.sh loop|now|scheduled|verify [name]|list|restore <name>|restore-upload <name> [--yes]|jobs"
    exit 2
    ;;
esac
