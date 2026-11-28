#!/usr/bin/env bash
# Copies the design and content of the original EA-Hub site (Supabase-hosted) into this
# Docker Compose installation, so both look the same. Accounts and personal records are not
# copied. The original site is only read. A backup of this installation is taken first.
# نسخ التصميم والمحتوى من موقع EA-Hub الأصلي إلى هذا التثبيت (دون الحسابات والبيانات الشخصية).
#
#   selfhost/scripts/import-content.sh            asks for the source details, then imports
#   selfhost/scripts/import-content.sh --dry-run  shows what would be copied, changes nothing
#   selfhost/scripts/import-content.sh --yes      no confirmation (values from the environment)
#
# Values (asked when not set in the environment; nothing is printed or saved):
#   SOURCE_DATABASE_URL      Supabase dashboard → Connect → "Session pooler" connection string
#                            (postgresql://postgres.<ref>:<password>@aws-…pooler.supabase.com:5432/postgres)
#   SOURCE_SUPABASE_URL      https://<ref>.supabase.co                      (for the images)
#   SOURCE_SERVICE_ROLE_KEY  Project Settings → API keys → service_role     (for the images)
set -euo pipefail
cd "$(dirname "$0")/../.."
[ -f .env ] || { echo ".env not found: run this from the EA-Hub folder after the setup wizard"; exit 1; }
DRY="" YES=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=--dry-run ;;
    --yes|-y) YES=1 ;;
    *) echo "unknown option: $a"; exit 2 ;;
  esac
done

env_value() { grep -E "^$1=" .env | tail -n 1 | cut -d= -f2- | sed -e "s/^'//" -e "s/'\$//" -e 's/^"//' -e 's/"$//'; }
ask() { # ask VAR "question" secret(0/1)
  local v=${!1:-}
  if [ -z "$v" ]; then
    [ "$YES" = 1 ] && { echo "$1 is not set"; exit 1; }
    if [ "$3" = 1 ]; then read -r -s -p "  $2: " v </dev/tty; echo; else read -r -p "  $2: " v </dev/tty; fi
  fi
  export "$1=$v"
}

echo "EA-Hub — import design and content from the original site / استيراد التصميم والمحتوى"
ask SOURCE_DATABASE_URL "Source database connection string (Session pooler) / رابط قاعدة البيانات الأصلية" 1
ask SOURCE_SUPABASE_URL "Source project URL, https://<ref>.supabase.co / رابط المشروع" 0
ask SOURCE_SERVICE_ROLE_KEY "Source service_role key (for the images) / مفتاح service_role" 1
POSTGRES_PASSWORD=$(env_value POSTGRES_PASSWORD); export POSTGRES_PASSWORD
[ -n "$POSTGRES_PASSWORD" ] || { echo "POSTGRES_PASSWORD is missing in .env"; exit 1; }

if [ -z "$DRY" ] && [ "$YES" = 0 ]; then
  echo
  echo "  This replaces the site settings, products, testimonials, partners, FAQ answers and the"
  echo "  library images of THIS installation with those of the original site. Accounts are kept."
  echo "  سيستبدل هذا إعدادات الموقع والمنتجات والصور في هذا التثبيت بمحتوى الموقع الأصلي."
  read -r -p "  Continue? / متابعة؟ [y/N] " ok </dev/tty
  case "$ok" in [yY]*|نعم|ن) ;; *) echo "  cancelled"; exit 0 ;; esac
fi

if [ -z "$DRY" ]; then
  echo "[import] taking a backup of this installation first …"
  docker compose exec -T backup sh /backup/backup.sh now
fi

# The tool is mounted from this folder, so it works with images released before it existed.
docker compose run --rm --no-deps -T \
  -v "$PWD/selfhost/scripts/import-content.mjs:/app/selfhost/scripts/import-content.mjs:ro" \
  -e POSTGRES_PASSWORD -e SOURCE_DATABASE_URL -e SOURCE_SUPABASE_URL -e SOURCE_SERVICE_ROLE_KEY \
  app node selfhost/scripts/import-content.mjs $DRY

if [ -z "$DRY" ]; then
  docker compose restart app >/dev/null
  echo "[import] the app was restarted: open the site to see the imported design and content."
fi
