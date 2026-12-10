#!/usr/bin/env bash
# E20E-Hub installer: one command for every place E20E-Hub runs. It checks (and installs) what is
# needed, asks only what that platform needs, installs E20E-Hub, and on a later run finds the
# installation and updates it instead.
#
#   Own server (Docker):   curl -fsSL https://raw.githubusercontent.com/E20E-Tools/E20E-Hub/main/deploy/install.sh | sudo bash
#   Kubernetes / Rancher:  curl -fsSL https://raw.githubusercontent.com/E20E-Tools/E20E-Hub/main/deploy/install.sh | bash -s -- --target kubernetes
#   OpenShift:             curl -fsSL https://raw.githubusercontent.com/E20E-Tools/E20E-Hub/main/deploy/install.sh | bash -s -- --target openshift
#
# Options:
#   --target T        docker | kubernetes | rancher | openshift | aws | azure | gcp (asked when
#                     not given). Cloud: run it where the provider's CLI is signed in, e.g. its
#                     Cloud Shell; a missing CLI is installed into your home folder.
#   --address A       the site's domain (or the server's IP on Docker)
#   --namespace N     Kubernetes namespace (default ea-hub)
#   --release R       Helm release name (default ea-hub)
#   --version V       a release such as 1.6.4 (default: the newest)
#   --dir D           Docker: the installation folder (default /opt/ea-hub)
#   --from F          install from a downloaded copy of this repository (a git clone or the
#                     offline bundle) instead of downloading the release
#   --set K=V         Helm: an extra chart value (repeatable), e.g. --set storage.size=20Gi
#   --registry R      offline bundle on a cluster: the internal registry it pulls from
#                     (the bundle's images are pushed there), e.g. registry.internal:5000/ea-hub
#   --no-firewall     Docker: leave the server's firewall as it is
#   --tunnel, --no-tunnel  Kubernetes/Rancher with no --address: publish the site at a random
#                     public https://<words>.trycloudflare.com link (a Cloudflare quick tunnel,
#                     for trials), or not (kubectl port-forward). Asked; --yes alone means no.
#   --uninstall       remove E20E-Hub; its data stays (database, uploads, backups), so installing
#                     again picks it up. Cloud: what keeps costing money is removed.
#   --purge           with --uninstall: delete the data too (Docker: the backups are copied out
#                     first). Cannot be undone.
#   --yes, -y         no questions: the defaults and the options above
#   --check           show what would happen, change nothing
#   -h, --help        this help
#
# Every answer can also come from the environment: EA_HUB_TARGET, EA_HUB_ADDRESS,
# EA_HUB_NAMESPACE, EA_HUB_RELEASE, EA_HUB_VERSION, EA_HUB_DIR, EA_HUB_TUNNEL=1|0, EA_HUB_YES=1.
set -euo pipefail

REPO=E20E-Tools/E20E-Hub
CHART=oci://ghcr.io/e20e-tools/charts/ea-hub
HELM_VERSION=v3.22.2    # installed into ~/.local/bin when helm is missing
KUBECTL_VERSION=v1.37.3 # same for kubectl
LOCAL_PATH_VERSION=v0.0.38 # rancher/local-path-provisioner, offered to a cluster without storage
# What these downloads must be (SHA-256): their vendors publish no checksum next to them.
# selfhost/ci/bump-tools.sh moves the versions and computes the sums; never edit them by hand.
LOCAL_PATH_SHA256=85003e103b1582ec3e745ed89b3f6d9f92b669c8cab5324b9016014200d23fe8
AWS_CLI_VERSION=2.43.3 # the AWS CLI, installed into ~/.local/aws-cli when aws is missing
AWS_CLI_SHA256_x86_64=9308a3d27aa5f34985ed59ff79bfd29b5378d407eee9d507f86e8f8da5a17919
AWS_CLI_SHA256_aarch64=e73c277e4e1f3e374092915ab9eaff6622578fae64ea4bb27dbdf073acf20ca7
GCLOUD_VERSION=594.0.1 # the Google Cloud CLI, into ~/.local/google-cloud-sdk when gcloud is missing
GCLOUD_SHA256_linux_x86_64=8fc798fd0638428551f80277a568112d08afcf9cafd967d1cf39ae0918df2a1d
GCLOUD_SHA256_linux_arm=ab9d36381e5e1de6efb4969ffa71d5c9b4765b7d4a534542dcb0360c062fbbe6
GCLOUD_SHA256_darwin_x86_64=2ff5c9cf457c0a7ec9edc830cf56a31c99dac8cda7ecaf77e9562fbb53f8ec22
GCLOUD_SHA256_darwin_arm=2e51f02d41d0d5f405e64f4db55f75dbc71de0c92ee4172c67a3d418427775a1

TARGET=${EA_HUB_TARGET:-}
ADDRESS=${EA_HUB_ADDRESS:-}
NAMESPACE=${EA_HUB_NAMESPACE:-}
RELEASE=${EA_HUB_RELEASE:-ea-hub}
VERSION=${EA_HUB_VERSION:-}
DIR=${EA_HUB_DIR:-/opt/ea-hub}
YES=${EA_HUB_YES:-0}
TUNNEL=${EA_HUB_TUNNEL:-}
FROM=${EA_HUB_FROM:-}
REGISTRY=${EA_HUB_REGISTRY:-}
CHECK=0
NO_FIREWALL=0
UNINSTALL=0
PURGE=0
EXTRA=()

bold() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
info() { printf '  %s\n' "$*"; }
ok()   { printf '  \033[32m✓\033[0m %s\n' "$*"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$*"; }
fail() { printf '\n\033[31mx %s\033[0m\n' "$*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --target) TARGET=${2:?--target needs docker, kubernetes, rancher or openshift}; shift ;;
    --address) ADDRESS=${2:?--address needs a domain or IP}; shift ;;
    --namespace) NAMESPACE=${2:?--namespace needs a name}; shift ;;
    --release) RELEASE=${2:?--release needs a name}; shift ;;
    --version) VERSION=${2:?--version needs a release such as 1.6.4}; shift ;;
    --dir) DIR=${2:?--dir needs a folder}; shift ;;
    --from) FROM=${2:?--from needs a folder}; shift ;;
    --registry) REGISTRY=${2:?--registry needs a registry path}; shift ;;
    --set) EXTRA+=(--set "${2:?--set needs key=value}"); shift ;;
    --no-firewall) NO_FIREWALL=1 ;;
    --tunnel) TUNNEL=1 ;;
    --no-tunnel) TUNNEL=0 ;;
    --uninstall) UNINSTALL=1 ;;
    --purge) PURGE=1 ;;
    --yes|-y) YES=1 ;;
    --check) CHECK=1 ;;
    -h|--help) sed -n '2,32p' "$0" 2>/dev/null | sed 's/^# \{0,1\}//' || true; exit 0 ;;
    *) fail "Unknown option: $1 (see --help)" ;;
  esac
  shift
done
[ "$PURGE" = 0 ] || [ "$UNINSTALL" = 1 ] || fail "--purge goes with --uninstall."

# Questions come from the terminal even when this script is piped from curl.
TTY=""
if [ -r /dev/tty ] && [ -w /dev/tty ] && (exec </dev/tty) 2>/dev/null; then TTY=/dev/tty; fi
[ -n "$TTY" ] || YES=1

