#!/usr/bin/env bash
set -euo pipefail
source_path=${1:-"$PWD/update.sh"}
sandbox=$(mktemp -d)
trap 'rm -f -- "$sandbox/.env" "$sandbox/.git/ea-hub-update.lock" "$sandbox/actions" "$sandbox/migrated" "$sandbox/output"; rmdir -- "$sandbox/.git" "$sandbox"' EXIT
mkdir "$sandbox/.git"
printf "EA_HUB_IMAGE='ghcr.io/e20e-tools/ea-hub-selfhost:1.0.0'\n" > "$sandbox/.env"
export EA_HUB_DIR=$sandbox

function flock() { [ "$SCENARIO" != locked ]; }
function git() {
  case "$1" in
    describe) echo v1.0.0 ;;
    tag) echo v2.0.0 ;;
    rev-parse) echo original-ref ;;
    status|diff|fetch) ;;
    -c|checkout) echo checkout >> "$EA_HUB_DIR/actions" ;;
    *) return 1 ;;
  esac
}
function docker() {
  case "$2 ${3:-}" in
    'version ') ;;
    'ps backup') if [ "$SCENARIO" != stopped ]; then echo container; fi ;;
    'exec -T')
      if [ "$4" = backup ]; then
        [ "$SCENARIO" != backup-error ] || return 1
        echo '[backup] saved 2026-12-09_1000 (30M)'
      else
        cat >/dev/null
        if [ -f "$EA_HUB_DIR/migrated" ]; then echo newer; else echo older; fi
      fi ;;
    'pull -q'|'logs --tail'|'stop app') ;;
    'up -d')
      echo up >> "$EA_HUB_DIR/actions"
      if [ "$SCENARIO" = migrate-fail ]; then
        touch "$EA_HUB_DIR/migrated"
        return 1
      elif [ "$SCENARIO" = bad-image ] && [ "$(grep -c '^up$' "$EA_HUB_DIR/actions")" = 1 ]; then
        return 1
      fi ;;
    'ps app') echo healthy ;;
    *) return 1 ;;
  esac
}
export -f docker git flock

bash -n "$source_path"
for scenario in stopped backup-error locked; do
  export SCENARIO=$scenario
  if bash "$source_path" --yes > "$sandbox/output" 2>&1; then exit 1; fi
  test ! -e "$sandbox/actions"
  case "$scenario" in
    stopped) grep -q 'start the backup service' "$sandbox/output" ;;
    backup-error) grep -q 'backup command failed' "$sandbox/output" ;;
    locked) grep -q 'another update is running' "$sandbox/output" ;;
  esac
  echo "PASS $scenario"
done

export SCENARIO=healthy
bash "$source_path" --check | grep -q 'update available'
test ! -e "$sandbox/actions"
bash "$source_path" --yes > "$sandbox/output"
grep -q 'v2.0.0 is running' "$sandbox/output"
echo 'PASS check and successful update'

printf "EA_HUB_IMAGE='ghcr.io/e20e-tools/ea-hub-selfhost:1.0.0'\n" > "$sandbox/.env"
: > "$sandbox/actions"
export SCENARIO=bad-image
if bash "$source_path" --yes > "$sandbox/output" 2>&1; then exit 1; fi
grep -q 'previous version .* runs again' "$sandbox/output"
test "$(grep -c '^up$' "$sandbox/actions")" = 2
echo 'PASS rollback with an unchanged migration history'

printf "EA_HUB_IMAGE='ghcr.io/e20e-tools/ea-hub-selfhost:1.0.0'\n" > "$sandbox/.env"
: > "$sandbox/actions"
export SCENARIO=migrate-fail
if bash "$source_path" --yes > "$sandbox/output" 2>&1; then exit 1; fi
grep -q 'database recovery is required' "$sandbox/output"
test "$(grep -c '^up$' "$sandbox/actions")" = 1
grep -q 'selfhost:1.0.0' "$sandbox/.env"
echo 'PASS failed release with a committed migration'
