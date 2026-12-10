#!/usr/bin/env bash
# One file to send to whoever helps you with a problem (Docker Compose):
#
#   cd /opt/ea-hub && sudo ./selfhost/scripts/diagnostics.sh      → ./ea-hub-diagnostics-<time>.txt
#
# It holds the version, the containers and their state, the last 200 lines of each service's
# log, disk and memory. Every value of .env (passwords, keys, tokens) is replaced by
# [KEY removed] wherever it appears; .env itself is not included, only the names of its keys.
# Logs can still hold e-mail addresses and visitors' IP addresses: read the file before sending.
set -euo pipefail
cd "$(dirname "$0")/../.."
[ -f .env ] || { echo "no .env here: run it from the E20E-Hub folder (e.g. /opt/ea-hub)" >&2; exit 1; }

out="ea-hub-diagnostics-$(date -u +%Y%m%d-%H%M).txt"
raw=$(mktemp)
secrets=$(mktemp)
trap 'rm -f "$raw" "$secrets"' EXIT
chmod 600 "$raw" "$secrets"

# LENGTH<TAB>KEY<TAB>value of every .env value of 6+ characters, longest first, except the few
# settings that are plainly not secret (the image, the address, the database name, …).
awk '
  BEGIN { split("EA_HUB_IMAGE APP_URL CADDY_HOST POSTGRES_DB COMPOSE_PROFILES TLS_ISSUER EA_HUB_PLATFORM EA_HUB_INSTANCE STORAGE_BACKEND", a, " "); for (i in a) plain[a[i]] = 1 }
  /^[A-Za-z_][A-Za-z0-9_]*=/ {
    k = substr($0, 1, index($0, "=") - 1); v = substr($0, index($0, "=") + 1)
    if (v ~ /^'\''.*'\''$/ || v ~ /^".*"$/) v = substr(v, 2, length(v) - 2)
    if (length(v) >= 6 && !(k in plain)) print length(v) "\t" k "\t" v
  }' .env | sort -rn | cut -f2- > "$secrets"

section() { printf '\n===== %s =====\n' "$1"; }
{
  section "E20E-Hub"
  echo "generated: $(date -u '+%F %T') UTC"
  echo "release: $(git describe --tags 2>/dev/null || echo unknown)"
  grep -E '^EA_HUB_IMAGE=' .env || true
  section "settings in .env (names only)"
  grep -oE '^[A-Za-z_][A-Za-z0-9_]*=' .env | tr -d '=' | sort | tr '\n' ' '; echo
  section "system"
  uname -srm
  [ -r /etc/os-release ] && . /etc/os-release && echo "${PRETTY_NAME:-}"
  docker version --format 'docker {{.Server.Version}}' 2>&1 || true
  docker compose version 2>&1 || true
  free -m 2>&1 || true
  df -h . backups 2>&1 || true
  section "containers"
  docker compose ps -a 2>&1 || true
  for s in $(docker compose config --services 2>/dev/null); do
    section "log: $s (last 200 lines)"
    docker compose logs --no-color --tail 200 "$s" 2>&1 || true
  done
  section "update log (last 100 lines)"
  tail -n 100 /var/log/ea-hub-update.log 2>&1 || true
} > "$raw" 2>&1

# Replace every secret value, longest first, as plain text (not a pattern). FILENAME, not
# NR == FNR: with no secret at all the first file is empty.
awk -F '\t' '
  FILENAME == ARGV[1] { key[++n] = $1; val[n] = substr($0, length($1) + 2); next }
  {
    line = $0
    for (i = 1; i <= n; i++) {
      out = ""
      while ((p = index(line, val[i])) > 0) {
        out = out substr(line, 1, p - 1) "[" key[i] " removed]"
        line = substr(line, p + length(val[i]))
      }
      line = out line
    }
    print line
  }' "$secrets" "$raw" > "$out"
chmod 600 "$out"
echo "Written: $(pwd)/$out"
echo "No passwords or keys from .env are in it. Read it before sending: logs can hold e-mail and IP addresses."
