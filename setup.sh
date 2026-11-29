#!/usr/bin/env bash
# EA-Hub self-host setup — asks a few questions, writes .env (Docker Compose) or
# ea-hub-values.yaml (Helm), and can start everything for you.
# معالج إعداد EA-Hub: يسألك بضعة أسئلة، ويكتب ملف الإعداد، ويشغّل الموقع.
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
  if [[ "$__ans" == *"'"* ]]; then warn "لا تستخدم علامة ' في القيم. Please avoid the ' character."; ask "$@"; return; fi
  printf -v "$__var" '%s' "$__ans"
}
ask_secret() { # ask_secret VAR "question" (empty allowed)
  local __var=$1 __q=$2 __ans
  if [ -n "$NONINTERACTIVE" ]; then printf -v "$__var" '%s' ""; return; fi
  read -r -s -p "  $__q: " __ans || true; echo
  if [[ "$__ans" == *"'"* ]]; then warn "لا تستخدم علامة ' في القيم. Please avoid the ' character."; ask_secret "$@"; return; fi
  printf -v "$__var" '%s' "$__ans"
}
yes_no() { # yes_no "question" default(y/n)
  local __ans __def=${2:-y}
  if [ -n "$NONINTERACTIVE" ]; then [ "$__def" = y ]; return; fi
  read -r -p "  $1 [$( [ "$__def" = y ] && echo 'Y/n' || echo 'y/N')]: " __ans || true
  __ans=${__ans:-$__def}
  [[ "$__ans" =~ ^[YyنN]$ ]] && [[ ! "$__ans" =~ ^[Nn]$ ]]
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
if [ -n "$ADDRESS" ]; then
  # Change the address only: every other answer is kept from .env, nothing is asked.
  ADDRESS=$(printf '%s' "$ADDRESS" | sed -E 's#^https?://##; s#/.*$##')
  [[ "$ADDRESS" =~ ^[A-Za-z0-9.:-]+$ ]] || fail "not a domain or IP: $ADDRESS"
  [ -n "$(old ADMIN_EMAIL)" ] || fail "no installation here yet: run ./setup.sh first (ما زال التثبيت غير موجود)"
  NONINTERACTIVE=1
fi

echo
bold "EA-Hub — معالج الإعداد / setup"
info "اضغط Enter لقبول القيمة بين القوسين. Press Enter to accept the value in [brackets]."
echo

if [ "$MODE" = compose ]; then
  command -v docker >/dev/null 2>&1 || fail "Docker غير مثبت. ثبّته أولاً: https://docs.docker.com/get-docker/  (Docker is not installed)"
  docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 غير متوفر. حدّث Docker. (docker compose v2 is required)"
fi

# ---------- 1. address ----------
bold "1) عنوان الموقع / Site address"
info "اكتب اسم النطاق (مثل hub.example.com)، أو عنوان IP، أو اتركه فارغاً للتجربة على هذا الجهاز."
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
       info "عنوان هذا الخادم الداخلي $server_ip: اكتب عنوان IP العام للخادم أو اسم النطاق."
       info "This server's address $server_ip is private: type its public IP or a domain name." ;;
    *) default_host=$server_ip
       info "عنوان هذا الخادم $server_ip (اضغط Enter لاستخدامه، أو اكتب localhost للتجربة على هذا الجهاز فقط)."
       info "This server's address is $server_ip (Enter to use it, or type localhost to try it on this computer only)." ;;
  esac
fi
[ -n "$ADDRESS" ] && default_host=${ADDRESS%%:*}
ask HOST "العنوان / address" "$default_host"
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
    info "شبكة داخلية: شهادة من Caddy نفسه، وسيحذّر المتصفح حتى تثبّت شهادته الجذرية."
    info "Private network: Caddy's own certificate (browsers warn until its root is installed)."
  else
    info "عنوان مؤقت بشهادة HTTPS حقيقية حتى تضبط نطاقك من لوحة الإدارة (الإعدادات ← صحة التطبيق)."
    info "A temporary HTTPS address until you set your domain in the admin panel (Settings → Application health)."
  fi
else
  APP_URL="https://$HOST$port"
  info "يجب أن يشير النطاق إلى هذا الخادم وأن يكون المنفذان 80 و443 مفتوحين. DNS must point here; ports 80 + 443 open."
fi
info "→ $APP_URL"
echo

