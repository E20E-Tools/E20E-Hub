#!/usr/bin/env bash
# E20E-Hub self-host (Docker Compose): update to the newest release in one command.
#
#   ./update.sh                    newest release
#   ./update.sh --version v1.4.1   a given release
#   ./update.sh --check            only say whether an update is available
#   ./update.sh --yes              do not ask before updating
#   ./update.sh --auto weekly      update by itself every Sunday 03:17 (server time); or daily
#   ./update.sh --auto off         stop updating by itself
#   ./update.sh --panel on         let admins start the update with "Update now" in the admin panel
#   ./update.sh --panel off        remove that button again
#   EA_HUB_DIR=/opt/ea-hub bash update.sh   a copy of this script, for an installation without it
#
# Steps: backup now → check out the release → app image of that release → restart → wait until
# the site is healthy. If it does not become healthy, the previous files and image are restored.
# The previous app starts only when the migration history is unchanged. Otherwise the operator
# uses the named pre-update backup to recover the database before starting it again.
# Your .env, uploaded files and backups are not touched.
# Only one update runs at a time (a lock in .git), whether by hand, scheduled or from the panel.
#
# The whole script is read before it runs (main is called on the last line), because the
# checkout below can replace this file with the release's version.
set -euo pipefail

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
info() { printf '  %s\n' "$*"; }
warn() { printf '\033[33m! %s\033[0m\n' "$*"; }
die() { printf '\033[31mx %s\033[0m\n' "$*" >&2; exit 1; }

IMAGE_REPO=ghcr.io/e20e-tools/ea-hub-selfhost

env_get() { sed -n "s/^$1=//p" .env | tail -n 1 | sed "s/^['\"]//; s/['\"]\$//"; }
env_set() { # env_set KEY VALUE  (VALUE has no ' or #)
  if grep -q "^$1=" .env; then sed -i.bak "s#^$1=.*#$1='$2'#" .env && rm -f .env.bak
  else printf "%s='%s'\n" "$1" "$2" >> .env; fi
}

wait_healthy() { # wait_healthy SECONDS
  local end=$((SECONDS + $1)) state=""
  while [ $SECONDS -lt $end ]; do
    state=$(docker compose ps app --format '{{.Health}}' 2>/dev/null || true)
    [ "$state" = healthy ] && return 0
    sleep 5
  done
  return 1
}

# One schedule per installation: a site of several on one server (selfhost/scripts/instances.sh)
# has its own file, named after it.
cron_file() {
  local site=""
  [ -f .env ] && site=$(env_get EA_HUB_INSTANCE)
  printf '/etc/cron.d/ea-hub-update%s' "${site:+-$site}"
}
# Updates on a schedule (cron, as root): the same steps as by hand, with --yes. A failed update
# rolls back by itself; the log is /var/log/ea-hub-update.log.
auto_schedule() {
  local when=$1 dir spec CRON_FILE LOG
  dir=$(pwd -P)
  CRON_FILE=$(cron_file)
  LOG=/var/log/${CRON_FILE##*/}.log
  case "$when" in
    off)
      if [ -f "$CRON_FILE" ]; then rm -f "$CRON_FILE" || die "run it with sudo"; fi
      bold "Automatic updates are off"; return ;;
    weekly) spec="17 3 * * 0" ;;
    daily) spec="17 3 * * *" ;;
    *) die "--auto takes weekly, daily or off" ;;
  esac
  [ "$(id -u)" = 0 ] || die "run it with sudo: sudo ./update.sh --auto $when"
  [ -d /etc/cron.d ] || die "cron is not installed (apt install cron / dnf install cronie)"
  [ -f "$dir/.env" ] || die "no .env here: run ./setup.sh first"
  cat > "$CRON_FILE" <<CRON
# E20E-Hub: automatic updates ($when). Turn off: sudo $dir/update.sh --auto off
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
$spec root cd $dir && ./update.sh --yes >> $LOG 2>&1
CRON
  chmod 644 "$CRON_FILE"
  bold "Automatic updates: $when (cron: $spec) · log: $LOG"
  info "Off again: sudo ./update.sh --auto off"
}

# One update at a time: by hand, scheduled (--auto) and from the panel (--panel) share a lock.
# The update a panel request starts runs in a child process, which inherits it.
take_lock() {
  [ -n "${EA_HUB_UPDATE_LOCKED:-}" ] && return 0
  command -v flock >/dev/null 2>&1 || die "flock is required to run updates (install util-linux)"
  { exec 9>>.git/ea-hub-update.lock; } 2>/dev/null || die "cannot open the update lock"
  flock -n 9 || return 1
  export EA_HUB_UPDATE_LOCKED=1
}

