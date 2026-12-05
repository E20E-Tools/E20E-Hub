#!/usr/bin/env bash
# Moves the tools CI downloads by a fixed version (in .github/workflows/ci.yml) to their newest
# release within the same major version. Dependabot covers actions, images in Dockerfiles and
# compose files, not versions written into run: lines; this does those.
#
#   selfhost/ci/bump-tools.sh          edit ci.yml in place, print what changed
# Needs GH_TOKEN (or gh signed in) for the GitHub API.
set -euo pipefail
cd "$(dirname "$0")/../.."
ci=.github/workflows/ci.yml

# newest REPO MAJOR → the newest stable MAJOR.x.y release tag of REPO (with or without a "v")
newest() {
  gh api "repos/$1/releases?per_page=50" --jq '.[] | select(.draft|not) | select(.prerelease|not) | .tag_name' |
    grep -E "^v?$2\.[0-9]+\.[0-9]+$" | sort -V | tail -n 1
}

# bump NAME REPO REGEX [FILE]: REGEX matches where FILE (default ci.yml) names the tool's
# version, with one group for the version (without its "v").
bump() {
  local name=$1 repo=$2 regex=$3 ci=${4:-$ci} match cur new
  match=$(grep -oE "$regex" "$ci" | head -n 1) || true
  [ -n "$match" ] || { echo "::warning::$name: not found in $ci"; return 0; }
  cur=$(sed -E "s#$regex#\1#" <<<"$match")
  new=$(newest "$repo" "${cur%%.*}" | sed 's/^v//') || true
  if [ -z "$new" ]; then echo "::warning::$name: no release found in $repo"; return 0; fi
  if [ "$new" = "$cur" ]; then echo "$name $cur: newest"; return 0; fi
  # Every place that names this version of this tool (cnpg's file name repeats it, too).
  local esc=${cur//./\.}
  sed -i "s#${match//./\.}#${match/$cur/$new}#g" "$ci"
  [ "$name" != cloudnative-pg ] || sed -i "s#cnpg-$esc\.yaml#cnpg-$new.yaml#g" "$ci"
  echo "$name $cur -> $new"
}

bump helm-3          helm/helm                       'helm-v([0-9.]+)-linux-amd64'
bump helm-unittest   helm-unittest/helm-unittest     'helm-unittest --version v([0-9.]+)'
bump cloudnative-pg  cloudnative-pg/cloudnative-pg   'cloudnative-pg/releases/download/v([0-9.]+)/'
bump operator-sdk    operator-framework/operator-sdk 'SDK_VERSION: v([0-9.]+)'
bump prometheus      prometheus/prometheus           'prom/prometheus:v([0-9.]+)'
bump chart-verifier  redhat-certification/chart-verifier 'chart-verifier:([0-9.]+) '

# The installer (deploy/install.sh) downloads these when a computer lacks them.
bump installer-helm      helm/helm                 'HELM_VERSION=v([0-9.]+)'      deploy/install.sh
bump installer-kubectl   kubernetes/kubernetes     'KUBECTL_VERSION=v([0-9.]+)'   deploy/install.sh
bump installer-terraform hashicorp/terraform       'TERRAFORM_VERSION=([0-9.]+)'  deploy/install.sh
bump installer-local-path rancher/local-path-provisioner 'LOCAL_PATH_VERSION=v([0-9.]+)' deploy/install.sh
# Rancher's install page names the same local-path-provisioner (check-docs-scripts.py checks it).
lp=$(grep -oE '^LOCAL_PATH_VERSION=v[0-9.]+' deploy/install.sh | cut -d= -f2)
sed -i -E "s#rancher/local-path-provisioner/v[0-9.]+/#rancher/local-path-provisioner/$lp/#g" deploy/helm/ea-hub/app-readme.md