ask() { # ask VAR "question" default — the default when --yes or no terminal
  local __var=$1 __q=$2 __def=${3:-} __a=""
  if [ "$YES" = 1 ]; then printf -v "$__var" '%s' "$__def"; return; fi
  if [ -n "$__def" ]; then printf '  %s [%s]: ' "$__q" "$__def" >"$TTY"; else printf '  %s: ' "$__q" >"$TTY"; fi
  read -r __a <"$TTY" || true
  printf -v "$__var" '%s' "${__a:-$__def}"
}
confirm() { # confirm "question" (default yes)
  [ "$YES" = 1 ] && return 0
  local a; printf '  %s [Y/n] ' "$1" >"$TTY"; read -r a <"$TTY" || a=""
  case "$a" in [nN]*) return 1 ;; *) return 0 ;; esac
}
confirm_removal() { # confirm_removal "what goes" — --purge asks to type "delete"
  bold "Remove E20E-Hub"
  local line
  while IFS= read -r line; do info "- $line"; done <<<"$1"
  [ "$CHECK" = 1 ] && return 0
  [ "$YES" = 1 ] && return 0
  if [ "$PURGE" = 1 ]; then
    local a; printf '  The data is deleted for good. Type delete to go on: ' >"$TTY"; read -r a <"$TTY" || a=""
    [ "$a" = delete ] || fail "Stopped: nothing was removed."
  else confirm "Remove it?" || fail "Stopped: nothing was removed."; fi
}
run() { # run a command, or only show it with --check
  if [ "$CHECK" = 1 ]; then info "would run: $*"; else "$@"; fi
}
have() { command -v "$1" >/dev/null 2>&1; }

printf '\033[1mE20E-Hub installer\033[0m\n'
[ "$CHECK" = 1 ] && info "Check mode: nothing will be changed."
have curl || fail "curl is needed: install it (apt install curl, dnf install curl), then run this again."

# ---------------------------------------------------------------- which release
newest_release() { # the GitHub API, else the repository's tags (the API limits anonymous calls)
  local v
  v=$(curl -fsSL -m 20 "https://api.github.com/repos/$REPO/releases/latest" 2>/dev/null |
    sed -n 's/.*"tag_name": *"v\{0,1\}\([0-9][0-9.]*\)".*/\1/p' | head -n 1) || true
  if [ -z "$v" ] && have git; then
    v=$(git ls-remote --tags --refs "https://github.com/$REPO.git" 'v*' 2>/dev/null |
      sed -n 's#.*refs/tags/v\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)$#\1#p' | sort -t. -k1,1n -k2,2n -k3,3n | tail -n 1) || true
  fi
  printf '%s' "$v"
}
# Run from an unpacked offline bundle (./install.sh in it): install from that bundle.
here=$(cd "$(dirname "$0")" 2>/dev/null && pwd || true)
if [ -z "$FROM" ] && [ -n "$here" ] && [ -f "$here/BUNDLE" ] && [ -f "$here/images/images.tar.gz" ]; then FROM=$here; fi
BUNDLED=0
if [ -n "$FROM" ]; then
  FROM=$(cd "$FROM" && pwd) || fail "--from: no such folder"
  if [ -f "$FROM/BUNDLE" ] && [ -f "$FROM/images/images.tar.gz" ]; then
    # The offline bundle (selfhost/airgap): its images, chart and Compose files, no internet.
    BUNDLED=1
    VERSION=$(cut -d' ' -f1 "$FROM/BUNDLE")
    info "E20E-Hub $VERSION from the offline bundle $FROM"
  else
    [ -f "$FROM/deploy/helm/ea-hub/Chart.yaml" ] || fail "--from $FROM is not a copy of E20E-Hub self-host."
    VERSION=$(sed -n 's/^version: *//p' "$FROM/deploy/helm/ea-hub/Chart.yaml")
    info "E20E-Hub $VERSION from $FROM"
  fi
else
  if [ -z "$VERSION" ]; then
    VERSION=$(newest_release)
    [ -n "$VERSION" ] || fail "Could not read the newest release from GitHub: give one with --version 1.6.4."
  fi
  VERSION=${VERSION#v}
  info "E20E-Hub $VERSION"
fi
TAG=v$VERSION

# ---------------------------------------------------------------- where
if [ -z "$TARGET" ]; then
  # A guess for the default: a reachable cluster, else this server.
  guess=docker
  if have kubectl && kubectl version --request-timeout=5s >/dev/null 2>&1; then guess=kubernetes; fi
  if [ "$YES" = 1 ]; then TARGET=$guess
  else
    bold "Where should E20E-Hub run?"
    info "1) docker      this server (Docker Compose, HTTPS included)"
    info "2) kubernetes  the cluster kubectl points to (also Rancher clusters)"
    info "3) openshift   an OpenShift / OKD cluster"
    info "4) aws         AWS ECS on Fargate (CloudFormation)"
    info "5) azure       Azure Container Apps"
    info "6) gcp         Google Cloud Run (Terraform)"
    ask TARGET "Choice" "$guess"
  fi
fi
case "$TARGET" in
  1|docker|compose|server) TARGET=docker ;;
  2|kubernetes|k8s|helm) TARGET=kubernetes ;;
  rancher) TARGET=rancher ;;
  3|openshift|okd) TARGET=openshift ;;
  4|aws|ecs) TARGET=aws ;;
  5|azure|aca) TARGET=azure ;;
  6|gcp|google|cloudrun) TARGET=gcp ;;
  *) fail "Unknown target: $TARGET (docker, kubernetes, rancher, openshift, aws, azure or gcp)" ;;
esac
case "$TARGET" in aws|azure|gcp) [ "$BUNDLED" = 0 ] || fail "The offline bundle is for servers and clusters, not cloud services." ;; esac

# ================================================================ offline bundle (Docker)
# No internet: Docker must be there already (from your internal package mirror); the images come
# from the bundle; the files are put in place without .env and the backups; then the bundle's
# setup.sh (it uses the loaded image) starts E20E-Hub.
bundle_docker() {
  have docker && docker compose version >/dev/null 2>&1 ||
    fail "Docker with Compose v2 is needed and cannot be downloaded offline: install it from your internal package mirror, then run this again."
  local current=""
  [ -f "$DIR/.env" ] && current=$(sed -n "s#^EA_HUB_IMAGE='\{0,1\}ghcr.io/e20e-tools/ea-hub-selfhost:\([0-9.]*\)'\{0,1\}\$#\1#p" "$DIR/.env")
  if [ -f "$DIR/.env" ]; then
    bold "E20E-Hub ${current:-?} is installed in $DIR: updating it from the bundle"
    if [ "$current" = "$VERSION" ] && [ -n "$(cd "$DIR" && as_root docker compose ps -q 2>/dev/null)" ]; then
      ok "Already on $VERSION: nothing to do."; return
    fi
    confirm "Update to $VERSION?" || fail "Stopped."
    [ "$CHECK" = 1 ] && { info "would: load the images, take a backup, put the $VERSION files in $DIR, start it"; return; }
    (cd "$DIR" && as_root docker compose exec -T backup sh /backup/backup.sh now) ||
      { confirm "No backup could be taken. Update anyway?" || fail "Stopped."; }
  else
    bold "New installation on this server, from the offline bundle"
    if [ -d "$DIR" ] && [ -n "$(ls -A "$DIR" 2>/dev/null)" ]; then fail "$DIR exists and is not empty: choose another folder with --dir."; fi
    [ "$CHECK" = 1 ] && { info "would: load the images, put the files in $DIR, run the setup and start it"; return; }
  fi
  info "Loading the images (a few minutes)"
  (cd "$FROM" && as_root bash ./load.sh)
  as_root mkdir -p "$DIR"
  # The bundle's files over the installation's; .env (the secrets) and backups/ stay.
  (cd "$FROM" && tar --exclude=./images --exclude=./.env --exclude=./backups -cf - .) | as_root tar -xf - -C "$DIR"
  export EA_HUB_YES=$YES EA_HUB_ADDRESS=$ADDRESS
  local tty_in=/dev/null
  [ -n "$TTY" ] && tty_in=$TTY
  (cd "$DIR" && as_root bash ./setup.sh <"$tty_in")
}

