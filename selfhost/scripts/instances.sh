#!/usr/bin/env bash
# E20E-Hub: several separate sites on one server (docs/en/multiple-sites.md).
#
# Each site is its own Docker Compose project in instances/<name>/ (its own copy of these files,
# .env, database, uploads, backups, network and CPU/memory limits); one site stopping, failing
# or being updated never touches another, and no site can reach another's network or data.
# A small shared gateway owns ports 80 and 443 and passes each visitor to the site that owns
# the name asked for, without decrypting anything: every site keeps its own HTTPS certificates,
# and its admin panel manages its address and certificate as on a single installation.
#
#   instances.sh create <name> --address <domain or IP> [--cpus N] [--memory 2g]
#                                         [--version vX.Y.Z] [--set KEY=VALUE]...
#                                  a new site; prints the link and setup code of its first admin
#   instances.sh list              every site: address, status, version
#   instances.sh start|stop|restart <name>
#   instances.sh update <name> [--version vX.Y.Z] [--yes] [--check] [--auto weekly|daily|off]
#                                  update.sh of that site: backup first, automatic rollback
#   instances.sh backup <name>     a backup now (instances/<name>/backups)
#   instances.sh logs <name> [service] [-f]
#   instances.sh remove <name> [--yes] [--no-backup]
#                                  stops it and deletes its data; keeps a final backup and its
#                                  .env in instances/.removed/ unless --no-backup
#   instances.sh migrate <name> [--yes] [--address <domain or IP>]
#                                  turns the single installation of this folder into site <name>
#                                  (same data, volumes and certificates; nothing is copied)
#   instances.sh gateway status|start|stop|restart|logs|routes|join|update [--version vX.Y.Z]
#                                  the gateway is shared with the other self-hosted apps of this
#                                  server (Tech Radar, ...): deploy/gateway/selfhost-gateway.sh
#
# Run it from the E20E-Hub folder (e.g. /opt/ea-hub) as a user that can use Docker.
# Needs Docker Compose 2.24.4 or newer.
set -euo pipefail

# Colours only on a terminal (output read by scripts and logs stays plain).
if [ -t 1 ]; then B=$'\033[1m' Y=$'\033[33m' R=$'\033[31m' N=$'\033[0m'; else B="" Y="" R="" N=""; fi
bold() { printf '%s%s%s\n' "$B" "$*" "$N"; }
info() { printf '  %s\n' "$*"; }
warn() { printf '%s! %s%s\n' "$Y" "$*" "$N" >&2; }
die() { printf '%sx %s%s\n' "$R" "$*" "$N" >&2; exit 1; }

ROOT=$(cd "$(dirname "$0")/../.." && pwd -P)
DIR=$ROOT/instances
GW=$DIR/gateway
IMAGE_REPO=ghcr.io/e20e-tools/ea-hub-selfhost
INSTANCE_FILES=docker-compose.yml:deploy/compose/instance.yml

usage() { sed -n '2,31p' "$0" | sed 's/^# \{0,1\}//'; }

# ---------------------------------------------------------------- helpers
env_get() { # env_get FILE KEY
  [ -f "$1" ] || return 0
  sed -n "s/^$2=//p" "$1" | tail -n 1 | sed "s/^['\"]//; s/['\"]\$//"
}
env_set() { # env_set FILE KEY VALUE  (VALUE has no ' or #)
  if grep -q "^$2=" "$1" 2>/dev/null; then sed -i.bak "s#^$2=.*#$2='$3'#" "$1" && rm -f "$1.bak"
  else printf "%s='%s'\n" "$2" "$3" >> "$1"; fi
}
random_secret() { openssl rand -hex "${1:-32}" 2>/dev/null || head -c "${1:-32}" /dev/urandom | od -An -tx1 | tr -d ' \n'; }

