#!/usr/bin/env bash
# E20E-Hub self-host setup — asks a few questions, writes .env (Docker Compose) or
# ea-hub-values.yaml (Helm), and can start everything for you.
# E20E-Hub setup wizard: asks a few questions, writes the settings file and starts the site.
#
#   ./setup.sh                         interactive
#   ./setup.sh --helm                  write Helm values instead of .env
#   ./setup.sh --address hub.example.com
#                                      change only the site address of an existing installation
#                                      (no questions; HTTPS for a domain), then restart
set -euo pipefail
cd "$(dirname "$0")"

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
info() { printf '  %s\n' "$*"; }
warn() { printf '\033[33m! %s\033[0m\n' "$*"; }
fail() { printf '\033[31mx %s\033[0m\n' "$*"; exit 1; }

random_secret() {
  if command -v openssl >/dev/null 2>&1; then openssl rand -hex "${1:-32}"
  else head -c "${1:-32}" /dev/urandom | od -An -tx1 | tr -d ' \n'; fi
}

# Existing answers become defaults, and existing secrets are kept: the database was
# created with them, and a new APP_ENCRYPTION_KEY would sign everyone out.
# Read once (.env is rewritten at the end). Plain functions: works on macOS's bash 3.2 too.
ENV_SNAPSHOT=$(cat .env 2>/dev/null || true)
old() { # old KEY [default]
  local v
  v=$(printf '%s\n' "$ENV_SNAPSHOT" | grep -E "^$1=" | tail -n 1 | cut -d= -f2-)
  v="${v#\'}"; v="${v%\'}"; v="${v#\"}"; v="${v%\"}"
  printf '%s' "${v:-${2:-}}"
}

NONINTERACTIVE=""
ask() { # ask VAR "question" default
  local __var=$1 __q=$2 __def=${3:-} __ans
  if [ -n "$NONINTERACTIVE" ]; then printf -v "$__var" '%s' "$__def"; return; fi
  if [ -n "$__def" ]; then read -r -p "  $__q [$__def]: " __ans || true; else read -r -p "  $__q: " __ans || true; fi
  __ans=${__ans:-$__def}
  if [[ "$__ans" == *"'"* ]]; then warn "Please avoid the ' character."; ask "$@"; return; fi
  printf -v "$__var" '%s' "$__ans"
}
ask_secret() { # ask_secret VAR "question" (empty allowed)
  local __var=$1 __q=$2 __ans
  if [ -n "$NONINTERACTIVE" ]; then printf -v "$__var" '%s' ""; return; fi
  read -r -s -p "  $__q: " __ans || true; echo
  if [[ "$__ans" == *"'"* ]]; then warn "Please avoid the ' character."; ask_secret "$@"; return; fi
  printf -v "$__var" '%s' "$__ans"
}
yes_no() { # yes_no "question" default(y/n)
  local __ans __def=${2:-y}
  if [ -n "$NONINTERACTIVE" ]; then [ "$__def" = y ]; return; fi
  read -r -p "  $1 [$( [ "$__def" = y ] && echo 'Y/n' || echo 'y/N')]: " __ans || true
  __ans=${__ans:-$__def}
  [[ "$__ans" =~ ^[Yy]$ ]]
}

