#!/bin/sh
# Starts Caddy (E20E-Hub). First removes the stored certificate of each name an administrator asked
# to replace ("New SSL certificate" in the admin panel): the app writes the name to
# /control/renew and restarts Caddy through its admin API; Caddy then requests a new certificate.
# The app never reads Caddy's data (private keys stay here).
set -eu
control=/control
mkdir -p "$control"
chmod 1777 "$control" # the app (another user) writes its request here
if [ -f "$control/renew" ]; then
  while IFS= read -r host; do
    case "$host" in "" | *[!A-Za-z0-9.-]*) continue ;; esac
    for issuer in /data/caddy/certificates/*/; do
      [ -d "$issuer$host" ] && rm -rf "$issuer$host" && echo "[caddy] removed the certificate of $host: a new one is requested"
    done
  done <"$control/renew"
  rm -f "$control/renew"
fi
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