# ================================================================ Docker (own server)
as_root() {
  if [ "$(id -u)" -eq 0 ]; then "$@"
  elif have sudo; then sudo -E "$@"
  else fail "Run as root: curl … | sudo bash"; fi
}
docker_target() {
  if [ "$BUNDLED" = 1 ] && [ "$UNINSTALL" = 0 ]; then bundle_docker; return; fi
  if [ "$UNINSTALL" = 1 ]; then
    if [ ! -f "$DIR/.env" ] && ls "$DIR"/instances/*/.env >/dev/null 2>&1; then
      fail "Several sites run in $DIR: remove each with $DIR/selfhost/scripts/instances.sh remove <name>."
    fi
    [ -f "$DIR/.env" ] || fail "No E20E-Hub installation in $DIR (another folder: --dir)."
    local keep
    keep="$DIR-backups-$(date +%Y%m%d-%H%M)"
    if [ "$PURGE" = 1 ]; then
      confirm_removal "E20E-Hub's containers and scheduled tasks in $DIR
Its data: the database, the uploaded files, the certificates and the folder $DIR
A last backup is taken, and every backup is copied to $keep first"
    else
      confirm_removal "E20E-Hub's containers and scheduled tasks in $DIR
Kept: the data (Docker volumes) and $DIR with its backups; installing again picks them up"
    fi
    # The schedules this installation added (automatic updates, "Update now" agent).
    run as_root bash "$DIR/update.sh" --auto off >/dev/null 2>&1 || true
    run as_root bash "$DIR/update.sh" --panel off >/dev/null 2>&1 || true
    if [ "$PURGE" = 1 ]; then
      (cd "$DIR" && run as_root docker compose exec -T backup sh /backup/backup.sh now) || warn "No last backup (the backup service is not running): the existing ones are kept."
      run as_root cp -a "$DIR/backups" "$keep"
      (cd "$DIR" && run as_root docker compose down -v --remove-orphans)
      run as_root rm -rf "$DIR"
      [ "$CHECK" = 1 ] || ok "E20E-Hub and its data are removed. The backups are in $keep."
    else
      (cd "$DIR" && run as_root docker compose down --remove-orphans)
      [ "$CHECK" = 1 ] || ok "E20E-Hub is removed; its data and backups stay in $DIR and the Docker volumes. Delete them too: --uninstall --purge"
    fi
    return
  fi
  # Already installed: update it (backup first, back to the previous version if it fails).
  if [ -f "$DIR/.env" ] && [ -f "$DIR/update.sh" ]; then
    bold "E20E-Hub is installed in $DIR: updating it"
    if [ "$CHECK" = 1 ]; then
      [ -n "$FROM" ] || as_root bash "$DIR/update.sh" --check
      return
    fi
    if [ -n "$FROM" ]; then
      info "Installed from a local copy: update it with $DIR/update.sh (or the offline bundle's steps)."
    else
      as_root bash "$DIR/update.sh" --yes --version "$TAG"
    fi
    # The installation in line with its release, changing only what differs: a newer image under
    # the same tag is downloaded, docker compose recreates only the containers whose image or
    # settings (.env) changed, and containers stopped or removed (--uninstall keeps everything
    # but the containers) start again with their data.
    local before after changes="" svc id st b try
    before=$(cd "$DIR" && as_root docker compose ps -a --format '{{.Service}} {{.ID}} {{.State}}' 2>/dev/null || true)
    for try in 1 2 3 4; do
      (cd "$DIR" && as_root docker compose pull -q) && break
      if [ "$try" -lt 4 ]; then info "The download failed; trying again in $((try * 10)) s ($try/4)…"; sleep $((try * 10))
      else warn "Could not look for newer images (offline?): the images on this server are used."; fi
    done
    (cd "$DIR" && as_root docker compose up -d --remove-orphans) || fail "docker compose up failed: see docker compose logs in $DIR"
    after=$(cd "$DIR" && as_root docker compose ps -a --format '{{.Service}} {{.ID}} {{.State}}' 2>/dev/null || true)
    while read -r svc id st; do
      [ -n "$svc" ] && [ "$st" = running ] || continue # one-off steps (migrate, backup before migrate)
      b=$(printf '%s\n' "$before" | awk -v s="$svc" '$1 == s { print $2, $3 }')
      if [ -z "$b" ]; then changes="$changes $svc(started)"
      elif [ "${b%% *}" != "$id" ]; then changes="$changes $svc(updated)"
      elif [ "${b#* }" != running ]; then changes="$changes $svc(started)"; fi
    done <<EOF
$after
EOF
    if [ -n "$changes" ]; then ok "E20E-Hub is running; changed:$changes"
    else ok "Nothing new: no container changed."; fi
    return
  fi
  if ls "$DIR"/instances/*/.env >/dev/null 2>&1; then
    bold "Several sites run in $DIR: updating each one"
    local d
    for d in "$DIR"/instances/*/; do
      [ -f "$d.env" ] || continue
      run as_root bash "$DIR/selfhost/scripts/instances.sh" update "$(basename "$d")"
    done
    return
  fi
  # New installation: prepare the server (Docker, firewall, swap, …), download this release,
  # then the setup wizard (address, database password) starts E20E-Hub.
  bold "New installation on this server"
  # The wizard reads these: no questions with --yes, and the address given here.
  export EA_HUB_YES=$YES EA_HUB_ADDRESS=$ADDRESS
  local args=(--dir "$DIR")
  [ "$CHECK" = 1 ] && args+=(--check)
  [ "$YES" = 1 ] && args+=(--yes)
  [ "$NO_FIREWALL" = 1 ] && args+=(--no-firewall)
  if [ -n "$FROM" ]; then
    # A local copy: prepare the server only, then put the copy in place and run its wizard.
    as_root bash "$FROM/prepare-server.sh" "${args[@]}" --no-clone
    [ "$CHECK" = 1 ] && return
    if [ ! -d "$DIR" ] || [ -z "$(ls -A "$DIR" 2>/dev/null)" ]; then
      info "Copying $FROM to $DIR"
      as_root mkdir -p "$DIR"
      as_root cp -a "$FROM/." "$DIR/"
    fi
    local tty_in=/dev/null
    [ -n "$TTY" ] && tty_in=$TTY
    (cd "$DIR" && as_root bash ./setup.sh <"$tty_in")
    return
  fi
  local prep
  prep=$(mktemp)
  curl -fsSL "https://raw.githubusercontent.com/$REPO/$TAG/prepare-server.sh" -o "$prep" ||
    fail "Could not download prepare-server.sh of $TAG."
  args+=(--version "$TAG")
  [ "$CHECK" = 1 ] || args+=(--setup)
  as_root bash "$prep" "${args[@]}"
  rm -f "$prep"
}

# ================================================================ Kubernetes / OpenShift
TOOLS=${EA_HUB_TOOLS_DIR:-$HOME/.local/bin}
platform() {
  local os arch
  case "$(uname -s)" in Linux) os=linux ;; Darwin) os=darwin ;; *) fail "Unsupported system $(uname -s): install kubectl and helm yourself." ;; esac
  case "$(uname -m)" in x86_64|amd64) arch=amd64 ;; aarch64|arm64) arch=arm64 ;; *) fail "Unsupported CPU $(uname -m): install kubectl and helm yourself." ;; esac
  printf '%s %s' "$os" "$arch"
}
sha256_of() { if have sha256sum; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi; }
fetch_checked() { # fetch_checked URL FILE SHA256 WHAT: download, then refuse anything else than SHA256
  curl -fsSL -o "$2" "$1" || fail "$4: could not download $1"
  [ -n "$3" ] && [ "$(sha256_of "$2")" = "$3" ] || { rm -f "$2"; fail "$4: the download does not match its checksum."; }
}
install_tool() { # install_tool kubectl|helm — into $TOOLS, checked against the published checksum
  local name=$1 os arch tmp want got
  read -r os arch <<<"$(platform)"
  tmp=$(mktemp -d)
  info "Installing $name into $TOOLS"
  if [ "$name" = kubectl ]; then
    curl -fsSL -o "$tmp/kubectl" "https://dl.k8s.io/release/$KUBECTL_VERSION/bin/$os/$arch/kubectl"
    want=$(curl -fsSL "https://dl.k8s.io/release/$KUBECTL_VERSION/bin/$os/$arch/kubectl.sha256")
    got=$(sha256_of "$tmp/kubectl")
  else
    local f="helm-$HELM_VERSION-$os-$arch.tar.gz"
    curl -fsSL -o "$tmp/$f" "https://get.helm.sh/$f"
    want=$(curl -fsSL "https://get.helm.sh/$f.sha256sum" | cut -d' ' -f1)
    got=$(sha256_of "$tmp/$f")
    tar -xzf "$tmp/$f" -C "$tmp" "$os-$arch/helm"
    mv "$tmp/$os-$arch/helm" "$tmp/helm"
  fi
  [ -n "$want" ] && [ "$want" = "$got" ] || { rm -rf "$tmp"; fail "$name: the download does not match its checksum."; }
  mkdir -p "$TOOLS"
  install -m 0755 "$tmp/$name" "$TOOLS/$name"
  rm -rf "$tmp"
  ok "$name installed ($TOOLS/$name)"
}

storage_class() { # E20E-Hub's volumes (database, files, backups) need a StorageClass to be created
  local defaults all
  defaults=$(kubectl get storageclass -o jsonpath='{range .items[*]}{.metadata.annotations.storageclass\.kubernetes\.io/is-default-class}{"\n"}{end}' 2>/dev/null || true)
  printf '%s\n' "$defaults" | grep -q true && return 0
  all=$(kubectl get storageclass -o name 2>/dev/null | sed 's#.*/##' | tr '\n' ' ' || true)
  if [ -n "$all" ]; then
    warn "No default StorageClass (there are: $all): the volumes stay Pending. Make one the default, or add --set storage.storageClass=<one of them>."
    return 0
  fi
  # A cluster with no storage at all, such as the "local" cluster inside Rancher's own container.
  warn "This cluster has no StorageClass: E20E-Hub's volumes (database, files, backups) would stay Pending and nothing would start."
  if [ "$BUNDLED" = 1 ]; then
    warn "Offline: install a storage provisioner from your internal mirror (for example rancher/local-path-provisioner), then run this again."
    return 0
  fi
  info "local-path-provisioner $LOCAL_PATH_VERSION (Rancher) keeps the volumes on the node's disk, in /opt/local-path-provisioner;"
  info "it becomes the default StorageClass, and a released volume keeps its data (Retain). One node only: for several nodes use your cloud's or Longhorn."
  if ! confirm "Install local-path-provisioner as the default StorageClass?"; then
    warn "Not installed: the volumes stay Pending until the cluster has a default StorageClass."
    return 0
  fi
  if [ "$CHECK" = 1 ]; then info "would: install local-path-provisioner $LOCAL_PATH_VERSION as the default StorageClass"; return 0; fi
  local tmp; tmp=$(mktemp -d)
  fetch_checked "https://raw.githubusercontent.com/rancher/local-path-provisioner/$LOCAL_PATH_VERSION/deploy/local-path-storage.yaml" \
    "$tmp/local-path.yaml" "$LOCAL_PATH_SHA256" local-path-provisioner
  sed 's/^reclaimPolicy: Delete$/reclaimPolicy: Retain/' "$tmp/local-path.yaml" | kubectl apply -f - >/dev/null ||
    { rm -rf "$tmp"; fail "Could not install local-path-provisioner: install a StorageClass, then run this again."; }
  rm -rf "$tmp"
  kubectl annotate storageclass local-path storageclass.kubernetes.io/is-default-class=true --overwrite >/dev/null
  kubectl -n local-path-storage rollout status deploy/local-path-provisioner --timeout=180s >/dev/null ||
    warn "local-path-provisioner is not ready yet: kubectl -n local-path-storage get pods"
  ok "local-path is the default StorageClass"
}

