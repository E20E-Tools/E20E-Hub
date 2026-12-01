#!/usr/bin/env bash
# Runs a command again when it fails, for downloads in CI that fail now and then for reasons
# outside this repository (GitHub release downloads, chart repositories, install scripts).
#
#   selfhost/ci/retry.sh <command> [args...]       5 attempts, waiting 10, 20, 30, 40 s
#   selfhost/ci/retry.sh bash -c 'curl … | sh'     for a pipeline
set -uo pipefail
attempts=${RETRY_ATTEMPTS:-5}
for i in $(seq 1 "$attempts"); do
  "$@" && exit 0
  [ "$i" -lt "$attempts" ] || break
  echo "::warning::attempt $i of $attempts failed: $*" >&2
  sleep $((i * 10))
done
echo "::error::failed after $attempts attempts: $*" >&2
exit 1