# ---------- "Update now" in the admin panel (Docker Compose) ----------
# The app never gets access to Docker: the button only records a request (selfhost_ops.jobs,
# kind 'update'). A cron entry on this server (--panel on, as root) runs --panel-run every
# minute: it records that it is alive (the panel shows the button only then), takes the oldest
# request and runs the same update as by hand with --yes (backup first, rollback on failure).
# The request carries nothing the update uses: it always goes to the newest release.
# One entry per installation: a site of several on one server has its own, named after it.
panel_schedule() {
  local dir site="" PANEL_CRON LOG
  dir=$(pwd -P)
  [ -f .env ] && site=$(env_get EA_HUB_INSTANCE)
  PANEL_CRON=/etc/cron.d/ea-hub-panel-update${site:+-$site}
  LOG=/var/log/ea-hub-update${site:+-$site}.log
  case "$1" in
    off)
      if [ -f "$PANEL_CRON" ]; then rm -f "$PANEL_CRON" || die "run it with sudo"; fi
      ops_sql "delete from selfhost_ops.state where key in ('update_agent', 'db_password_agent')" >/dev/null 2>&1 || true
      bold "\"Update now\" in the admin panel is off"; return ;;
    on) ;;
    *) die "--panel takes on or off" ;;
  esac
  [ "$(id -u)" = 0 ] || die "run it with sudo: sudo ./update.sh --panel on"
  [ -d /etc/cron.d ] || die "cron is not installed (apt install cron / dnf install cronie)"
  [ -f "$dir/.env" ] || die "no .env here: run ./setup.sh first"
  cat > "$PANEL_CRON" <<CRON
# E20E-Hub: "Update now" in the admin panel. Turn off: sudo $dir/update.sh --panel off
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
* * * * * root cd $dir && ./update.sh --panel-run >> $LOG 2>&1
CRON
  chmod 644 "$PANEL_CRON"
  bold "\"Update now\" in the admin panel: on (checked every minute) · log: $LOG"
  info "The button shows within a minute, with the next release. Off again: sudo ./update.sh --panel off"
}

ops_sql() { # ops_sql "SQL with :'id' :'v1' :'v2'" [id] [v1] [v2]   (values as psql variables)
  local db
  db=$(env_get POSTGRES_DB)
  printf '%s\n' "$1" | docker compose exec -T db psql -qAt -v ON_ERROR_STOP=1 -U postgres -d "${db:-eahub}" \
    -v id="${2:-}" -v v1="${3:-}" -v v2="${4:-}" 2>/dev/null
}

schema_state() {
  ops_sql "select md5(coalesce(string_agg(hash, ',' order by id), ''))
    from drizzle.__drizzle_migrations"
}