kubernetes_target() {
  # The published chart of this release, or the chart of a local copy (--from).
  local CHART_REF
  if [ "$BUNDLED" = 1 ]; then CHART_REF=("$FROM/ea-hub-$VERSION.tgz")
  elif [ -n "$FROM" ]; then CHART_REF=("$FROM/deploy/helm/ea-hub"); else CHART_REF=("$CHART" --version "$VERSION"); fi
  bold "1. Tools"
  case ":$PATH:" in *":$TOOLS:"*) ;; *) PATH="$TOOLS:$PATH" ;; esac
  local t
  for t in kubectl helm; do
    if have "$t"; then ok "$t found"
    elif [ "$CHECK" = 1 ]; then info "would install $t into $TOOLS"
    elif [ "$BUNDLED" = 1 ]; then fail "$t is needed and cannot be downloaded offline: install it from your internal mirror."
    else install_tool "$t"; fi
  done
  if have helm && ! helm upgrade --help 2>/dev/null | grep -q -- --reset-then-reuse-values; then
    fail "This helm is too old (needs 3.14 or newer): update it, or remove it so the installer installs $HELM_VERSION."
  fi
  [ "$CHECK" = 1 ] && ! have kubectl && { info "Check finished (kubectl not installed yet)."; return; }

  bold "2. Cluster"
  kubectl version --request-timeout=15s >/dev/null 2>&1 ||
    fail "kubectl cannot reach a cluster. Point it at yours (KUBECONFIG, or kubectl config use-context …), then run this again."
  ok "Connected: $(kubectl config current-context 2>/dev/null || echo 'in-cluster')"
  local openshift=0
  if kubectl api-resources --api-group=route.openshift.io -o name 2>/dev/null | grep -q '^routes'; then openshift=1; fi
  if [ "$TARGET" = openshift ] && [ "$openshift" = 0 ]; then fail "This cluster is not OpenShift (no Routes): use --target kubernetes."; fi
  if [ "$openshift" = 1 ] && [ "$TARGET" != openshift ]; then info "This is an OpenShift cluster: installing for OpenShift."; TARGET=openshift; fi
  if kubectl get namespace cattle-system >/dev/null 2>&1; then info "Rancher manages this cluster: the release shows in Rancher under Apps → Installed Apps."; fi

  if [ "$BUNDLED" = 1 ] && [ "$UNINSTALL" = 0 ]; then
    # Offline: the cluster pulls from your internal registry; the bundle's images go there first.
    [ -n "$REGISTRY" ] || ask REGISTRY "Internal registry the cluster pulls from (e.g. registry.internal:5000/ea-hub)" ""
    [ -n "$REGISTRY" ] || fail "An internal registry is needed offline: give it with --registry."
    REGISTRY=${REGISTRY%/}
    if [ "$CHECK" = 1 ]; then info "would push the bundle's images to $REGISTRY"
    else
      have docker || fail "Docker is needed to push the bundle's images to $REGISTRY."
      info "Pushing the bundle's images to $REGISTRY (sign in first if it needs it: docker login …)"
      (cd "$FROM" && bash ./load.sh "$REGISTRY")
    fi
    local pg=postgres:16-alpine rclone
    [ "$TARGET" = openshift ] && pg=postgres:16
    rclone=$(grep -m 1 '^rclone/rclone:' "$FROM/images/list.txt" | sed 's#^rclone/##')
    EXTRA+=(--set "image.repository=$REGISTRY/ea-hub-selfhost" --set "image.tag=$VERSION"
      --set "postgres.image=$REGISTRY/$pg" --set "backup.offsite.image=$REGISTRY/${rclone:-rclone:1.76.0}")
  fi

  if [ -z "$NAMESPACE" ]; then ask NAMESPACE "Namespace" "ea-hub"; fi
  local full
  case "$RELEASE" in *ea-hub*) full=$RELEASE ;; *) full=$RELEASE-ea-hub ;; esac

  # ------------------------------------------------ remove it
  if [ "$UNINSTALL" = 1 ]; then
    helm status "$RELEASE" -n "$NAMESPACE" >/dev/null 2>&1 || fail "No release $RELEASE in the namespace $NAMESPACE."
    if kubectl get eahubs.ea-hub.e20e-tools.github.io -n "$NAMESPACE" -o name 2>/dev/null | grep -q .; then
      fail "The E20E-Hub operator manages this installation: delete its EAHub resource instead."
    fi
    if [ "$PURGE" = 1 ]; then
      confirm_removal "The Helm release $RELEASE in $NAMESPACE
