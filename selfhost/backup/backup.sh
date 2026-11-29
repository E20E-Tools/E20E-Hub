#!/bin/sh
# EA-Hub backups (runs inside the postgres:16 image; PG* variables come from compose/Helm).
#
#   backup.sh loop              daily backup at BACKUP_HOUR_UTC, keeps BACKUP_KEEP_DAYS days
#   backup.sh now               one backup right now
#   backup.sh scheduled         one backup, plus the restore test on BACKUP_VERIFY_DAY (Kubernetes)
#   backup.sh verify [<name>]   restore test: the backup (default: the newest) into a temporary
#                               database, compared with the live one, then dropped
#   backup.sh list              list backups
#   backup.sh restore <name>    restore database (+ uploads if present) from /backups/<name>
#
# Every backup and restore test is recorded in selfhost.backups, which the admin panel and the
# e-mail alerts read. The restore test runs weekly, after the backup on BACKUP_VERIFY_DAY
# (0 = Sunday … 6; "off" = never).
#
# A backup is a folder /backups/<YYYY-MM-DD_HHMM>/ with:
#   database.dump   pg_dump custom format (pg_restore can read it)
#   storage.tar.gz  uploaded files (when /data/storage is mounted)
set -eu

BACKUPS=${BACKUP_DIR:-/backups}
STORAGE=${STORAGE_DIR:-/data/storage}
KEEP=${BACKUP_KEEP_DAYS:-14}
HOUR=${BACKUP_HOUR_UTC:-1}
VERIFY_DAY=${BACKUP_VERIFY_DAY:-0}

log() { echo "[backup] $(date -u +%FT%TZ) $*"; }

# SQL with values passed as psql variables (never pasted into the statement).
db_record() { # db_record "SQL with :'name' :'v1' :'v2'" name v1 v2
  sql=$1; shift
  printf '%s
' "$sql" | psql -qAt -v ON_ERROR_STOP=1 -v name="$1" -v v1="${2:-}" -v v2="${3:-}" >/dev/null 2>&1     || log "could not record this in the database (it is updated by the next start)"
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
    verify_result "$name" null "encrypted (or no database dump): test it where the private key is, see docs/backup.md"
    return 0
  fi
  # A test cut off earlier (restart, update) leaves its database behind: drop those first.
  psql -qAt -c "select datname from pg_database where datname like 'eahub_restore_test_%'" 2>/dev/null |
    while read -r old; do dropdb --if-exists "$old" >/dev/null 2>&1 || true; done
  tmp="eahub_restore_test_$(date -u +%s)"
  if ! createdb "$tmp" 2>/tmp/verify.err; then
    verify_result "$name" null "skipped: this database user cannot create a test database ($(head -c 150 /tmp/verify.err | tr '
' ' '))"
    return 0
  fi
  pg_restore --no-owner --no-privileges --dbname="$tmp" "$dir/database.dump" 2>/tmp/verify.err || true
  # Compared with the dump's own table list, so an older backup (another schema) tests fine.
  # "<id>; <oid> <oid> TABLE <schema> <name> …" (not "TABLE DATA", the rows of each table).
  expected=$(pg_restore -l "$dir/database.dump" 2>/dev/null | awk '$4 == "TABLE" && $5 != "DATA"' | wc -l | tr -d ' ')
  restored=$(psql -qAt -d "$tmp" -c "select count(*) from information_schema.tables
    where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema')" 2>/dev/null || echo 0)
  products=$(psql -qAt -d "$tmp" -c "select count(*) from public.products" 2>/dev/null || echo "?")
  users=$(psql -qAt -d "$tmp" -c "select count(*) from auth.users" 2>/dev/null || echo "?")
  dropdb --if-exists "$tmp" >/dev/null 2>&1 || log "could not drop $tmp"
  if [ "$restored" != 0 ] && [ "$restored" = "$expected" ] && [ "$products" != "?" ] && [ "$users" != "?" ]; then
    verify_result "$name" true "$restored tables, $products products, $users accounts restored"
  else
    verify_result "$name" false "restored $restored of $expected tables; $(head -c 200 /tmp/verify.err | tr '
' ' ')"
  fi
}

verify_due() { [ "$VERIFY_DAY" != off ] && [ "$(date -u +%w)" = "$VERIFY_DAY" ]; }

backup_now() {
  name=$(date -u +%Y-%m-%d_%H%M)
  dir="$BACKUPS/$name"
  mkdir -p "$dir.partial"
  pg_dump --format=custom --no-owner --file="$dir.partial/database.dump"
  if [ -d "$STORAGE" ]; then
    tar -czf "$dir.partial/storage.tar.gz" -C "$STORAGE" .
  fi
  rm -rf "$dir"
  mv "$dir.partial" "$dir"
  log "saved $name ($(du -sh "$dir" | cut -f1))"
  record_backup "$name"
  # Keep the newest backups only.
  find "$BACKUPS" -mindepth 1 -maxdepth 1 -type d -name '20*' -mtime +"$KEEP" -exec rm -rf {} + || true
}

case "${1:-now}" in
  now)
    backup_now
    ;;
  scheduled)
    backup_now
    if verify_due; then verify; fi
    ;;
  verify)
    verify "${2:-}"
    ;;
  list)
    ls -1 "$BACKUPS" | grep -v partial || echo "(no backups yet)"
    ;;
  restore)
    name=${2:?usage: backup.sh restore <backup-folder-name>}
    dir="$BACKUPS/$name"
    if [ ! -f "$dir/database.dump" ] && [ -f "$dir/database.dump.enc" ]; then
      echo "backup $name is encrypted: decrypt it first (docs/backup.md, backup-crypt.mjs decrypt-dir)"; exit 1
    fi
    [ -f "$dir/database.dump" ] || { echo "no such backup: $dir"; exit 1; }
    log "restoring database from $name …"
    # --clean replaces existing objects; roles and the Supabase-compatible schemas are
    # recreated by the migrate step, so run `migrate` first on a brand-new server.
    pg_restore --clean --if-exists --no-owner --dbname="$PGDATABASE" "$dir/database.dump" || \
      log "pg_restore reported warnings (usually harmless 'does not exist' notices)"
    if [ -f "$dir/storage.tar.gz" ]; then
      if [ -w "$STORAGE" ]; then
        log "restoring uploads …"
        find "$STORAGE" -mindepth 1 -delete
        tar -xzf "$dir/storage.tar.gz" -C "$STORAGE"
      else
        log "uploads volume is read-only here; skipped (see docs/backup.md)"
      fi
    fi
    log "restore finished"
    ;;
  loop)
    log "daily backups at ${HOUR}:00 UTC, keeping ${KEEP} days, into $BACKUPS"
    last=""
    while true; do
      today=$(date -u +%F)
      if [ "$(date -u +%H | sed 's/^0//')" = "$HOUR" ] && [ "$last" != "$today" ]; then
        backup_now || log "backup failed"
        if verify_due; then verify || log "restore test failed to run"; fi
        last=$today
      fi
      sleep 60
    done
    ;;
  *)
    echo "usage: backup.sh loop|now|scheduled|verify [name]|list|restore <name>"
    exit 2
    ;;
esac
