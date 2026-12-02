#!/usr/bin/env bash
# Prints the newest published releases that are not on this commit, newest first, without the
# "v" (1.6.7). Usage: published-releases.sh [how-many, default 1]
#
# A tag exists as soon as a release pull request is merged, but its images, chart and bundles
# appear only when publish.yml finishes (about half an hour later). That workflow creates the
# GitHub Release last, so a tag counts only once its GitHub Release exists. Until then the
# upgrade and bundle tests use the release before it, the one users actually have.
set -euo pipefail
want=${1:-1}
repo=${GITHUB_REPOSITORY:-E20E-Tools/ea-hub-selfhost}
auth=()
[ -n "${GH_TOKEN:-}" ] && auth=(-H "authorization: Bearer $GH_TOKEN")
found=0
for tag in $(git tag -l 'v*' --sort=-v:refname --no-contains HEAD); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "${auth[@]}" \
    "https://api.github.com/repos/$repo/releases/tags/$tag")
  if [ "$code" != 200 ]; then
    echo "[published-releases] $tag is not published yet (HTTP $code): skipped" >&2
    continue
  fi
  echo "${tag#v}"
  found=$((found + 1))
  [ "$found" -lt "$want" ] || exit 0
done
echo "[published-releases] fewer than $want published releases found" >&2
exit 1