valid_name() { [[ "$1" =~ ^[a-z][a-z0-9-]{0,30}$ ]] && [ "$1" != gateway ] && [[ "$1" != *- ]]; }
site_dir() { printf '%s/%s' "$DIR" "$1"; }
is_site() { [ -f "$(site_dir "$1")/.env" ] && [ -n "$(env_get "$(site_dir "$1")/.env" EA_HUB_INSTANCE)" ]; }
need_site() {
  valid_name "${1:-}" || die "not a site name: ${1:-(none)} (see: instances.sh list)"
  is_site "$1" || die "no site named $1 (see: instances.sh list)"
}
sites() { # the names of all sites
  local d n
  for d in "$DIR"/*/; do
    n=$(basename "$d")
    valid_name "$n" && is_site "$n" && printf '%s\n' "$n"
  done
  return 0
}
in_site() { (cd "$(site_dir "$1")" && shift && "$@"); }
site_compose() { local n=$1; shift; in_site "$n" docker compose "$@"; }
edge_network() { printf 'ea-hub-edge-%s' "$1"; }
edge_alias() { printf 'site-%s' "$1"; }

need_docker() {
  command -v docker >/dev/null 2>&1 || die "Docker is not installed (sudo ./prepare-server.sh installs it)"
  docker info >/dev/null 2>&1 || die "cannot use Docker: run this as root (sudo) or as a member of the docker group"
  local v
  v=$(docker compose version --short 2>/dev/null | sed 's/^v//') || true
  [ -n "$v" ] || die "Docker Compose v2 is not available"
  printf '%s\n%s\n' 2.24.4 "$v" | sort -V -C ||
    die "Docker Compose $v is too old: 2.24.4 or newer is needed (sudo ./prepare-server.sh updates it)"
  command -v git >/dev/null 2>&1 || die "git is not installed"
  [ -d "$ROOT/.git" ] || die "$ROOT is not a git clone of E20E-Hub (see docs/en/multiple-sites.md)"
}

LOCKED=0
lock() { # one change at a time
  mkdir -p "$DIR"
  [ "$LOCKED" = 1 ] && return 0
  if command -v flock >/dev/null 2>&1; then
    exec 9>"$DIR/.lock"
    # Wait a little: the command that ran just before may still be closing, and a scheduled update
    # or the panel can hold the lock for a moment. Fail only when it stays busy.
    flock -w 30 9 || die "another instances.sh command is running: wait for it to finish"
  fi
  LOCKED=1
}

# Moves a path inside $ROOT, also when Docker created it as root (backups/).
move_path() { # move_path SRC DST
  mv "$1" "$2" 2>/dev/null && return 0
  docker run --rm --entrypoint mv -v "$ROOT:$ROOT" "${POSTGRES_IMAGE:-postgres:16-alpine}" "$1" "$2"
}
remove_path() { # remove_path PATH (inside $ROOT)
  rm -rf "$1" 2>/dev/null && [ ! -e "$1" ] && return 0
  docker run --rm --entrypoint rm -v "$ROOT:$ROOT" "${POSTGRES_IMAGE:-postgres:16-alpine}" -rf "$1"
}

# The name a site address becomes (as setup.sh writes it): an IP gets its temporary HTTPS name.
host_of_address() {
  local a
  a=$(printf '%s' "$1" | sed -E 's#^https?://##; s#/.*$##; s#:[0-9]+$##' | tr 'A-Z' 'a-z')
  if [[ "$a" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then printf '%s.sslip.io' "${a//./-}"; else printf '%s' "$a"; fi
}
host_of_url() { printf '%s' "$1" | sed -E 's#^https?://##; s#[:/].*$##' | tr 'A-Z' 'a-z'; }

wait_healthy() { # wait_healthy NAME SECONDS
  local end=$((SECONDS + $2)) state
  while [ $SECONDS -lt $end ]; do
    state=$(site_compose "$1" ps app --format '{{.Health}}' 2>/dev/null || true)
    [ "$state" = healthy ] && return 0
    sleep 4
  done
  return 1
}

# ---------------------------------------------------------------- gateway
# The shared gateway of this server (deploy/gateway/selfhost-gateway.sh): it owns ports 80/443 for
# the sites of every self-hosted app here (E20E-Hub, Tech Radar, ...). Up to 1.6.23 the E20E-Hub sites
# had a gateway of their own (Compose project ea-hub-gateway, instances/gateway/).
# shellcheck source=deploy/gateway/selfhost-gateway.sh
. "$ROOT/deploy/gateway/selfhost-gateway.sh"

# The image of this folder's release (the gateway runs router.mjs with its Node.js).
pinned_image() {
  local v
  v=$(git -C "$ROOT" describe --tags --exact-match 2>/dev/null | sed -n 's/^v\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)$/\1/p' || true)
  printf '%s:%s' "$IMAGE_REPO" "${v:-latest}"
}
site_image() { local i; i=$(env_get "$(site_dir "$1")/.env" EA_HUB_IMAGE); printf '%s' "${i:-$(pinned_image)}"; }

gw_init() { # gw_init [HTTP_PORT HTTPS_PORT]: the ports of a new gateway (kept when it exists)
  local hp=${1:-} sp=${2:-}
  # Ports set for the older E20E-Hub gateway carry over.
  [ -n "$hp" ] || hp=$(env_get "$GW/gateway.env" HTTP_PORT)
  [ -n "$sp" ] || sp=$(env_get "$GW/gateway.env" HTTPS_PORT)
  sg_ports "${hp:-80}" "${sp:-443}"
}

gw_container() { sg_container; }
gw_running() {
  local c
  c=$(sg_container)
  [ -n "$c" ] && [ "$(docker inspect -f '{{.State.Running}}' "$c" 2>/dev/null || true)" = true ]
}

ensure_network() { # the edge network of a site: only the gateway and that site's Caddy
  local net
  net=$(edge_network "$1")
  docker network inspect "$net" >/dev/null 2>&1 ||
    docker network create --internal --label "com.e20e.ea-hub.site=$1" "$net" >/dev/null
}

# Registers every site of this folder in the shared gateway and makes it match (a running gateway
# only joins or leaves networks: the other sites, of every app, are not interrupted).
gw_sync() {
  local n
  gw_init
  for n in $(sg_sites ea-hub); do is_site "$n" || sg_unregister ea-hub "$n"; done
  for n in $(sites); do
    ensure_network "$n"
    sg_register ea-hub "$n" "$(edge_alias "$n")" "$(edge_network "$n")" /api/selfhost/tls/allowed \
      "$(site_image "$n")" "$ROOT/deploy/gateway/router.mjs"
  done
  # The older gateway of these sites gives the ports to the shared one.
  if [ -n "$(docker ps -aq --filter label=com.docker.compose.project=ea-hub-gateway 2>/dev/null || true)" ]; then
    sg_stop_project ea-hub-gateway
    SG_RECREATE=1
  fi
  sg_sync
}

gw_cmd() {
  local what=${1:-status}
  shift || true
  case "$what" in
    status) if [ -f "$SG_DIR/compose.yml" ]; then sg_compose ps; else info "no gateway yet (no site)"; fi ;;
    start|join) lock; gw_sync; bold "✓ gateway running ($SG_DIR)" ;;
    stop) lock; sg_compose stop; bold "gateway stopped: no site of any app on this server is reachable until: instances.sh gateway start" ;;
    restart) lock; SG_RECREATE=1; gw_sync; bold "✓ gateway restarted" ;;
    logs) sg_compose logs --tail 200 "$@" gateway ;;
    routes)
      gw_running || die "the gateway is not running"
      sg_compose exec -T gateway node -e \
        "try{const r=JSON.parse(require('fs').readFileSync('/state/routes.json','utf8')).routes;for(const[n,s]of Object.entries(r))console.log(n.padEnd(40),s)}catch{console.log('(no names yet)')}" ;;
    update) lock; gw_update "$@" ;;
    *) die "gateway: status, start, stop, restart, logs, routes, join or update" ;;
  esac
}

# The files of this folder (instances.sh, the gateway router) to a newer release; the sites keep theirs.
gw_update() {
  local want=""
  while [ $# -gt 0 ]; do
    case "$1" in --version) want=${2:?--version needs a tag like v1.6.0}; shift ;; *) die "unknown option: $1" ;; esac
    shift
  done
  [ -z "$(git -C "$ROOT" status --porcelain --untracked-files=no)" ] || die "files in $ROOT were changed by hand: git -C $ROOT status"
  git -C "$ROOT" fetch --tags -q origin || die "cannot reach the repository"
  local target
  if [ -n "$want" ]; then target="v${want#v}"
  else target=$(git -C "$ROOT" tag -l 'v*' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -n 1); fi
  git -C "$ROOT" rev-parse -q --verify "refs/tags/$target" >/dev/null || die "no such release: $target"
  git -C "$ROOT" -c advice.detachedHead=false checkout -q "$target"
  # The new release's instances.sh and router (a newer router restarts the gateway once).
  exec bash "$ROOT/selfhost/scripts/instances.sh" gateway start
}

# ---------------------------------------------------------------- sites
instance_keys() { # instance_keys ENV_FILE NAME PROJECT
  local f=$1 n=$2 p=$3 cpus
  cpus=$(nproc 2>/dev/null || echo 2)
  [ "$cpus" -ge 2 ] 2>/dev/null && cpus=2
  {
    echo
    echo "# --- One of several sites on this server (selfhost/scripts/instances.sh) ---"
  } >> "$f"
  env_set "$f" EA_HUB_INSTANCE "$n"
  env_set "$f" COMPOSE_PROJECT_NAME "$p"
  local files
  files=$(env_get "$f" COMPOSE_FILE)
  case ":$files:" in
    *:deploy/compose/instance.yml:*) ;;
    "::") env_set "$f" COMPOSE_FILE "$INSTANCE_FILES" ;;
    *) env_set "$f" COMPOSE_FILE "$files:deploy/compose/instance.yml" ;;
  esac
  env_set "$f" EDGE_NETWORK "$(edge_network "$n")"
  env_set "$f" EDGE_ALIAS "$(edge_alias "$n")"
  [ -n "$(env_get "$f" LIMIT_APP_CPUS)" ] || env_set "$f" LIMIT_APP_CPUS "${LIMIT_CPUS:-$cpus}"
  [ -n "$(env_get "$f" LIMIT_APP_MEMORY)" ] || env_set "$f" LIMIT_APP_MEMORY "${LIMIT_MEMORY:-2g}"
  env_set "$f" HTTP_PORT "$(sg_port HTTP_PORT 80)"
  env_set "$f" HTTPS_PORT "$(sg_port HTTPS_PORT 443)"
}

# A copy of this folder's files for one site, at this folder's version or at --version.
clone_files() { # clone_files NAME [TAG]
  local d origin
  d=$(site_dir "$1")
  git clone -q --no-hardlinks "$ROOT" "$d"
  origin=$(git -C "$ROOT" remote get-url origin 2>/dev/null || true)
  [ -n "$origin" ] && git -C "$d" remote set-url origin "$origin"
  if [ -n "${2:-}" ]; then
    git -C "$d" fetch --tags -q origin 2>/dev/null || true
    git -C "$d" rev-parse -q --verify "refs/tags/$2" >/dev/null || die "no such release: $2"
    git -C "$d" -c advice.detachedHead=false checkout -q "$2"
  else
    git -C "$d" -c advice.detachedHead=false checkout -q "$(git -C "$ROOT" rev-parse HEAD)"
  fi
  mkdir -p "$d/backups" # owned by this user (Docker would create it as root)
}

check_address_free() { # check_address_free HOST [EXCEPT_SITE]
  local n h
  for n in $(sites); do
    [ "$n" = "${2:-}" ] && continue
    h=$(host_of_url "$(env_get "$(site_dir "$n")/.env" APP_URL)")
    [ "$h" = "$1" ] && die "site $n already uses $1: each site needs its own address"
  done
  return 0
}

cmd_create() {
  local name=${1:-} address="" version="" sets=()
  shift || true
  valid_name "$name" || die "usage: instances.sh create <name> --address <domain or IP> (name: lower case letters, digits, -; not \"gateway\")"
  while [ $# -gt 0 ]; do
    case "$1" in
      --address) address=${2:?--address needs a domain or IP}; shift ;;
      --address=*) address=${1#--address=} ;;
      --cpus) LIMIT_CPUS=${2:?--cpus needs a number, e.g. 2}; shift ;;
      --memory) LIMIT_MEMORY=${2:?--memory needs a size, e.g. 2g}; shift ;;
      --version) version="v${2#v}"; shift ;;
      --set) sets+=("${2:?--set needs KEY=VALUE}"); shift ;;
      *) die "unknown option: $1 (see --help)" ;;
    esac
    shift
  done
  [ -n "$address" ] || die "--address is needed: the domain (or this server's public IP) of the new site"
  [[ "${LIMIT_CPUS:-1}" =~ ^[0-9]+(\.[0-9]+)?$ ]] || die "--cpus takes a number, e.g. 1.5"
  [[ "${LIMIT_MEMORY:-1g}" =~ ^[0-9]+[kmg]?$ ]] || die "--memory takes a size like 512m or 2g"
  local host
  host=$(host_of_address "$address")
  [[ "$host" =~ ^[a-z0-9.-]+$ ]] && [ "$host" != localhost ] || die "not a domain or public IP: $address"
  need_docker
  lock
  [ ! -e "$(site_dir "$name")" ] || die "instances/$name already exists"
  check_address_free "$host"

  bold "New site: $name ($host)"
  gw_init
  local d
  d=$(site_dir "$name")
  clone_files "$name" "$version"
  # The secrets of this site (only here); setup.sh keeps them and writes the rest.
  (
    umask 077
    {
      echo "POSTGRES_PASSWORD='$(random_secret 24)'"
      echo "APP_DB_PASSWORD='$(random_secret 24)'"
      echo "APP_ENCRYPTION_KEY='$(random_secret 32)'"
      echo "CRON_SECRET='$(random_secret 32)'"
    } > "$d/.env"
  )
  local kv re="^[A-Z][A-Z0-9_]*=[^'#]*$"
  for kv in "${sets[@]}"; do
    [[ "$kv" =~ $re ]] || die "--set takes KEY=VALUE (no ' or #): $kv"
    env_set "$d/.env" "${kv%%=*}" "${kv#*=}"
  done
  instance_keys "$d/.env" "$name" "ea-hub-$name"
  ensure_network "$name"
  gw_sync
  info "the gateway knows $name; starting it (the first time takes a few minutes)…"
  # The usual setup: address → .env → start → the setup code of the first admin (no questions).
  if ! in_site "$name" bash ./setup.sh --address "$address" </dev/null; then
    warn "site $name did not start. Logs: instances.sh logs $name"
    die "fix the cause and run: instances.sh start $name   (or remove it: instances.sh remove $name --no-backup)"
  fi
  echo
  bold "✓ site $name: $(env_get "$d/.env" APP_URL)"
  info "Point the DNS name $host to this server (if it is a domain); HTTPS follows by itself."
  info "Manage it: instances.sh list | stop $name | update $name | backup $name | logs $name"
}

site_status() { # up / starting / stopped / …
  local s
  s=$(site_compose "$1" ps app --all --format '{{.State}} {{.Health}}' 2>/dev/null | head -n 1 || true)
  case "$s" in
    "running healthy") echo up ;;
    "running starting") echo starting ;;
    "running unhealthy") echo unhealthy ;;
    running*) echo running ;;
    "") echo stopped ;;
    *) echo "${s%% *}" ;;
  esac
}

site_address() { # the address: from the admin panel when it moved the site, else .env
  local n=$1 url saved host base db
  url=$(env_get "$(site_dir "$n")/.env" APP_URL)
  db=$(env_get "$(site_dir "$n")/.env" POSTGRES_DB)
  saved=$(site_compose "$n" exec -T db psql -U postgres -d "${db:-eahub}" -tAc \
    "select value from selfhost.settings where key = 'site:host'" 2>/dev/null </dev/null | tr -d '\r' || true)
  host=$(printf '%s' "$saved" | sed -n 's/.*"host":"\([^"]*\)".*/\1/p')
  base=$(printf '%s' "$saved" | sed -n 's/.*"base":"\([^"]*\)".*/\1/p')
  if [ -n "$host" ] && [ "$base" = "$url" ]; then
    printf 'https://%s%s' "$host" "$(printf '%s' "$url" | sed -nE 's#^https?://[^/:]+(:[0-9]+).*#\1#p')"
  else
    printf '%s' "$url"
  fi
}

