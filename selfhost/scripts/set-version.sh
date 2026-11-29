#!/usr/bin/env bash
# Sets the release version in the files a clone installs from, BEFORE the release is tagged:
#   deploy/helm/ea-hub/Chart.yaml        version, appVersion, artifacthub image
#   deploy/kubernetes/ea-hub.yaml        regenerated (pins the same image)
# A tag must point at a commit where these already name it: a clone checked out at the tag
# then installs the image of that release (the publish workflow refuses a tag that does not).
#
#   selfhost/scripts/set-version.sh 1.4.1      then commit, merge, and tag v1.4.1 on that commit
set -euo pipefail
v=${1:?usage: set-version.sh X.Y.Z}
v=${v#v}
[[ "$v" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "not a version: $v" >&2; exit 1; }
cd "$(dirname "$0")/../.."
chart=deploy/helm/ea-hub/Chart.yaml
sed -i.bak -E "s/^version: .*/version: $v/; s/^appVersion: .*/appVersion: \"$v\"/; s#ghcr.io/e20e-tools/ea-hub-selfhost:[0-9][0-9.]*#ghcr.io/e20e-tools/ea-hub-selfhost:$v#" "$chart"
rm -f "$chart.bak"
bash deploy/kubernetes/render.sh
echo "version set to $v (commit, merge, then: git tag -a v$v -m 'EA-Hub self-host v$v' <merge commit>)"
