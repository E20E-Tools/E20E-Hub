#!/usr/bin/env bash
# Fails when a pull request changes the application's own files. Those come from
# E20E-Tools/ea-hub-v2 through the daily upstream sync: a change made here would clash with
# the next sync, or be lost. Self-host files are allowed, and so are the few files shared with
# ea-hub-v2 that carry the self-host hooks (lines marked "Self-host"), with a notice.
#
#   selfhost/ci/check-app-files.sh <base ref>      e.g. origin/main
#
# An admin can allow an application change on purpose with the label app-change-approved.
set -euo pipefail
base=${1:?usage: check-app-files.sh <base ref>}

# Only in this repository: the self-host layer, its deployment files and docs.
own='^(src/selfhost/|selfhost/|deploy/|docs/|\.github/|Dockerfile$|\.dockerignore$|docker-compose\.yml$|setup\.sh$|setup\.ps1$|prepare-server\.sh$|update\.sh$|mkdocs\.yml$|README\.md$|\.env\.example$|\.gitattributes$|\.gitignore$)'
# In both repositories, with a few lines marked "Self-host" here.
shared='^(package\.json|bun\.lock|vite\.config\.ts|src/server\.ts|src/components/admin/settings\.tsx|src/components/admin/sign-in\.tsx)$'

bad=()
notes=()
while IFS= read -r f; do
  [ -n "$f" ] || continue
  if [[ "$f" =~ $own ]]; then
    continue
  elif [[ "$f" =~ $shared ]]; then
    notes+=("$f")
  else
    bad+=("$f")
  fi
done < <(git diff --name-only --no-renames "$base...HEAD")

for f in "${notes[@]}"; do
  echo "::notice file=$f::Shared with ea-hub-v2: change only the lines marked Self-host here; anything else belongs in ea-hub-v2."
done
if [ ${#bad[@]} -gt 0 ]; then
  for f in "${bad[@]}"; do
    echo "::error file=$f::This is the application's own file: change it in E20E-Tools/ea-hub-v2 (it arrives here with the daily upstream sync)."
  done
  echo "${#bad[@]} application file(s) changed. Make the change in ea-hub-v2 instead."
  echo "To allow it anyway (an admin decision), add the label app-change-approved to the pull request."
  exit 1
fi
echo "OK: only self-host files changed (${#notes[@]} shared hook file(s))."
