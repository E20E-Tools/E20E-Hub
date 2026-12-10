#!/usr/bin/env bash
# Sets the release version in the files a clone installs from, BEFORE the release is tagged:
#   deploy/helm/ea-hub/Chart.yaml        version, appVersion, artifacthub image
#   deploy/kubernetes/ea-hub.yaml        regenerated (pins the same image)
#   deploy/cloud/{azure,aws,gcp}         default image of the cloud templates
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
for f in deploy/cloud/azure/main.bicep deploy/cloud/azure/azuredeploy.json deploy/cloud/aws/ea-hub.cfn.yaml; do
  sed -i.bak -E "s#ghcr.io/e20e-tools/ea-hub-selfhost:[0-9][0-9.]*#ghcr.io/e20e-tools/ea-hub-selfhost:$v#" "$f" && rm -f "$f.bak"
done
sed -i.bak -E '/variable "image_tag"/,/^}/ s/default = "[0-9][0-9.]*"/default = "'"$v"'"/' deploy/cloud/gcp/main.tf && rm -f deploy/cloud/gcp/main.tf.bak
echo "version set to $v (commit, merge, then: git tag -a v$v -m 'E20E-Hub self-host v$v' <merge commit>)"