# ---------- 2. admin ----------
bold "2) حساب المدير / Admin account"
while :; do
  ask ADMIN_EMAIL "البريد الإلكتروني للمدير (اسم الدخول) / admin e-mail (sign-in name)" "$(old ADMIN_EMAIL)"
  [[ "$ADMIN_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] && break
  [ -n "$NONINTERACTIVE" ] && fail "ADMIN_EMAIL in .env is not valid: run ./setup.sh"
  warn "بريد غير صالح. Invalid e-mail."
done
PREV_ADMIN_PASSWORD=$(old ADMIN_PASSWORD)
ADMIN_PASSWORD=$PREV_ADMIN_PASSWORD
GENERATED_ADMIN=""
if [ -n "$NONINTERACTIVE" ] || { [ -n "$ADMIN_PASSWORD" ] && ! yes_no "تغيير كلمة مرور المدير المحفوظة؟ / Change the saved admin password?" n; }; then :; else
  while :; do
    ask_secret ADMIN_PASSWORD "كلمة المرور (10 أحرف على الأقل، Enter = توليد تلقائي) / password (10+ chars, Enter = generate)"
    if [ -z "$ADMIN_PASSWORD" ]; then ADMIN_PASSWORD=$(random_secret 9); GENERATED_ADMIN=1; break; fi
    [ ${#ADMIN_PASSWORD} -ge 10 ] || { warn "قصيرة جداً. Too short."; continue; }
    ask_secret CONFIRM "أعد كتابتها / repeat it"
    [ "$ADMIN_PASSWORD" = "$CONFIRM" ] && break
    warn "غير متطابقتين. They do not match."
  done
fi
echo

# Contact-form messages go to the admin e-mail; a new site starts with the E20E design and content.
# Both can be changed later in .env (CONTACT_EMAIL, SEED_CONTENT=false for an empty site).
CONTACT_EMAIL=$(old CONTACT_EMAIL "$ADMIN_EMAIL")
SEED_CONTENT=$(old SEED_CONTENT true)

# ---------- 3. database ----------
bold "3) قاعدة البيانات / Database"
POSTGRES_PASSWORD=$(old POSTGRES_PASSWORD)
if [ -n "$POSTGRES_PASSWORD" ]; then
  info "كلمة مرور Postgres الحالية محفوظة وستبقى كما هي. Keeping the existing Postgres password."
else
  ask_secret POSTGRES_PASSWORD "كلمة مرور Postgres (Enter = توليد تلقائي، موصى به) / Postgres password (Enter = generate)"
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
# Generated by setup.sh — contains secrets, keep it private. يحتوي أسراراً: احفظه بأمان.
# helm upgrade --install ea-hub ./deploy/helm/ea-hub -n ea-hub --create-namespace -f $OUT
appUrl: $(q "$APP_URL")
ingress:
  enabled: true
  host: $(q "$HOST")
  tls: $( [[ "$APP_URL" == https://* ]] && echo true || echo false)
admin:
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
  bold "✓ كُتب $OUT / wrote $OUT"
  info "التثبيت / install:"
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
# أُنشئ بواسطة setup.sh. يحتوي أسراراً: لا تشاركه ولا ترفعه.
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
chmod 600 .env
bold "✓ كُتب ملف .env / wrote .env"
if [ -n "$GENERATED_ADMIN" ]; then
  warn "كلمة مرور المدير المولّدة (احفظها الآن، لن تُعرض مرة أخرى): / generated admin password (save it now):"
  printf '    %s\n' "$ADMIN_PASSWORD"
fi
echo

if [ "${SETUP_NO_START:-0}" != 1 ]; then # starts right away (SETUP_NO_START=1 only writes .env)
  info "تنزيل الصور أو بناؤها (قد يستغرق دقائق في أول مرة)… Getting images (first time takes a few minutes)…"
  if docker image inspect "$IMAGE" >/dev/null 2>&1 && ! docker pull "$IMAGE" >/dev/null 2>&1; then
    info "استخدام الصورة الموجودة محلياً (تثبيت دون إنترنت). Using the local image (offline install)."
  elif ! docker pull "$IMAGE"; then
    info "لا يمكن تنزيل صورة التطبيق، سيتم بناؤها محلياً. Building the app image locally…"
    docker compose build
  fi
  docker compose up -d
  info "انتظار جاهزية الموقع… waiting for the site…"
  for _ in $(seq 1 90); do
    if docker compose ps app --format '{{.Health}}' 2>/dev/null | grep -q healthy; then break; fi
    sleep 4
  done
  echo
  bold "✓ EA-Hub يعمل / is running: $APP_URL"
  info "لوحة الإدارة / admin: $APP_URL/admin  ($ADMIN_EMAIL)"
  info "السجلات / logs: docker compose logs -f app"
else
  info "للتشغيل لاحقاً / to start later:  docker compose up -d"
fi
