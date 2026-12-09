#!/usr/bin/env bash
set -euo pipefail

validator="$(dirname "$0")/validate-release-subject.sh"
version=1.6.31

bash "$validator" "$version" "Release v1.6.31"
bash "$validator" "$version" $'Release v1.6.31\n\nCo-authored-by: Example Bot <bot@example.test>'
bash "$validator" "$version" $'Release v1.6.31 (#221)\n\nRelease notes'
bash "$validator" "$version" $'Release v1.6.31\r\n\r\nRelease notes'

expect_invalid() {
  if bash "$validator" "$version" "$1" >/dev/null; then
    printf 'Unexpectedly accepted release subject: %s\n' "${1%%$'\n'*}" >&2
    exit 1
  fi
}

expect_invalid $'Release v1.6.30\n\nRelease v1.6.31'
expect_invalid $'Release v1.6.310\n\nRelease notes'
expect_invalid $'Update release workflow\n\nRelease v1.6.31'
expect_invalid $'\nRelease v1.6.31'

echo "Release tag subject validation passed (8 cases)"