Its volumes (database, uploads, backups) and its secrets (the keys): everything labelled
app.kubernetes.io/instance=$RELEASE. Copy a backup out first if you may need it (docs/en/backup.md)"
      run helm uninstall "$RELEASE" -n "$NAMESPACE" --wait
      run kubectl -n "$NAMESPACE" delete pvc,secret -l "app.kubernetes.io/instance=$RELEASE" --wait=true
      [ "$CHECK" = 1 ] || ok "E20E-Hub and its data are removed (the namespace $NAMESPACE itself stays)."
    else
      confirm_removal "The Helm release $RELEASE in $NAMESPACE (the app, the jobs, the services)
Kept: the volumes (database, uploads, backups) and the secret with the keys; installing again in
$NAMESPACE picks them up"
      run helm uninstall "$RELEASE" -n "$NAMESPACE" --wait
      [ "$CHECK" = 1 ] || ok "E20E-Hub is removed; its volumes and secrets stay in $NAMESPACE. Delete them too: --uninstall --purge"
    fi
    return
  fi

  # ------------------------------------------------ already installed: update it
  if helm status "$RELEASE" -n "$NAMESPACE" >/dev/null 2>&1; then
    bold "3. E20E-Hub is installed (release $RELEASE in $NAMESPACE): updating it"
    # Installs owned by the operator or by GitOps are updated there, not here.
    if kubectl get eahubs.ea-hub.e20e-tools.github.io -n "$NAMESPACE" -o name 2>/dev/null | grep -q .; then
      fail "The E20E-Hub operator manages this installation: update it in OperatorHub (or change the EAHub resource)."
    fi
    local meta
    meta=$(kubectl -n "$NAMESPACE" get deploy "$full" -o jsonpath='{.metadata.labels}{.metadata.annotations}' 2>/dev/null || true)
    case "$meta" in
      *argocd.argoproj.io*) fail "Argo CD manages this installation: change the chart version in Git." ;;
      *objectset.rio.cattle.io*|*fleet.cattle.io*) fail "Rancher Fleet manages this installation: change the chart version in Git." ;;
    esac
    local current
    current=$(helm list -n "$NAMESPACE" -f "^${RELEASE}\$" -o json | sed -n 's/.*"chart":"[^"]*-\([0-9][0-9.]*\)".*/\1/p')
    if [ "$current" = "$VERSION" ]; then ok "Already on $VERSION: nothing to do."; return; fi
    info "Installed: ${current:-unknown}, new: $VERSION (your settings are kept; a backup is taken first)"
    confirm "Update to $VERSION?" || fail "Stopped."
    run helm upgrade "$RELEASE" "${CHART_REF[@]}" -n "$NAMESPACE" \
      --reset-then-reuse-values ${EXTRA[@]+"${EXTRA[@]}"} --wait --timeout 20m
    [ "$CHECK" = 1 ] || ok "E20E-Hub $VERSION is running."
    return
  fi

  # ------------------------------------------------ new installation
  bold "3. Settings"
  local sets=() url=""
  if [ "$TARGET" = openshift ]; then
    local apps
    apps=$(kubectl get ingresses.config.openshift.io cluster -o jsonpath='{.spec.domain}' 2>/dev/null || true)
    local def=${apps:+$full-$NAMESPACE.$apps}
    [ -n "$ADDRESS" ] || ask ADDRESS "Site address (the Route's host name)" "$def"
    [ -n "$ADDRESS" ] || fail "A site address is needed on OpenShift: give one with --address."
    url="https://$ADDRESS"
    sets+=(--set openshift.enabled=true --set "openshift.route.host=$ADDRESS")
  else
    info "The domain name of the site (its DNS must point at your ingress controller)."
    info "Empty: no domain; a public trycloudflare.com link or kubectl port-forward (asked next)."
    [ -n "$ADDRESS" ] || ask ADDRESS "Site address" ""
    ADDRESS=$(printf '%s' "$ADDRESS" | sed -E 's#^https?://##; s#/.*$##')
    if [ -n "$ADDRESS" ]; then
      local classes issuers issuer=""
      classes=$(kubectl get ingressclass -o name 2>/dev/null | sed 's#.*/##' | tr '\n' ' ')
      [ -n "$classes" ] || warn "No ingress controller found (no IngressClass): install one (ingress-nginx, Traefik), or the address will not answer."
      issuers=$(kubectl get clusterissuers.cert-manager.io -o name 2>/dev/null | sed 's#.*/##' | tr '\n' ' ' || true)
      if [ -n "$issuers" ]; then
        info "cert-manager issuers: $issuers(type none for no HTTPS)"
        ask issuer "Issuer for the HTTPS certificate" "${issuers%% *}"
        [ "$issuer" = none ] && issuer=""
      else
        warn "cert-manager is not installed: the site starts on HTTP. HTTPS: install cert-manager, then run this again, or set it in your ingress."
      fi
      sets+=(--set ingress.enabled=true --set "ingress.host=$ADDRESS")
      if [ -n "$issuer" ]; then
        sets+=(--set ingress.tls=true --set-string "ingress.annotations.cert-manager\.io/cluster-issuer=$issuer")
        url="https://$ADDRESS"
      else url="http://$ADDRESS"; fi
    else
      if [ -z "$TUNNEL" ]; then
        if [ "$BUNDLED" = 1 ] || [ "$YES" = 1 ]; then TUNNEL=0
        else
          info "No domain: E20E-Hub can get a public link by itself, https://<words>.trycloudflare.com"
          info "(a Cloudflare quick tunnel, for trials: anyone with the link can open the site, and the"
          info "link changes when the tunnel pod restarts). No: open it on this computer with port-forward."
          if confirm "Publish a public link?"; then TUNNEL=1; else TUNNEL=0; fi
        fi
      fi
      if [ "$TUNNEL" = 1 ]; then
        [ "$BUNDLED" = 1 ] && fail "The public link needs the internet (Cloudflare): give an --address on an offline install."
        sets+=(--set tunnel.enabled=true)
        url="(the public link)"
      else url="http://localhost:8080"; fi
    fi
  fi
  [ "$TUNNEL" = 1 ] || sets+=(--set "appUrl=$url")
  storage_class

  bold "4. Install"
  info "Release $RELEASE, namespace $NAMESPACE, chart $VERSION, address $url"
  confirm "Install E20E-Hub now?" || fail "Stopped."
  run helm upgrade --install "$RELEASE" "${CHART_REF[@]}" -n "$NAMESPACE" --create-namespace \
    "${sets[@]}" ${EXTRA[@]+"${EXTRA[@]}"} --wait --timeout 20m
  [ "$CHECK" = 1 ] && return
  if [ "$TUNNEL" = 1 ]; then
    local link="" _try
    for _try in $(seq 1 40); do
      link=$(kubectl -n "$NAMESPACE" logs "deploy/$full-tunnel" 2>/dev/null |
        grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | tail -n 1 || true)
      [ -n "$link" ] && break
      sleep 3
    done
    url=${link:-"(not known yet: kubectl -n $NAMESPACE logs deploy/$full-tunnel | grep trycloudflare)"}
    info "Public link (Cloudflare quick tunnel; it changes when the tunnel pod restarts):"
  fi
  ok "E20E-Hub is running: $url"
  local code
  code=$(kubectl -n "$NAMESPACE" exec "deploy/$full" -c app -- node selfhost/scripts/setup-code.mjs 2>/dev/null || true)
  echo
  printf '\033[1mCreate the admin account: open %s/setup\033[0m\n' "$url"
  info "Setup code: ${code:-kubectl -n $NAMESPACE exec deploy/$full -c app -- node selfhost/scripts/setup-code.mjs}"
  [ -n "$ADDRESS" ] || [ "$TUNNEL" = 1 ] || info "Open it first with: kubectl -n $NAMESPACE port-forward svc/$full 8080:80"
  info "Run this installer again later to update E20E-Hub."
}

