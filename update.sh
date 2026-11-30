#!/usr/bin/env bash
# EA-Hub self-host (Docker Compose): update to the newest release in one command.
#
#   ./update.sh                    newest release
#   ./update.sh --version v1.4.1   a given release
#   ./update.sh --check            only say whether an update is available
#   ./update.sh --yes              do not ask before updating
#   ./update.sh --auto weekly      update by itself every Sunday 03:17 (server time); or daily
#   ./update.sh --auto off         stop updating by itself
#   EA_HUB_DIR=/opt/ea-hub bash update.sh   a copy of this script, for an installation without it
#
# Steps: backup now → check out the release → app image of that release → restart → wait until
# the site is healthy. If it does not become healthy, the previous files and image are started
# again and the backup taken before the update is named (see "Rollback" in docs/en/deploy-docker.md).
# Your .env, uploaded files and backups are not touched.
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
# EA-Hub: automatic updates ($when). Turn off: sudo $dir/update.sh --auto off
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
$spec root cd $dir && ./update.sh --yes >> $LOG 2>&1
CRON
  chmod 644 "$CRON_FILE"
  bold "Automatic updates: $when (cron: $spec) · log: $LOG"
  info "Off again: sudo ./update.sh --auto off"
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
      -h|--help) sed -n "2,16p" "$0"; exit 0 ;;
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

  # Older guides had internal-name sites uncomment "tls internal" in the Caddyfile. The new
  # Caddyfile reads TLS_ISSUER instead: carry the choice over and restore the file.
  if ! git diff --quiet -- deploy/compose/Caddyfile 2>/dev/null &&
     grep -qE '^[[:space:]]*tls internal' deploy/compose/Caddyfile; then
    env_set TLS_ISSUER internal
    git checkout -q -- deploy/compose/Caddyfile
    info "Caddyfile: \"tls internal\" is now TLS_ISSUER=internal in .env"
  fi

  bold "EA-Hub update"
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

  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    git status --short --untracked-files=no
    die "files of the installation were changed by hand (above). Keep a copy of them, then: git checkout -- . and run ./update.sh again"
  fi
  if [ "$yes" != 1 ]; then
    local a
    read -r -p "  Update $current → $target? [Y/n] " a || true
    case "${a:-y}" in [Yy]*) ;; *) info "cancelled"; exit 0 ;; esac
  fi

  # 1. Backup (database + uploaded files) while the current version runs.
  local backup=""
  if docker compose ps backup --status running -q 2>/dev/null | grep -q .; then
    info "backup…"
    backup=$(docker compose exec -T backup sh /backup/backup.sh now | sed -n 's/.*saved \([^ ]*\).*/\1/p' | tail -n 1)
    [ -n "$backup" ] || die "the backup failed: nothing was changed"
    info "backup: $backup (./backups/$backup)"
  else
    warn "the backup service is not running: no backup taken (start it with: docker compose up -d backup)"
    if [ "$yes" != 1 ]; then
      local a
      read -r -p "  Continue without a backup? [y/N] " a || true
      case "${a:-n}" in [Yy]*) ;; *) info "cancelled"; exit 0 ;; esac
    fi
  fi

  # 2. Files and image of the release.
  local prev_ref prev_image image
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
    echo
    bold "✓ EA-Hub $target is running"
    [ -n "$backup" ] && info "backup from before the update: ./backups/$backup"
    exit 0
  fi

  # 4. Not healthy: start the previous version again.
  echo
  warn "EA-Hub $target did not become healthy. Last log lines:"
  docker compose logs --tail 40 migrate app 2>/dev/null || true
  warn "going back to $current…"
  git checkout -q "$prev_ref"
  env_set EA_HUB_IMAGE "$prev_image"
  if docker compose up -d --remove-orphans && wait_healthy "${UPDATE_WAIT_SECONDS:-300}"; then
    bold "the previous version ($current) runs again"
  else
    warn "the previous version does not start either"
  fi
  if [ -n "$backup" ]; then
    warn "If the database was already updated, restore the backup taken before the update:"
    info "docker compose stop app cron"
    info "docker compose exec backup sh /backup/backup.sh restore $backup"
    info "docker compose start app cron"
  fi
  die "update to $target failed (logs: docker compose logs migrate app)"
}

main "$@"
