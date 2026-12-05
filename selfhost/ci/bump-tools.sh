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

# Downloads whose vendors publish no checksum: install.sh pins them by SHA-256. A new version
# (or a missing sum) gets its sums computed here, from the files themselves.
sum_of() { # sum_of URL: the SHA-256 of the file there; fails (no sum) when it cannot be downloaded
  local f; f=$(mktemp)
  curl -fsSL --retry 3 -o "$f" "$1" || { rm -f "$f"; echo "::error::could not download $1" >&2; return 1; }
  sha256sum "$f" | cut -d' ' -f1; rm -f "$f"
}
setvar() { sed -i -E "s#^($1=)[^ ]*#\1$2#" deploy/install.sh; }
getvar() { grep -oE "^$1=[^ ]*" deploy/install.sh | cut -d= -f2; }
# The local-path YAML is small: its sum is computed on every run (unchanged when the version is).
lp_sum=$(sum_of "https://raw.githubusercontent.com/rancher/local-path-provisioner/$lp/deploy/local-path-storage.yaml")
[ -n "$lp_sum" ] && setvar LOCAL_PATH_SHA256 "$lp_sum"
aws_cur=$(getvar AWS_CLI_VERSION)
aws_new=$(gh api 'repos/aws/aws-cli/tags?per_page=100' --jq '.[].name' | grep -E '^2\.[0-9]+\.[0-9]+$' | sort -V | tail -n 1) || true
[ -n "$aws_new" ] || { echo "::warning::aws-cli: no version found"; aws_new=$aws_cur; }
if [ "$aws_new" != "$aws_cur" ] || [ -z "$(getvar AWS_CLI_SHA256_x86_64)" ]; then
  # All sums first: a failed download leaves the old version and its sums as they were.
  s_x86=$(sum_of "https://awscli.amazonaws.com/awscli-exe-linux-x86_64-$aws_new.zip")
  s_arm=$(sum_of "https://awscli.amazonaws.com/awscli-exe-linux-aarch64-$aws_new.zip")
  setvar AWS_CLI_VERSION "$aws_new"; setvar AWS_CLI_SHA256_x86_64 "$s_x86"; setvar AWS_CLI_SHA256_aarch64 "$s_arm"
  echo "installer-aws-cli $aws_cur -> $aws_new"
else echo "installer-aws-cli $aws_cur: newest"; fi
gc_cur=$(getvar GCLOUD_VERSION)
gc_new=$(curl -fsSL https://dl.google.com/dl/cloudsdk/channels/rapid/components-2.json | jq -r .version) || true
[ -n "$gc_new" ] && [ "$gc_new" != null ] || { echo "::warning::gcloud: no version found"; gc_new=$gc_cur; }
if [ "$gc_new" != "$gc_cur" ] || [ -z "$(getvar GCLOUD_SHA256_linux_x86_64)" ]; then
  declare -A gs
  for p in linux-x86_64 linux-arm darwin-x86_64 darwin-arm; do
    gs[$p]=$(sum_of "https://dl.google.com/dl/cloudsdk/channels/rapid/downloads/google-cloud-cli-$gc_new-$p.tar.gz")
  done
  setvar GCLOUD_VERSION "$gc_new"
  for p in "${!gs[@]}"; do setvar "GCLOUD_SHA256_${p/-/_}" "${gs[$p]}"; done
  echo "installer-gcloud $gc_cur -> $gc_new"
else echo "installer-gcloud $gc_cur: newest"; fi