cmd_list() {
  local n d fmt="%-16s %-44s %-10s %s\n"
  printf "$fmt" SITE ADDRESS STATUS VERSION
  for n in $(sites); do
    d=$(site_dir "$n")
    local ver img st addr
    ver=$(git -C "$d" describe --tags --exact-match 2>/dev/null || git -C "$d" rev-parse --short HEAD 2>/dev/null || echo "?")
    img=$(env_get "$d/.env" EA_HUB_IMAGE)
    st=$(site_status "$n")
    if [ "$st" = up ]; then addr=$(site_address "$n"); else addr=$(env_get "$d/.env" APP_URL); fi
    printf "$fmt" "$n" "$addr" "$st" "$ver${img:+ (${img##*/})}"
  done
  if [ -f "$SG_DIR/compose.yml" ]; then
    printf "$fmt" "(gateway)" "ports $(sg_port HTTP_PORT 80) and $(sg_port HTTPS_PORT 443)" \
      "$(gw_running && echo up || echo stopped)" "$(git -C "$ROOT" describe --tags --exact-match 2>/dev/null || git -C "$ROOT" rev-parse --short HEAD)"
  fi
}

cmd_start() {
  need_site "$1"; need_docker; lock
  ensure_network "$1"
  gw_sync
  site_compose "$1" up -d --remove-orphans
  if wait_healthy "$1" 300; then bold "✓ $1 is running"; else warn "$1 is not healthy yet: instances.sh logs $1"; fi
}
cmd_stop() { need_site "$1"; need_docker; lock; site_compose "$1" stop; bold "$1 stopped (the other sites keep running)"; }
cmd_restart() {
  need_site "$1"; need_docker; lock
  ensure_network "$1"
  site_compose "$1" restart
  if wait_healthy "$1" 300; then bold "✓ $1 restarted"; else warn "$1 is not healthy yet: instances.sh logs $1"; fi
}
cmd_update() {
  local n=${1:-}
  need_site "$n"; shift; need_docker; lock
  ensure_network "$n"
  in_site "$n" bash ./update.sh "$@"
}
cmd_backup() {
  need_site "$1"; need_docker
  site_compose "$1" ps backup --status running -q 2>/dev/null | grep -q . ||
    die "the backup service of $1 is not running: instances.sh start $1"
  local b
  b=$(site_compose "$1" exec -T backup sh /backup/backup.sh now | sed -n 's/.*saved \([^ ]*\).*/\1/p' | tail -n 1)
  [ -n "$b" ] || die "the backup of $1 failed (instances.sh logs $1 backup)"
  bold "✓ backup of $1: instances/$1/backups/$b"
}
cmd_logs() { local n=${1:-}; need_site "$n"; shift; site_compose "$n" logs --tail 200 "$@"; }