# ================================================================ cloud services
# The installer never asks for cloud credentials: the provider's CLI signs in itself (its own
# login command, in your terminal or browser). In the provider's Cloud Shell the CLI is there
# and signed in already.
TERRAFORM_VERSION=1.17.3
STATE=${EA_HUB_STATE_DIR:-$HOME/.ea-hub}

secret() { openssl rand -hex "${1:-32}" 2>/dev/null || head -c "${1:-32}" /dev/urandom | od -An -tx1 | tr -d ' \n'; }
release_file() { # release_file <path in the repository> <local file>
  if [ -n "$FROM" ]; then cp "$FROM/$1" "$2"
  else curl -fsSL "https://raw.githubusercontent.com/$REPO/$TAG/$1" -o "$2" || fail "Could not download $1 of $TAG."; fi
}
use_tools_dir() { case ":$PATH:" in *":$TOOLS:"*) ;; *) PATH="$TOOLS:$PATH" ;; esac; mkdir -p "$TOOLS"; }
billable() { # billable "what is created" — shown, then confirmed, before anything is created
  bold "This creates billable resources in your account"
  local line
  while IFS= read -r line; do info "- $line"; done <<<"$1"
  info "The provider bills them until you delete them (see the README section for deleting)."
  confirm "Create them now?" || fail "Stopped: nothing was created."
}
signed_in() { # signed_in "check command" "login command" "name"
  if eval "$1" >/dev/null 2>&1; then ok "$3: signed in"; return; fi
  [ "$CHECK" = 1 ] && { info "would ask you to sign in: $2"; return; }
  [ "$YES" = 1 ] && fail "$3: not signed in. Run: $2 (or use the provider's Cloud Shell), then run this again."
  info "$3: not signed in. The provider's own sign-in starts now ($2)."
  eval "$2" <"$TTY" || fail "Sign-in did not finish."
  eval "$1" >/dev/null 2>&1 || fail "$3: still not signed in."
}

# ------------------------------------------------ AWS (ECS on Fargate, CloudFormation)
aws_uninstall() { # aws_uninstall stack status template
  local stack=$1 status=$2 tpl=$3 efs db protect
  [ -n "$status" ] || fail "No stack $stack in $AWS_REGION (another name: EA_HUB_STACK)."
  case "$status" in *_IN_PROGRESS) fail "The stack $stack is busy ($status): run this again when it is done." ;; esac
  res() { aws cloudformation describe-stack-resources --stack-name "$stack" --logical-resource-id "$1" \
    --query 'StackResources[0].PhysicalResourceId' --output text 2>/dev/null || true; }
  efs=$(res Files); db=$(res Database)
  if [ "$PURGE" = 1 ]; then
    confirm_removal "The stack $stack: the app, load balancer, CloudFront, NAT gateway and the database
Then what the template keeps on purpose: the final database snapshot and the EFS file system ${efs:-} (uploads)"
  else
    confirm_removal "The stack $stack: the app, load balancer, CloudFront, NAT gateway and the database server
Kept by the template: a final snapshot of the database and the EFS file system ${efs:-} (uploads)"
  fi
  protect=$(aws cloudformation describe-stacks --stack-name "$stack" \
    --query "Stacks[0].Parameters[?ParameterKey=='DatabaseDeletionProtection'].ParameterValue" --output text 2>/dev/null || true)
  if [ "$protect" = true ]; then
    info "Turning off the database's deletion protection first"
    run aws cloudformation deploy --stack-name "$stack" --template-file "$tpl" --capabilities CAPABILITY_IAM \
      --no-fail-on-empty-changeset --parameter-overrides DatabaseDeletionProtection=false
  fi
  run aws cloudformation delete-stack --stack-name "$stack"
  run aws cloudformation wait stack-delete-complete --stack-name "$stack"
  rm -f "$tpl"
  if [ "$PURGE" = 1 ]; then
    if [ -n "$efs" ] && [ "$efs" != None ]; then run aws efs delete-file-system --file-system-id "$efs"; fi
    if [ -n "$db" ] && [ "$db" != None ]; then
      local snap
      for snap in $(aws rds describe-db-snapshots --db-instance-identifier "$db" --snapshot-type manual \
          --query 'DBSnapshots[].DBSnapshotIdentifier' --output text 2>/dev/null); do
        run aws rds delete-db-snapshot --db-snapshot-identifier "$snap" >/dev/null
      done
    fi
    [ "$CHECK" = 1 ] || ok "E20E-Hub and its data are removed from $AWS_REGION."
  else
    [ "$CHECK" = 1 ] || ok "E20E-Hub is removed. Kept: the database snapshot (RDS → Snapshots) and the EFS file system $efs; delete them too: --uninstall --purge"
  fi
}

aws_target() {
  use_tools_dir
  bold "1. AWS CLI"
  if have aws; then ok "aws found"
  elif [ "$CHECK" = 1 ]; then info "would install the AWS CLI into $HOME/.local/aws-cli"
  else
    [ "$(uname -s)" = Linux ] || fail "Install the AWS CLI (https://aws.amazon.com/cli/), or use AWS CloudShell, then run this again."
    have unzip || fail "unzip is needed to install the AWS CLI: install it (apt install unzip), then run this again."
    local tmp; tmp=$(mktemp -d)
    local m sum; m=$(uname -m); [ "$m" = arm64 ] && m=aarch64
    case "$m" in x86_64) sum=$AWS_CLI_SHA256_x86_64 ;; aarch64) sum=$AWS_CLI_SHA256_aarch64 ;; *) fail "Unsupported CPU $m: install the AWS CLI yourself." ;; esac
    info "Installing the AWS CLI $AWS_CLI_VERSION into $HOME/.local/aws-cli (from awscli.amazonaws.com)"
    fetch_checked "https://awscli.amazonaws.com/awscli-exe-linux-$m-$AWS_CLI_VERSION.zip" "$tmp/awscli.zip" "$sum" "AWS CLI"
    unzip -q "$tmp/awscli.zip" -d "$tmp"
    "$tmp/aws/install" -i "$HOME/.local/aws-cli" -b "$TOOLS" --update >/dev/null
    rm -rf "$tmp"; ok "aws installed"
  fi
  signed_in "aws sts get-caller-identity" "aws configure" "AWS"
  local region
  region=$(aws configure get region 2>/dev/null || true); region=${AWS_REGION:-${AWS_DEFAULT_REGION:-$region}}
  [ -n "$region" ] || ask region "AWS region" "eu-central-1"
  export AWS_REGION=$region
  local stack=${EA_HUB_STACK:-ea-hub} tpl; tpl=$(mktemp)
  release_file deploy/cloud/aws/ea-hub.cfn.yaml "$tpl"

  local status
  status=$(aws cloudformation describe-stacks --stack-name "$stack" --query 'Stacks[0].StackStatus' --output text 2>/dev/null || true)
  if [ "$UNINSTALL" = 1 ]; then aws_uninstall "$stack" "$status" "$tpl"; return; fi
  case "$status" in
    ROLLBACK_COMPLETE|ROLLBACK_FAILED|DELETE_FAILED)
      fail "The stack $stack is $status (a failed first creation): delete it (README, AWS section), then run this again." ;;
    *_IN_PROGRESS) fail "The stack $stack is busy ($status): run this again when it is done." ;;
  esac
  if [ -n "$status" ]; then
    bold "2. E20E-Hub runs in the stack $stack ($region): updating it"
    # The release's template with the new image; every other parameter keeps its value, and the
    # secrets stay in Secrets Manager. The database is snapshotted by RDS before replacements.
    confirm "Update to $VERSION?" || fail "Stopped."
    run aws cloudformation deploy --stack-name "$stack" --template-file "$tpl" --capabilities CAPABILITY_IAM \
      --no-fail-on-empty-changeset --parameter-overrides "Image=ghcr.io/e20e-tools/ea-hub-selfhost:$VERSION"
  else
    bold "2. Settings"
    local admin="" free=n params=("Image=ghcr.io/e20e-tools/ea-hub-selfhost:$VERSION")
    info "Admin e-mail: empty = create the admin in the browser at <Url>/setup (recommended)."
    ask admin "Admin e-mail" "${EA_HUB_ADMIN_EMAIL:-}"
    [ -n "$admin" ] && params+=("AdminEmail=$admin")
    ask free "Is this account on the AWS Free plan (small database, 1-day backups)? y/n" "n"
    case "$free" in [yY]*) params+=(DbInstanceClass=db.t4g.micro DbBackupRetentionDays=1) ;; esac
    [ "$CHECK" = 1 ] || billable "A VPC with a NAT gateway, an Application Load Balancer and CloudFront (HTTPS)