MODE=compose
ADDRESS=""
while [ $# -gt 0 ]; do
  case "$1" in
    --helm) MODE=helm ;;
    --address) ADDRESS=${2:?--address needs a domain or IP, e.g. --address hub.example.com}; shift ;;
    --address=*) ADDRESS=${1#--address=} ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) fail "unknown option: $1 (see ./setup.sh --help)" ;;
  esac
  shift
done
# install.sh: no questions (EA_HUB_YES=1) and the address it was given (EA_HUB_ADDRESS).
NEW_ADDRESS=$(printf '%s' "${EA_HUB_ADDRESS:-}" | sed -E 's#^https?://##; s#/.*$##')
[ "${EA_HUB_YES:-0}" = 1 ] && NONINTERACTIVE=1
if [ -n "$ADDRESS" ]; then
  # Change the address only: every other answer is kept from .env, nothing is asked.
  ADDRESS=$(printf '%s' "$ADDRESS" | sed -E 's#^https?://##; s#/.*$##')
  [[ "$ADDRESS" =~ ^[A-Za-z0-9.:-]+$ ]] || fail "not a domain or IP: $ADDRESS"
  [ -n "$(old APP_ENCRYPTION_KEY)" ] || fail "no installation here yet: run ./setup.sh first"
  NONINTERACTIVE=1
fi

echo
bold "E20E-Hub setup"
info "Press Enter to accept the value in [brackets]."
echo

if [ "$MODE" = compose ]; then
  if [ ! -f .env ] && ls instances/*/.env >/dev/null 2>&1; then
    fail "This server runs several sites (instances/): manage them with selfhost/scripts/instances.sh (docs/en/multiple-sites.md)"
  fi
  command -v docker >/dev/null 2>&1 || fail "Docker is not installed. Install it first: https://docs.docker.com/get-docker/"
  docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 is required: update Docker."
fi

# ---------- 1. address ----------
bold "1) Site address"
info "Type a domain name (like hub.example.com) or an IP address, or leave it empty to try E20E-Hub on this computer."
info "Domain (hub.example.com), an IP address, or empty to try it on this computer."
default_host=$(old APP_URL "http://localhost" | sed -E 's#^https?://##; s#:[0-9]+$##')
[ "$default_host" = "localhost" ] && default_host=""
# On a server, suggest its own address: an empty answer means "localhost", and then links the
# app sends by e-mail or SSO point at the visitor's own computer.
if [ -z "$default_host" ] && command -v ip >/dev/null 2>&1; then
  server_ip=$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i = 1; i < NF; i++) if ($i == "src") { print $(i + 1); exit }}')
  case "$server_ip" in
    "" | 127.*) ;;
    10.* | 192.168.* | 172.1[6-9].* | 172.2[0-9].* | 172.3[01].* | 100.6[4-9].* | 100.[7-9][0-9].* | 100.1[01][0-9].* | 100.12[0-7].* | 169.254.*)
       # A private address (most cloud servers sit behind NAT): its HTTPS name could not be
       # reached from the internet, so nothing is suggested.
       info "This server's address $server_ip is a private one: type the server's public IP address or a domain name."
       info "This server's address $server_ip is private: type its public IP or a domain name." ;;
    *) default_host=$server_ip
       info "This server's address is $server_ip (press Enter to use it, or type localhost to try E20E-Hub on this computer only)."
       info "This server's address is $server_ip (Enter to use it, or type localhost to try it on this computer only)." ;;
  esac
fi
[ -n "$ADDRESS" ] && default_host=${ADDRESS%%:*}
[ -z "$ADDRESS" ] && [ -n "$NEW_ADDRESS" ] && default_host=${NEW_ADDRESS%%:*}
if [ -n "$NONINTERACTIVE" ] && [ -z "$default_host" ]; then
  warn "No address given (--address) and no public IP found: E20E-Hub answers on this computer only (http://localhost)."
fi
ask HOST "Address" "$default_host"
HOST=$(printf '%s' "$HOST" | sed -E 's#^https?://##; s#/.*$##')
HTTP_PORT=$(old HTTP_PORT 80)
HTTPS_PORT=$(old HTTPS_PORT 443)
port=$( [ "$HTTPS_PORT" = 443 ] || echo ":$HTTPS_PORT")
SITE_ADDRESS=":80" # older Caddyfiles only; Caddy now serves the address the app approves
TLS_ISSUER=$(old TLS_ISSUER acme)
if [ -z "$HOST" ] || [ "$HOST" = localhost ]; then
  # A trial on this computer only: no certificate authority can reach it.
  HOST=localhost
  APP_URL="http://localhost$( [ "$HTTP_PORT" = 80 ] || echo ":$HTTP_PORT")"
elif [[ "$HOST" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  # An IP: HTTPS right away on its temporary name (sslip.io points it back to this IP).
  APP_URL="https://${HOST//./-}.sslip.io$port"
  if [[ "$HOST" =~ ^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.) ]]; then
    TLS_ISSUER=internal # Let's Encrypt cannot reach a private network
    info "Private network: Caddy's own certificate (browsers warn until its root is installed)."
  else
    info "A temporary HTTPS address until you set your domain in the admin panel (Settings → Application health)."
  fi
else
  APP_URL="https://$HOST$port"
  info "The domain must point to this server, and ports 80 and 443 must be open."
fi
info "→ $APP_URL"
echo

# ---------- the admin account ----------
# Not asked: the first admin is created in the browser at <site>/setup with the one-time setup
# code shown at the end. An installation that already has ADMIN_EMAIL / ADMIN_PASSWORD in .env
# keeps them (they create the admin during the deployment, for automated installs).
ADMIN_EMAIL=$(old ADMIN_EMAIL)
ADMIN_PASSWORD=$(old ADMIN_PASSWORD)
PREV_ADMIN_PASSWORD=$ADMIN_PASSWORD

# Contact-form messages go to the admin e-mail (the one chosen at /setup when empty here); a new
# site starts with the E20E design and content. CONTACT_EMAIL, SEED_CONTENT=false in .env.
CONTACT_EMAIL=$(old CONTACT_EMAIL "$ADMIN_EMAIL")
SEED_CONTENT=$(old SEED_CONTENT true)

# ---------- 3. database ----------
bold "2) Database"
POSTGRES_PASSWORD=$(old POSTGRES_PASSWORD)
if [ -n "$POSTGRES_PASSWORD" ]; then
  info "Keeping the existing PostgreSQL password."
else
  ask_secret POSTGRES_PASSWORD "PostgreSQL password (Enter = generate one, recommended)"
  [ -n "$POSTGRES_PASSWORD" ] || POSTGRES_PASSWORD=$(random_secret 24)
fi
APP_DB_PASSWORD=$(old APP_DB_PASSWORD "$(random_secret 24)")
APP_ENCRYPTION_KEY=$(old APP_ENCRYPTION_KEY "$(random_secret 32)")
CRON_SECRET=$(old CRON_SECRET "$(random_secret 32)")
echo

# E-mail (SMTP) and optional keys (OpenAI, Turnstile) are not asked: the site runs without them,
# and what .env already has is kept. Set them in the admin panel (Settings → Application health →
# Mail and keys), or in .env (which takes precedence), then: docker compose up -d
SMTP_HOST=$(old SMTP_HOST); SMTP_PORT=$(old SMTP_PORT 587); SMTP_USER=$(old SMTP_USER)
SMTP_PASSWORD=$(old SMTP_PASSWORD); SMTP_FROM=$(old SMTP_FROM); SMTP_SECURE=$(old SMTP_SECURE)
OPENAI_API_KEY=$(old OPENAI_API_KEY); TURNSTILE_SITE_KEY=$(old TURNSTILE_SITE_KEY); TURNSTILE_SECRET_KEY=$(old TURNSTILE_SECRET_KEY)

q() { printf "'%s'" "$1"; }

if [ "$MODE" = helm ]; then
  OUT=ea-hub-values.yaml
  umask 077
  cat > "$OUT" <<YAML
# Generated by setup.sh — contains secrets, keep it private.
# helm upgrade --install ea-hub ./deploy/helm/ea-hub -n ea-hub --create-namespace -f $OUT
appUrl: $(q "$APP_URL")
ingress:
  enabled: true
  host: $(q "$HOST")
  tls: $( [[ "$APP_URL" == https://* ]] && echo true || echo false)
admin:
  # Empty: the first admin is created at <appUrl>/setup (the setup code is in the release notes).
  email: $(q "$ADMIN_EMAIL")
  password: $(q "$ADMIN_PASSWORD")
content:
  seed: $SEED_CONTENT
  contactEmail: $(q "$CONTACT_EMAIL")
secrets:
  postgresPassword: $(q "$POSTGRES_PASSWORD")
  appDbPassword: $(q "$APP_DB_PASSWORD")
  appEncryptionKey: $(q "$APP_ENCRYPTION_KEY")
  cronSecret: $(q "$CRON_SECRET")
smtp:
  host: $(q "$SMTP_HOST")
  port: ${SMTP_PORT:-587}
  secure: $( [ "$SMTP_SECURE" = true ] && echo true || echo false)
  user: $(q "$SMTP_USER")
  password: $(q "$SMTP_PASSWORD")
  from: $(q "$SMTP_FROM")
features:
  openaiApiKey: $(q "$OPENAI_API_KEY")
  turnstileSiteKey: $(q "$TURNSTILE_SITE_KEY")
  turnstileSecretKey: $(q "$TURNSTILE_SECRET_KEY")
YAML
  bold "✓ wrote $OUT"
  info "Install:"
  info "  helm upgrade --install ea-hub ./deploy/helm/ea-hub -n ea-hub --create-namespace -f $OUT"
  exit 0
fi

umask 077
# The app image matches the files of this folder: at a release tag (prepare-server.sh and the
# docs check one out) or in an offline bundle (.env.example names its version), that version;
# otherwise :latest. Images of this project with another version are moved to it (update.sh
# re-runs this); any other image (your own registry) is kept.
IMAGE_REPO=ghcr.io/e20e-tools/ea-hub-selfhost
PIN=$(git describe --tags --exact-match 2>/dev/null | sed -n 's/^v\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)$/\1/p' || true)
[ -n "$PIN" ] || PIN=$(sed -n "s#^EA_HUB_IMAGE=$IMAGE_REPO:\([0-9][0-9.]*\)\$#\1#p" .env.example 2>/dev/null | head -n 1 || true)
IMAGE=$(old EA_HUB_IMAGE)
if [ -z "$IMAGE" ] || [[ "$IMAGE" =~ ^ghcr\.io/e20e-tools/ea-hub-selfhost:(latest|[0-9][0-9.]*)$ ]]; then
  IMAGE="$IMAGE_REPO:${PIN:-latest}"
fi

cat > .env <<ENV
# Generated by setup.sh on $(date -u +%F). Contains secrets — never share or commit it.
# Generated by setup.sh. Contains secrets: do not share it or commit it.
APP_URL=$(q "$APP_URL")
SITE_ADDRESS=$(q "$SITE_ADDRESS")
HTTP_PORT=$HTTP_PORT
HTTPS_PORT=$HTTPS_PORT

ADMIN_EMAIL=$(q "$ADMIN_EMAIL")
ADMIN_PASSWORD=$(q "$ADMIN_PASSWORD")
ADMIN_RESET_PASSWORD=$( [ -n "$PREV_ADMIN_PASSWORD" ] && [ "$PREV_ADMIN_PASSWORD" != "$ADMIN_PASSWORD" ] && echo true || echo false)

# Built-in design and content, loaded on the first setup of a new database only.
CONTACT_EMAIL=$(q "$CONTACT_EMAIL")
SEED_CONTENT=$SEED_CONTENT

POSTGRES_PASSWORD=$(q "$POSTGRES_PASSWORD")
APP_DB_PASSWORD=$(q "$APP_DB_PASSWORD")
APP_ENCRYPTION_KEY=$(q "$APP_ENCRYPTION_KEY")
CRON_SECRET=$(q "$CRON_SECRET")

SMTP_HOST=$(q "$SMTP_HOST")
SMTP_PORT=${SMTP_PORT:-587}
SMTP_SECURE=$(q "$SMTP_SECURE")
SMTP_USER=$(q "$SMTP_USER")
SMTP_PASSWORD=$(q "$SMTP_PASSWORD")
SMTP_FROM=$(q "$SMTP_FROM")
RESEND_API_KEY=$(q "$(old RESEND_API_KEY)")

OPENAI_API_KEY=$(q "$OPENAI_API_KEY")
GROQ_API_KEY=$(q "$(old GROQ_API_KEY)")
TURNSTILE_SITE_KEY=$(q "$TURNSTILE_SITE_KEY")
TURNSTILE_SECRET_KEY=$(q "$TURNSTILE_SECRET_KEY")

EA_HUB_IMAGE=$(q "$IMAGE")
WITH_LOCAL_MODEL=$(old WITH_LOCAL_MODEL 1)
BACKUP_KEEP_DAYS=$(old BACKUP_KEEP_DAYS 14)
BACKUP_HOUR_UTC=$(old BACKUP_HOUR_UTC 1)
ALERTS=$(old ALERTS)
UPDATE_CHECK=$(old UPDATE_CHECK)
BACKUP_VERIFY_DAY=$(old BACKUP_VERIFY_DAY)
TLS_ISSUER=$(q "$TLS_ISSUER")
ENV
# Settings this wizard does not ask about stay as they were (single sign-on, S3, the site
# settings of selfhost/scripts/instances.sh, …): the last value of each key not written above.
KEPT=$(printf '%s
' "$ENV_SNAPSHOT" | awk '
  NR == FNR { if (match($0, /^[A-Za-z_][A-Za-z0-9_]*=/)) have[substr($0, 1, RLENGTH - 1)] = 1; next }
  match($0, /^[A-Za-z_][A-Za-z0-9_]*=/) {
    k = substr($0, 1, RLENGTH - 1)
    if (!(k in have)) { if (!(k in line)) order[++n] = k; line[k] = $0 }
  }
  END { for (i = 1; i <= n; i++) print line[order[i]] }' .env -)
if [ -n "$KEPT" ]; then printf '
# Kept from the previous .env
%s
' "$KEPT" >> .env; fi
chmod 600 .env
bold "✓ wrote .env"
echo

if [ "${SETUP_NO_START:-0}" != 1 ]; then # starts right away (SETUP_NO_START=1 only writes .env)
  info "Getting the images (the first time takes a few minutes)…"
  # A registry or a home connection can drop a download now and then: try a few times before
  # building from source (an offline install with the image already loaded tries once).
  pull_retry() { # pull_retry <tries> <command…>
    local tries=$1 try; shift
    for try in $(seq 1 "$tries"); do
      "$@" && return 0
      [ "$try" -lt "$tries" ] || return 1
      info "The download failed; trying again in $((try * 10)) s ($try/$tries)…"
      sleep $((try * 10))
    done
  }
  if docker image inspect "$IMAGE" >/dev/null 2>&1 && ! docker pull "$IMAGE" >/dev/null 2>&1; then
    info "Using the local image (offline install)."
  elif ! pull_retry 4 docker pull "$IMAGE"; then
    info "The app image cannot be downloaded: building it locally…"
    docker compose build
  fi
  # The other images (database, web server…): only those not here yet, with the same retries.
  pull_retry 4 docker compose pull -q --policy missing || true
  # Several apps on one server: when another self-hosted app (Tech Radar, ...) or the shared
  # gateway already uses ports 80/443, this installation becomes a site behind the shared gateway
  # (deploy/gateway/selfhost-gateway.sh) instead of failing to start.
  if [ -z "$(old EDGE_NETWORK)" ] && [ -f deploy/gateway/selfhost-gateway.sh ]; then
    # shellcheck source=deploy/gateway/selfhost-gateway.sh
    . deploy/gateway/selfhost-gateway.sh
    holder=$(sg_holder "$HTTP_PORT" "$HTTPS_PORT")
    # Held by this installation itself (a re-run): not a conflict.
    if [ -n "$holder" ] && [ "$(sg_project_dir "$holder")" = "$(pwd -P)" ]; then holder=""; fi
    case "$holder" in
      "" | ea-hub) ;;
      host:*) fail "Ports $HTTP_PORT/$HTTPS_PORT are used by ${holder#host:}, outside Docker: stop it (e.g. sudo systemctl disable --now nginx), then run ./setup.sh again" ;;
      *)
        bold "Ports $HTTP_PORT/$HTTPS_PORT are used by $holder: E20E-Hub joins the shared gateway of this server."
        if [ "$holder" != "$SG_PROJECT" ]; then sg_move_other "$holder" || exit 1; fi
        joined=$(sg_join_address "$APP_URL" hub)
        [ "$joined" = "$APP_URL" ] || info "Site address: $joined (the apps of this server share its IP address)"
        exec bash selfhost/scripts/instances.sh migrate main --yes --address "$joined"
        ;;
    esac
  fi
  docker compose up -d
  info "Waiting for the site…"
  for _ in $(seq 1 90); do
    if docker compose ps app --format '{{.Health}}' 2>/dev/null | grep -q healthy; then break; fi
    sleep 4
  done
  echo
  bold "✓ E20E-Hub is running: $APP_URL"
  has_admin=$(docker compose exec -T db psql -U postgres -d "$(old POSTGRES_DB eahub)" -tAc \
    "select exists (select 1 from public.user_roles where role = 'admin')" 2>/dev/null | tr -d '[:space:]' || true)
  if [ -n "$ADMIN_EMAIL" ] || [ "$has_admin" = t ]; then
    info "Admin panel: $APP_URL/admin${ADMIN_EMAIL:+  ($ADMIN_EMAIL)}"
  else
    code=$(docker compose exec -T app node selfhost/scripts/setup-code.mjs 2>/dev/null || true)
    echo
    bold "Create the admin account: open $APP_URL/setup"
    info "Setup code: ${code:-docker compose exec app node selfhost/scripts/setup-code.mjs}"
    info "(it works once, until the admin account exists)"
  fi
  info "Logs: docker compose logs -f app"
  # A new installation gets "Update now" in the admin panel (and "Change database passwords"):
  # a root cron entry that runs ./update.sh --panel-run. Only the first time, so a server where it
  # was turned off stays off. EA_HUB_PANEL_UPDATE=off skips it.
  if [ -z "$ENV_SNAPSHOT" ] && [ "${EA_HUB_PANEL_UPDATE:-on}" != off ] && [ -f ./update.sh ]; then
    if [ "$(id -u)" = 0 ] && [ -d /etc/cron.d ]; then
      bash ./update.sh --panel on >/dev/null 2>&1 &&
        info "\"Update now\" in the admin panel: on (with each new release). Off: sudo ./update.sh --panel off" ||
        info "\"Update now\" in the admin panel could not be turned on: sudo ./update.sh --panel on"
    else
      info "To update from the admin panel (\"Update now\"): sudo ./update.sh --panel on"
    fi
  fi
  if [ -z "$(old BACKUP_PUBLIC_KEY)" ]; then
    info "Backups in ./backups are not encrypted: they hold the whole database. To encrypt them: admin panel → Mail and keys → Backup encryption (docs/en/backup.md)."
  fi
else
  info "To start it later:  docker compose up -d"
  [ -n "$ADMIN_EMAIL" ] || info "Then create the admin account at $APP_URL/setup (setup code: docker compose exec app node selfhost/scripts/setup-code.mjs)"
fi
