#!/usr/bin/env bash
set -euo pipefail

version=${1:?Expected the version from Chart.yaml}
message=$2
subject=${message%%$'\n'*}
subject=${subject%$'\r'}

case "$subject" in
  "Release v$version"|"Release v$version "*) exit 0 ;;
  *) printf "::error::Release commit subject '%s' does not name v%s\n" "$subject" "$version"; exit 1 ;;
esac