ECS on Fargate (the app), RDS PostgreSQL 16, EFS (uploads), Secrets Manager
Region $region, stack $stack: 15 to 25 minutes"
    run aws cloudformation deploy --stack-name "$stack" --template-file "$tpl" --capabilities CAPABILITY_IAM \
      --parameter-overrides "${params[@]}"
  fi
  rm -f "$tpl"
  [ "$CHECK" = 1 ] && return
  local url setup
  url=$(aws cloudformation describe-stacks --stack-name "$stack" --query "Stacks[0].Outputs[?OutputKey=='Url'].OutputValue" --output text)
  setup=$(aws cloudformation describe-stacks --stack-name "$stack" --query "Stacks[0].Outputs[?OutputKey=='SetupCode'].OutputValue" --output text)
  ok "E20E-Hub $VERSION is running: $url"
  [ -n "$setup" ] && [ "$setup" != None ] && info "Setup code for the first admin: $setup"
  info "Run this installer again later to update E20E-Hub."
}

# ------------------------------------------------ Azure (Container Apps)
azure_target() {
  use_tools_dir
  bold "1. Azure CLI"
  if have az; then ok "az found"
  elif [ "$CHECK" = 1 ]; then info "would install the Azure CLI into $HOME/.local/azure-cli"
  else
    have python3 || fail "Install the Azure CLI (https://aka.ms/installazurecli), or use Azure Cloud Shell, then run this again."
    info "Installing the Azure CLI into $HOME/.local/azure-cli (from PyPI, a few minutes)"
    python3 -m venv "$HOME/.local/azure-cli" || fail "python3 venv is missing (apt install python3-venv), or install the Azure CLI yourself."
    "$HOME/.local/azure-cli/bin/pip" install -q azure-cli
    ln -sf "$HOME/.local/azure-cli/bin/az" "$TOOLS/az"; ok "az installed"
  fi
  signed_in "az account show" "az login --use-device-code" "Azure"
  # The containerapp commands come from an az extension: installed when needed, without asking.
  export AZURE_EXTENSION_USE_DYNAMIC_INSTALL=yes_without_prompt
  local rg=${EA_HUB_RESOURCE_GROUP:-} name=${EA_HUB_APP_NAME:-eahub}
  [ -n "$rg" ] || ask rg "Resource group" "ea-hub-rg"
  local image="ghcr.io/e20e-tools/ea-hub-selfhost:$VERSION"

  if [ "$UNINSTALL" = 1 ]; then
    az group show -n "$rg" >/dev/null 2>&1 || fail "No resource group $rg (another one: EA_HUB_RESOURCE_GROUP)."
    if [ "$PURGE" = 1 ]; then
      confirm_removal "The resource group $rg and everything in it: the app, its jobs, the PostgreSQL
server with the data, the storage account with the uploads"
      run az group delete -n "$rg" --yes
      [ "$CHECK" = 1 ] || { rm -f "$STATE/azure-$rg.env"; ok "E20E-Hub and its data are removed ($rg)."; }
    else
      confirm_removal "The app $name, its scheduled jobs and their environment $name-env
Kept: the PostgreSQL server (still billed: az postgres flexible-server stop pauses it) and the
storage account with the uploads; installing again in $rg picks them up"
      local job
      for job in $(az containerapp job list -g "$rg" --query "[?starts_with(name, '$name-')].name" -o tsv 2>/dev/null); do
        run az containerapp job delete -n "$job" -g "$rg" --yes -o none
      done
      run az containerapp delete -n "$name" -g "$rg" --yes -o none
      run az containerapp env delete -n "$name-env" -g "$rg" --yes -o none
      [ "$CHECK" = 1 ] || ok "E20E-Hub is removed; the database and the uploads stay in $rg. Delete them too: --uninstall --purge"
    fi
    return
  fi

  if az containerapp show -n "$name" -g "$rg" >/dev/null 2>&1; then
    bold "2. E20E-Hub runs in $rg: updating it"
    # Only the image of the app and of its scheduled jobs: the secrets and the database stay.
    confirm "Update to $VERSION?" || fail "Stopped."
    run az containerapp update -n "$name" -g "$rg" --image "$image" -o none
    local job
    for job in $(az containerapp job list -g "$rg" --query "[?starts_with(name, '$name-')].name" -o tsv 2>/dev/null); do
      run az containerapp job update -n "$job" -g "$rg" --image "$image" -o none
    done
  else
    bold "2. Settings"
    local location admin
    location=$(az group show -n "$rg" --query location -o tsv 2>/dev/null || true)
    [ -n "$location" ] || ask location "Azure region" "westeurope"
    # Installed here before (--uninstall kept the data): the same admin and secrets.
    local was=""
    [ -f "$STATE/azure-$rg.env" ] && was=$(sed -n 's/^ADMIN_EMAIL=//p' "$STATE/azure-$rg.env")
    ask admin "Admin e-mail (the first admin account)" "${EA_HUB_ADMIN_EMAIL:-$was}"
    [ -n "$admin" ] || fail "Azure needs the admin e-mail: give it, or EA_HUB_ADMIN_EMAIL with --yes."
    [ "$CHECK" = 1 ] || billable "Container Apps environment, the E20E-Hub app and 3 scheduled jobs
Azure Database for PostgreSQL Flexible Server 16 (Burstable B1ms)
A storage account with a file share (uploads), Log Analytics
Resource group $rg in $location: about 10 minutes"
    # The secrets are generated here and kept in a file only you can read: the root key must
    # never change, and Azure does not show secure parameters again.
    mkdir -p "$STATE"; chmod 700 "$STATE"
    local keep="$STATE/azure-$rg.env"
    if [ "$CHECK" = 1 ]; then : # nothing is written in check mode
    elif [ ! -f "$keep" ]; then
      ( umask 077
        printf 'ADMIN_EMAIL=%s\nADMIN_PASSWORD=%s\nPOSTGRES_PASSWORD=%s\nENCRYPTION_KEY=%s\nCRON_SECRET=%s\n' \
          "$admin" "$(secret 12)" "$(secret 24)" "$(secret 32)" "$(secret 24)" >"$keep" )
    fi
    # shellcheck disable=SC1090
    [ -f "$keep" ] && . "$keep"
    local tpl; tpl=$(mktemp)
    release_file deploy/cloud/azure/azuredeploy.json "$tpl"
    run az group create -n "$rg" -l "$location" -o none
    run az deployment group create -g "$rg" -n main --template-file "$tpl" -o none -p \
      "image=$image" "adminEmail=$ADMIN_EMAIL" "adminPassword=$ADMIN_PASSWORD" \
      "postgresPassword=$POSTGRES_PASSWORD" "encryptionKey=$ENCRYPTION_KEY" "cronSecret=$CRON_SECRET"
    rm -f "$tpl"
    [ "$CHECK" = 1 ] || info "The admin password and the other secrets are in $keep (only you can read it): keep it."
  fi
  [ "$CHECK" = 1 ] && return
  local url
  url=$(az deployment group show -g "$rg" -n main --query properties.outputs.url.value -o tsv 2>/dev/null || true)
  ok "E20E-Hub $VERSION is running${url:+: $url}"
  info "Run this installer again later to update E20E-Hub."
}