cmd_remove() {
  local n=${1:-} yes=0 keep=1
  need_site "$n"; shift
  while [ $# -gt 0 ]; do
    case "$1" in --yes|-y) yes=1 ;; --no-backup) keep=0 ;; *) die "unknown option: $1" ;; esac
    shift
  done
  need_docker; lock
  local d
  d=$(site_dir "$n")
  if [ "$yes" != 1 ]; then
    local a
    warn "This deletes site $n: its database, uploaded files and settings ($(env_get "$d/.env" APP_URL))."
    [ "$keep" = 1 ] && info "A final backup and its .env are kept in instances/.removed/." || warn "--no-backup: nothing is kept."
    read -r -p "  Type the site name to confirm: " a || true
    [ "$a" = "$n" ] || { info "cancelled"; exit 0; }
  fi
  local keepdir=""
  if [ "$keep" = 1 ]; then
    keepdir="$DIR/.removed/$n-$(date -u +%Y%m%d-%H%M%S)"
    info "final backup…"
    site_compose "$n" up -d db backup >/dev/null 2>&1 || true
    local b="" i
    for i in $(seq 1 30); do
      site_compose "$n" ps backup --status running -q 2>/dev/null | grep -q . && break
      sleep 2
    done
    b=$(site_compose "$n" exec -T backup sh /backup/backup.sh now 2>/dev/null | sed -n 's/.*saved \([^ ]*\).*/\1/p' | tail -n 1 || true)
    [ -n "$b" ] || die "the final backup failed: nothing was removed (use --no-backup to remove without one)"
    mkdir -p "$keepdir"
    chmod 700 "$DIR/.removed" "$keepdir"
    move_path "$d/backups" "$keepdir/backups"
    (umask 077; cp "$d/.env" "$keepdir/.env")
    info "kept: instances/.removed/$(basename "$keepdir") (backup $b and the site's .env)"
  fi
  site_compose "$n" down -v --remove-orphans >/dev/null 2>&1 || site_compose "$n" down -v --remove-orphans
  local net c
  net=$(edge_network "$n")
  c=$(gw_container || true)
  [ -n "$c" ] && docker network disconnect -f "$net" "$c" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null 2>&1 || true
  remove_path "$d"
  gw_sync
  local cf
  for cf in "/etc/cron.d/ea-hub-update-$n" "/etc/cron.d/ea-hub-panel-update-$n"; do
    if [ -f "$cf" ]; then rm -f "$cf" 2>/dev/null || warn "remove its scheduled updates: sudo rm $cf"; fi
  done
  bold "✓ site $n removed (the other sites were not touched)"
}