# "Change database passwords" in the admin panel (kind 'db-password'): new random passwords for
# the PostgreSQL superuser and the app's login, in the database and in .env, then the app
# restarts with them (selfhost/scripts/rotate-secrets.sh). They are never printed.
panel_db_password() {
  local id out status detail _try
  ops_sql "update selfhost_ops.jobs set status = 'failed', finished_at = now(), detail = case
      when status = 'running' then 'interrupted (the server or the agent stopped)'
      else 'not started within 15 minutes (the agent was off)' end
    where kind = 'db-password' and (status = 'running'
      or (status = 'pending' and created_at < now() - interval '15 minutes'))" >/dev/null || true
  id=$(ops_sql "update selfhost_ops.jobs set status = 'running', started_at = now()
    where id = (select id from selfhost_ops.jobs where kind = 'db-password' and status = 'pending'
      order by id limit 1 for update skip locked)
    returning id") || return 0
  [ -n "$id" ] || return 0
  echo "$(date -u '+%F %T') new database passwords requested in the admin panel (task $id)"
  out=$(mktemp)
  if bash selfhost/scripts/rotate-secrets.sh postgres >"$out" 2>&1 &&
    bash selfhost/scripts/rotate-secrets.sh app-db >>"$out" 2>&1; then
    status="done"; detail="new database passwords are set; the site restarted with them"
  else
    status=failed
    detail=$(sed 's/\x1b\[[0-9;]*m//g; /^[[:space:]]*$/d' "$out" | tail -n 2 | tr '\n' ' ' | cut -c1-300)
  fi
  cat "$out"; rm -f "$out"
  for _try in $(seq 1 30); do
    ops_sql "update selfhost_ops.jobs set status = :'v1', finished_at = now(), detail = :'v2'
      where id = :'id'::bigint" "$id" "$status" "$detail" >/dev/null && return 0
    sleep 10
  done
  warn "could not record the result of task $id: $status"
}

panel_run() {
  [ -f .env ] && [ -d .git ] || exit 0
  # Alive: the panel shows the button while this is recent. The database may be restarting.
  ops_sql "insert into selfhost_ops.state (key, value) values ('update_agent', 'cron'), ('db_password_agent', 'cron')
    on conflict (key) do update set value = excluded.value, updated_at = now()" >/dev/null || exit 0
  take_lock || exit 0 # an update runs already
  panel_db_password
  # Holding the lock, no update runs: a request marked running was cut off (a restart). One
  # left waiting longer than 15 minutes (the agent was off) is not started any more.
  ops_sql "update selfhost_ops.jobs set status = 'failed', finished_at = now(), detail = case
      when status = 'running' then 'interrupted (the server or the update stopped)'
      else 'not started within 15 minutes (the update agent was off)' end
    where kind = 'update' and (status = 'running'
      or (status = 'pending' and created_at < now() - interval '15 minutes'))" >/dev/null || true
  # Not while a backup task runs: the update takes a backup itself.
  [ -z "$(ops_sql "select 1 from selfhost_ops.jobs where kind <> 'update'
    and status in ('pending', 'running') limit 1")" ] || exit 0
  local id out status detail i
  id=$(ops_sql "update selfhost_ops.jobs set status = 'running', started_at = now()
    where id = (select id from selfhost_ops.jobs where kind = 'update' and status = 'pending'
      order by id limit 1 for update skip locked)
    returning id") || exit 0
  [ -n "$id" ] || exit 0
  echo "$(date -u '+%F %T') update requested in the admin panel (task $id)"
  out=$(mktemp)
  # A new process: the checkout replaces this file.
  if bash ./update.sh --yes >"$out" 2>&1; then status=done; else status=failed; fi
  cat "$out"
  detail=$(sed 's/\x1b\[[0-9;]*m//g; /^[[:space:]]*$/d' "$out" | tail -n 3 | tr '\n' ' ' | cut -c1-300)
  rm -f "$out"
  # The database may still be starting after the update.
  for i in $(seq 1 30); do
    ops_sql "update selfhost_ops.jobs set status = :'v1', finished_at = now(), detail = :'v2'
      where id = :'id'::bigint" "$id" "$status" "$detail" >/dev/null && return 0
    sleep 10
  done
  warn "could not record the result of task $id: $status"
}

main() {
  # EA_HUB_DIR: the installation folder, for running a downloaded copy of this script on an
  # installation older than this script (docs/en/deploy-docker.md).
  cd "${EA_HUB_DIR:-$(dirname "$0")}"
  local want="" yes=0 check=0
  while [ $# -gt 0 ]; do
    case "$1" in
      --version) want=${2:?--version needs a tag like v1.4.1}; shift ;;
      --yes|-y) yes=1 ;;
      --check) check=1 ;;
      --auto) auto_schedule "${2:?--auto needs weekly, daily or off}"; exit 0 ;;
      --panel) panel_schedule "${2:?--panel needs on or off}"; exit 0 ;;
      --panel-run) panel_run; exit 0 ;;
      -h|--help) sed -n "2,19p" "$0"; exit 0 ;;
      *) die "unknown option: $1 (see --help)" ;;
    esac
    shift
  done

  if [ ! -f .env ] && ls instances/*/.env >/dev/null 2>&1; then
    die "this server runs several sites: update each one with selfhost/scripts/instances.sh update <name>"
  fi
  [ -f .env ] || die "no .env here: run ./setup.sh first (this script updates an existing installation)"
  [ -d .git ] || die "this folder is not a git clone: update it as described in docs/en/deploy-docker.md"
  command -v docker >/dev/null && docker compose version >/dev/null 2>&1 || die "docker compose is not available"
  if [ "$check" != 1 ]; then
    take_lock || die "another update is running (by hand, scheduled or from the admin panel)"
  fi

  bold "E20E-Hub update"
  git fetch --tags -q origin || die "cannot reach the repository (offline? see selfhost/airgap/README.md)"
  local current target
  current=$(git describe --tags --exact-match 2>/dev/null || git rev-parse --short HEAD)
  if [ -n "$want" ]; then
    target="v${want#v}"
    git rev-parse -q --verify "refs/tags/$target" >/dev/null || die "no such release: $target"
  else
    target=$(git tag -l 'v*' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -n 1)
    [ -n "$target" ] || die "no release found"
  fi
  info "installed: $current   newest: $target"

  if [ "$current" = "$target" ] && [ "$(env_get EA_HUB_IMAGE)" = "$IMAGE_REPO:${target#v}" ]; then
    bold "✓ already up to date"
    exit 0
  fi
  [ "$check" = 1 ] && { bold "update available: $target   (run ./update.sh)"; exit 0; }

  local legacy_tls=0 changes
  changes=$(git status --porcelain --untracked-files=no)
  if [ "$changes" = " M deploy/compose/Caddyfile" ] &&
     grep -qE '^[[:space:]]*tls internal' deploy/compose/Caddyfile; then
    legacy_tls=1
  fi
  if [ -n "$changes" ] && [ "$legacy_tls" != 1 ]; then
    git status --short --untracked-files=no
    die "files of the installation were changed by hand (above). Keep a copy of them, then: git checkout -- . and run ./update.sh again"
  fi
  if [ "$yes" != 1 ]; then
    local a
    read -r -p "  Update $current → $target? [Y/n] " a || true
    case "${a:-y}" in [Yy]*) ;; *) info "cancelled"; exit 0 ;; esac
  fi

  # 1. Backup (database + uploaded files) while the current version runs.
  local backup="" backup_output="" backup_container=""
  backup_container=$(docker compose ps backup --status running -q) || die "cannot check the backup service"
  [ -n "$backup_container" ] || die "update blocked: start the backup service with docker compose up -d backup"
  info "backup…"
  backup_output=$(docker compose exec -T backup sh /backup/backup.sh now) ||
    die "update blocked: the backup command failed"
  backup=$(printf '%s\n' "$backup_output" | sed -n 's/.*saved \([^ ]*\).*/\1/p' | tail -n 1)
  [ -n "$backup" ] || die "update blocked: the backup command did not report a saved backup"
  info "backup: $backup (./backups/$backup)"

  if [ "$legacy_tls" = 1 ]; then
    env_set TLS_ISSUER internal
    git checkout -q -- deploy/compose/Caddyfile
    info "Caddyfile: \"tls internal\" is now TLS_ISSUER=internal in .env"
  fi

  # 2. Files and image of the release.
  local prev_ref prev_image image prev_schema
  prev_schema=$(schema_state) || die "update blocked: cannot read the database migration history"
  [ -n "$prev_schema" ] || die "update blocked: the database migration history is unavailable"
  prev_ref=$(git rev-parse HEAD)
  prev_image=$(env_get EA_HUB_IMAGE)
  image=$prev_image
  if [ -z "$image" ] || [[ "$image" =~ ^ghcr\.io/e20e-tools/ea-hub-selfhost:(latest|[0-9][0-9.]*)$ ]]; then
    image="$IMAGE_REPO:${target#v}"
  else
    warn "EA_HUB_IMAGE is your own image ($image): put the $target image there before updating"
  fi
  info "files → $target"
  git -c advice.detachedHead=false checkout -q "$target"
  env_set EA_HUB_IMAGE "$image"
  info "image → $image"
  if ! docker compose pull -q; then
    if docker image inspect "$image" >/dev/null 2>&1; then info "using the local image"
    else
      warn "cannot download $image: going back"
      git checkout -q "$prev_ref"; env_set EA_HUB_IMAGE "$prev_image"
      die "nothing was changed (check the internet connection and run ./update.sh again)"
    fi
  fi

  # 3. Restart: the migrate service updates the database, then the app starts.
  info "restart…"
  if docker compose up -d --remove-orphans && wait_healthy "${UPDATE_WAIT_SECONDS:-600}"; then
    # A running backup service keeps the backup.sh it started with: restart it on a new one.
    if ! git diff --quiet "$prev_ref" HEAD -- selfhost/backup/backup.sh 2>/dev/null &&
       docker compose ps backup --status running -q 2>/dev/null | grep -q .; then
      docker compose restart backup >/dev/null 2>&1 || warn "restart the backup service: docker compose restart backup"
    fi
    echo
    bold "✓ E20E-Hub $target is running"
    [ -n "$backup" ] && info "backup from before the update: ./backups/$backup"
    exit 0
  fi

  # 4. Not healthy: start the previous version again.
  echo
  warn "E20E-Hub $target did not become healthy. Last log lines:"
  docker compose logs --tail 40 migrate app 2>/dev/null || true
  warn "going back to $current…"
  # Stop the failed release before checking whether its migrations committed.
  # A database restore is a separate, explicit operation.
  local current_schema=""
  if docker compose stop app cron migrate; then
    current_schema=$(schema_state) || current_schema=""
  fi
  git checkout -q "$prev_ref"
  env_set EA_HUB_IMAGE "$prev_image"
  if [ "$current_schema" != "$prev_schema" ]; then
    warn "the database migration history changed or could not be verified"
    warn "restore the pre-update backup $backup before starting $current (docs/en/backup.md)"
    die "update to $target failed; database recovery is required"
  fi
  if docker compose up -d --remove-orphans && wait_healthy "${UPDATE_WAIT_SECONDS:-300}"; then
    bold "the previous version ($current) runs again"
  else
    warn "the previous version does not start either"
  fi
  info "backup from before the update: ./backups/$backup"
  die "update to $target failed (logs: docker compose logs migrate app)"
}

main "$@"