# ------------------------------------------------ Google Cloud (Cloud Run, Terraform)
gcp_target() {
  use_tools_dir
  bold "1. Tools"
  if have gcloud; then ok "gcloud found"
  elif [ "$CHECK" = 1 ]; then info "would install the Google Cloud CLI into $HOME/.local/google-cloud-sdk"
  else
    local os arch; read -r os arch <<<"$(platform)"
    [ "$arch" = amd64 ] && arch=x86_64; [ "$arch" = arm64 ] && arch=arm
    local sum="" tmp
    case "$os-$arch" in
      linux-x86_64) sum=$GCLOUD_SHA256_linux_x86_64 ;; linux-arm) sum=$GCLOUD_SHA256_linux_arm ;;
      darwin-x86_64) sum=$GCLOUD_SHA256_darwin_x86_64 ;; darwin-arm) sum=$GCLOUD_SHA256_darwin_arm ;;
    esac
    tmp=$(mktemp -d)
    info "Installing the Google Cloud CLI $GCLOUD_VERSION into $HOME/.local/google-cloud-sdk (from dl.google.com)"
    fetch_checked "https://dl.google.com/dl/cloudsdk/channels/rapid/downloads/google-cloud-cli-$GCLOUD_VERSION-$os-$arch.tar.gz" \
      "$tmp/gcloud.tar.gz" "$sum" "Google Cloud CLI"
    mkdir -p "$HOME/.local"; tar -xzf "$tmp/gcloud.tar.gz" -C "$HOME/.local"; rm -rf "$tmp"
    ln -sf "$HOME/.local/google-cloud-sdk/bin/gcloud" "$TOOLS/gcloud"; ok "gcloud installed"
  fi
  if have terraform; then ok "terraform found"
  elif [ "$CHECK" = 1 ]; then info "would install terraform $TERRAFORM_VERSION into $TOOLS"
  else
    have unzip || fail "unzip is needed to install terraform: install it (apt install unzip), then run this again."
    local os arch tmp f; read -r os arch <<<"$(platform)"; tmp=$(mktemp -d)
    f="terraform_${TERRAFORM_VERSION}_${os}_${arch}.zip"
    curl -fsSL -o "$tmp/$f" "https://releases.hashicorp.com/terraform/$TERRAFORM_VERSION/$f"
    curl -fsSL -o "$tmp/sums" "https://releases.hashicorp.com/terraform/$TERRAFORM_VERSION/terraform_${TERRAFORM_VERSION}_SHA256SUMS"
    [ "$(sha256_of "$tmp/$f")" = "$(grep " $f\$" "$tmp/sums" | cut -d' ' -f1)" ] || { rm -rf "$tmp"; fail "terraform: the download does not match its checksum."; }
    unzip -q -o "$tmp/$f" terraform -d "$TOOLS"; rm -rf "$tmp"; ok "terraform installed"
  fi
  signed_in "gcloud auth print-access-token" "gcloud auth login --no-launch-browser" "Google Cloud"
  signed_in "gcloud auth application-default print-access-token" "gcloud auth application-default login --no-launch-browser" "Terraform's Google credentials"
  local project=${EA_HUB_PROJECT:-} region=${EA_HUB_REGION:-} name=ea-hub
  [ -n "$project" ] || project=$(gcloud config get-value project 2>/dev/null || true)
  ask project "Google Cloud project" "$project"
  [ -n "$project" ] || fail "A project is needed: give one with EA_HUB_PROJECT."
  [ -n "$region" ] || ask region "Region" "europe-west1"
  # Terraform keeps what it created in this folder: the next run updates from it.
  local work="$STATE/gcp-$project"
  mkdir -p "$work"; chmod 700 "$STATE"
  release_file deploy/cloud/gcp/main.tf "$work/main.tf"
  local vars=(-var "project=$project" -var "region=$region" -var "image_tag=$VERSION")
  if [ "$UNINSTALL" = 1 ]; then
    local g=(--project "$project" --quiet)
    if [ "$PURGE" = 1 ]; then
      [ -f "$work/terraform.tfstate" ] ||
        fail "Deleting the data needs the Terraform folder of the installation ($work), on the computer that installed it."
      confirm_removal "Everything Terraform created in $project: Cloud Run, the scheduled jobs, the Cloud SQL
database with the data, the uploads bucket ($project-$name-uploads), the secrets"
      # The database is protected against deletion, and a bucket with files is not deleted.
      run gcloud sql instances patch "$name-sql" --no-deletion-protection "${g[@]}"
      run gcloud storage rm -r "gs://$project-$name-uploads/**" "${g[@]}" || true
      run terraform -chdir="$work" init -input=false >/dev/null
      run terraform -chdir="$work" destroy -input=false -auto-approve "${vars[@]}"
      [ "$CHECK" = 1 ] || { rm -rf "$work"; ok "E20E-Hub and its data are removed from $project."; }
    else
      gcloud run services describe "$name" --region "$region" --project "$project" >/dev/null 2>&1 ||
        fail "E20E-Hub does not run in $project ($region)."
      confirm_removal "The Cloud Run service $name and its scheduled jobs
Kept: the Cloud SQL database (still billed), the uploads bucket and the secrets; installing again picks them up"
      local job
      for job in $(gcloud scheduler jobs list --location "$region" "${g[@]}" --format='value(ID)' 2>/dev/null | grep "^$name-"); do
        run gcloud scheduler jobs delete "$job" --location "$region" "${g[@]}"
      done
      run gcloud run services delete "$name" --region "$region" "${g[@]}"
      [ "$CHECK" = 1 ] || ok "E20E-Hub is removed; the database and the uploads stay in $project. Delete them too: --uninstall --purge"
    fi
    return
  fi
  if [ -f "$work/terraform.tfstate" ]; then
    bold "2. E20E-Hub runs in $project ($region): updating it"
    confirm "Update to $VERSION?" || fail "Stopped."
    # terraform.tfvars in that folder keeps the first run's answers (the admin e-mail).
  elif gcloud run services describe "$name" --region "$region" --project "$project" >/dev/null 2>&1; then
    # Installed from another computer (its Terraform folder is not here): only the image moves.
    bold "2. E20E-Hub runs in $project ($region), installed from elsewhere: updating its image"
    confirm "Update to $VERSION?" || fail "Stopped."
    local cur; cur=$(gcloud run services describe "$name" --region "$region" --project "$project" --format='value(spec.template.spec.containers[0].image)')
    run gcloud run services update "$name" --region "$region" --project "$project" --image "${cur%:*}:$VERSION" --quiet
    [ "$CHECK" = 1 ] || ok "E20E-Hub $VERSION is running. Keep updating from the computer that has $work, or from here."
    return
  else
    bold "2. Settings"
    local admin; ask admin "Admin e-mail (the first admin account)" "${EA_HUB_ADMIN_EMAIL:-}"
    [ -n "$admin" ] || fail "Google Cloud needs the admin e-mail: give it, or EA_HUB_ADMIN_EMAIL with --yes."
    [ "$CHECK" = 1 ] || printf 'admin_email = "%s"\n' "$admin" >"$work/terraform.tfvars"
    [ "$CHECK" = 1 ] && vars+=(-var "admin_email=$admin")
    [ "$CHECK" = 1 ] || billable "Cloud Run (the app), Cloud SQL PostgreSQL 16 (db-custom-1-3840)
A Cloud Storage bucket (uploads), Secret Manager, Cloud Scheduler, an Artifact Registry mirror
Project $project, region $region: about 15 minutes"
  fi
  run terraform -chdir="$work" init -input=false -upgrade >/dev/null
  run terraform -chdir="$work" apply -input=false -auto-approve "${vars[@]}"
  [ "$CHECK" = 1 ] && return
  ok "E20E-Hub $VERSION is running: $(terraform -chdir="$work" output -raw url)"
  info "First admin password: terraform -chdir=$work output -raw admin_password"
  info "Keep $work: Terraform updates E20E-Hub from it. Run this installer again later to update."
}

case "$TARGET" in
  docker) docker_target ;;
  kubernetes|rancher|openshift) kubernetes_target ;;
  aws) aws_target ;;
  azure) azure_target ;;
  gcp) gcp_target ;;
esac