# The single installation of this folder becomes site <name>: same Compose project name, so the
# same volumes (database, uploads, certificates) are used; nothing is copied.
cmd_migrate() {
  local n=${1:-} yes=0 address=""
  valid_name "$n" || die "usage: instances.sh migrate <name> [--yes] [--address <domain or IP>]"
  shift
  while [ $# -gt 0 ]; do
    case "$1" in
      --yes|-y) yes=1 ;;
      --address) address=${2:?--address needs a domain or IP}; shift ;;
      --address=*) address=${1#--address=} ;;
      *) die "unknown option: $1" ;;
    esac
    shift
  done
  need_docker; lock
  [ -f "$ROOT/.env" ] || die "no single installation in $ROOT (no .env)"
  [ -z "$(env_get "$ROOT/.env" EA_HUB_INSTANCE)" ] || die "$ROOT/.env already belongs to a site"
  [ -z "$(env_get "$ROOT/.env" COMPOSE_PROJECT_NAME)" ] || die "COMPOSE_PROJECT_NAME is set in $ROOT/.env: migrate it by hand (docs/en/multiple-sites.md)"
  [ ! -e "$(site_dir "$n")" ] || die "instances/$n already exists"
  [ -z "$(sites)" ] || die "sites already exist here: migrate the single installation before creating sites"
  local url
  url=$(env_get "$ROOT/.env" APP_URL)
  bold "The single installation ($url) becomes site $n"
  info "Its data, uploads, certificates and backups are kept as they are (the same Docker volumes)."
  info "The site is offline for a minute or two while it moves behind the gateway."
  if [ "$yes" != 1 ]; then
    local a
    read -r -p "  Continue? [y/N] " a || true
    case "${a:-n}" in [Yy]*) ;; *) info "cancelled"; exit 0 ;; esac
  fi

  # 1. A backup first.
  local b=""
  if (cd "$ROOT" && docker compose ps backup --status running -q 2>/dev/null | grep -q .); then
    info "backup…"
    b=$(cd "$ROOT" && docker compose exec -T backup sh /backup/backup.sh now | sed -n 's/.*saved \([^ ]*\).*/\1/p' | tail -n 1)
    [ -n "$b" ] || die "the backup failed: nothing was changed"
    info "backup: backups/$b"
  else
    warn "the backup service is not running: no backup taken"
    [ "$yes" = 1 ] || { local a; read -r -p "  Continue without a backup? [y/N] " a || true; case "${a:-n}" in [Yy]*) ;; *) exit 0 ;; esac; }
  fi

  # 2. The site's files, settings and backups move to instances/<name>.
  gw_init "$(env_get "$ROOT/.env" HTTP_PORT)" "$(env_get "$ROOT/.env" HTTPS_PORT)"
  local d
  d=$(site_dir "$n")
  clone_files "$n"
  rmdir "$d/backups"
  info "stopping the single installation…"
  (cd "$ROOT" && docker compose down --remove-orphans)
  (umask 077; cp "$ROOT/.env" "$ROOT/.env.before-instances")
  mv "$ROOT/.env" "$d/.env"
  if [ -d "$ROOT/backups" ]; then move_path "$ROOT/backups" "$d/backups"; else mkdir -p "$d/backups"; fi
  # A folder mounted for off-server copies stays where it is mounted.
  if [ -z "$(env_get "$d/.env" OFFSITE_FOLDER)" ] && [ -d "$ROOT/offsite-folder" ]; then
    env_set "$d/.env" OFFSITE_FOLDER "$ROOT/offsite-folder"
  fi
  instance_keys "$d/.env" "$n" ea-hub
  chmod 600 "$d/.env" # secrets: only its owner reads them
  # A new address (e.g. its own name when another app keeps the bare IP): setup.sh only rewrites .env.
  local moved=1
  if [ -n "$address" ]; then
    if in_site "$n" env SETUP_NO_START=1 bash ./setup.sh --address "$address" </dev/null >/dev/null; then
      url=$(env_get "$d/.env" APP_URL)
      info "site address: $url"
    else
      moved=0
    fi
  fi

  # 3. Gateway and site.
  ensure_network "$n"
  info "starting site $n behind the gateway…"
  if [ "$moved" = 1 ] && gw_sync && site_compose "$n" up -d --remove-orphans && wait_healthy "$n" "${MIGRATE_WAIT_SECONDS:-600}"; then
    rm -f "$ROOT/.env.before-instances"
    # Scheduled updates (--auto) and "Update now" (--panel) now run in the site's folder.
    local cf
    for cf in ea-hub-update ea-hub-panel-update; do
      [ -f "/etc/cron.d/$cf" ] || continue
      if sed "s#cd $ROOT && ./update.sh#cd $d \&\& ./update.sh#; s#/var/log/ea-hub-update.log#/var/log/ea-hub-update-$n.log#"            "/etc/cron.d/$cf" > "/etc/cron.d/$cf-$n" 2>/dev/null && rm -f "/etc/cron.d/$cf" 2>/dev/null; then
        info "/etc/cron.d/$cf now runs for site $n"
      else
        warn "/etc/cron.d/$cf still points at $ROOT: move it with sudo (sudo $d/update.sh --auto weekly or --panel on, then sudo rm /etc/cron.d/$cf)"
      fi
    done
    echo
    bold "✓ the installation is now site $n: $url"
    local has_admin code db
    db=$(env_get "$d/.env" POSTGRES_DB)
    has_admin=$(site_compose "$n" exec -T db psql -U postgres -d "${db:-eahub}" -tAc \
      "select exists (select 1 from public.user_roles where role = 'admin')" 2>/dev/null </dev/null | tr -d '[:space:]' || true)
    if [ "$has_admin" != t ]; then
      code=$(site_compose "$n" exec -T app node selfhost/scripts/setup-code.mjs 2>/dev/null </dev/null || true)
      info "Create the admin account: open $url/setup${code:+ (setup code: $code)}"
    fi
    info "Create more sites: instances.sh create <name> --address <domain>"
    return 0
  fi

  # 4. Not healthy: back to the single installation, as it was.
  warn "site $n did not become healthy. Last log lines:"
  site_compose "$n" logs --tail 40 migrate app 2>/dev/null || true
  warn "going back to the single installation…"
  site_compose "$n" down --remove-orphans >/dev/null 2>&1 || true
  sg_unregister ea-hub "$n"
  sg_sync >/dev/null 2>&1 || true
  docker network rm "$(edge_network "$n")" >/dev/null 2>&1 || true
  mv "$ROOT/.env.before-instances" "$ROOT/.env"
  [ -d "$d/backups" ] && move_path "$d/backups" "$ROOT/backups"
  remove_path "$d"
  gw_sync_cleanup
  (cd "$ROOT" && docker compose up -d)
  die "the migration failed; the single installation runs again${b:+ (backup from before: backups/$b)}"
}
gw_sync_cleanup() { :; } # the shared gateway stays for the other apps of this server

# ---------------------------------------------------------------- main
cmd=${1:-}
shift || true
case "$cmd" in
  create) cmd_create "$@" ;;
  list|ls) need_docker; cmd_list ;;
  start) cmd_start "${1:-}" ;;
  stop) cmd_stop "${1:-}" ;;
  restart) cmd_restart "${1:-}" ;;
  update) cmd_update "$@" ;;
  backup) cmd_backup "${1:-}" ;;
  logs) cmd_logs "$@" ;;
  remove|rm) cmd_remove "$@" ;;
  migrate) cmd_migrate "$@" ;;
  gateway) need_docker; gw_cmd "$@" ;;
  -h|--help|help|"") usage ;;
  *) die "unknown command: $cmd (see --help)" ;;
esac
