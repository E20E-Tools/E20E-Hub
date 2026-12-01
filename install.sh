#!/usr/bin/env bash
# EA-Hub installer: one command for every place EA-Hub runs. It checks (and installs) what is
# needed, asks only what that platform needs, installs EA-Hub, and on a later run finds the
# installation and updates it instead.
#
#   Own server (Docker):   curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/install.sh | sudo bash
#   Kubernetes / Rancher:  curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/install.sh | bash -s -- --target kubernetes
#   OpenShift:             curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/install.sh | bash -s -- --target openshift
#
# Options:
#   --target T        docker | kubernetes | rancher | openshift (asked when not given)
#   --address A       the site's domain (or the server's IP on Docker)
#   --namespace N     Kubernetes namespace (default ea-hub)
#   --release R       Helm release name (default ea-hub)
#   --version V       a release such as 1.6.4 (default: the newest)
#   --dir D           Docker: the installation folder (default /opt/ea-hub)
#   --from F          install from a downloaded copy of this repository (a git clone or the
#                     offline bundle) instead of downloading the release
#   --set K=V         Helm: an extra chart value (repeatable), e.g. --set storage.size=20Gi
#   --no-firewall     Docker: leave the server's firewall as it is
#   --yes, -y         no questions: the defaults and the options above
#   --check           show what would happen, change nothing
#   -h, --help        this help
#
# Every answer can also come from the environment: EA_HUB_TARGET, EA_HUB_ADDRESS,
# EA_HUB_NAMESPACE, EA_HUB_RELEASE, EA_HUB_VERSION, EA_HUB_DIR, EA_HUB_YES=1.
set -euo pipefail

REPO=E20E-Tools/ea-hub-selfhost
CHART=oci://ghcr.io/e20e-tools/charts/ea-hub
HELM_VERSION=v3.22.1    # installed into ~/.local/bin when helm is missing
KUBECTL_VERSION=v1.37.3 # same for kubectl

TARGET=${EA_HUB_TARGET:-}
ADDRESS=${EA_HUB_ADDRESS:-}
NAMESPACE=${EA_HUB_NAMESPACE:-}
RELEASE=${EA_HUB_RELEASE:-ea-hub}
VERSION=${EA_HUB_VERSION:-}
DIR=${EA_HUB_DIR:-/opt/ea-hub}
YES=${EA_HUB_YES:-0}
FROM=${EA_HUB_FROM:-}
CHECK=0
NO_FIREWALL=0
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
    --set) EXTRA+=(--set "${2:?--set needs key=value}"); shift ;;
    --no-firewall) NO_FIREWALL=1 ;;
    --yes|-y) YES=1 ;;
    --check) CHECK=1 ;;
    -h|--help) sed -n '2,26p' "$0" 2>/dev/null | sed 's/^# \{0,1\}//' || true; exit 0 ;;
    *) fail "Unknown option: $1 (see --help)" ;;
  esac
  shift
done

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
run() { # run a command, or only show it with --check
  if [ "$CHECK" = 1 ]; then info "would run: $*"; else "$@"; fi
}
have() { command -v "$1" >/dev/null 2>&1; }

printf '\033[1mEA-Hub installer\033[0m\n'
[ "$CHECK" = 1 ] && info "Check mode: nothing will be changed."
have curl || fail "curl is needed: install it (apt install curl, dnf install curl), then run this again."

# ---------------------------------------------------------------- which release
newest_release() {
  curl -fsSL -m 20 "https://api.github.com/repos/$REPO/releases/latest" 2>/dev/null |
    sed -n 's/.*"tag_name": *"v\{0,1\}\([0-9][0-9.]*\)".*/\1/p' | head -n 1
}
if [ -n "$FROM" ]; then
  FROM=$(cd "$FROM" && pwd) || fail "--from: no such folder"
  [ -f "$FROM/deploy/helm/ea-hub/Chart.yaml" ] || fail "--from $FROM is not a copy of EA-Hub self-host."
  VERSION=$(sed -n 's/^version: *//p' "$FROM/deploy/helm/ea-hub/Chart.yaml")
  info "EA-Hub $VERSION from $FROM"
else
  if [ -z "$VERSION" ]; then
    VERSION=$(newest_release)
    [ -n "$VERSION" ] || fail "Could not read the newest release from GitHub: give one with --version 1.6.4."
  fi
  VERSION=${VERSION#v}
  info "EA-Hub $VERSION"
fi
TAG=v$VERSION

# ---------------------------------------------------------------- where
if [ -z "$TARGET" ]; then
  # A guess for the default: a reachable cluster, else this server.
  guess=docker
  if have kubectl && kubectl version --request-timeout=5s >/dev/null 2>&1; then guess=kubernetes; fi
  if [ "$YES" = 1 ]; then TARGET=$guess
  else
    bold "Where should EA-Hub run?"
    info "1) docker      this server (Docker Compose, HTTPS included)"
    info "2) kubernetes  the cluster kubectl points to (also Rancher clusters)"
    info "3) openshift   an OpenShift / OKD cluster"
    info "Cloud services (AWS, Azure, Google Cloud): see the README for now."
    ask TARGET "Choice" "$guess"
  fi
fi
case "$TARGET" in
  1|docker|compose|server) TARGET=docker ;;
  2|kubernetes|k8s|helm) TARGET=kubernetes ;;
  rancher) TARGET=rancher ;;
  3|openshift|okd) TARGET=openshift ;;
  aws|azure|gcp|google) fail "$TARGET: not in this installer yet. Follow the README section for it." ;;
  *) fail "Unknown target: $TARGET (docker, kubernetes, rancher or openshift)" ;;
esac

# ================================================================ Docker (own server)
docker_target() {
  as_root() {
    if [ "$(id -u)" -eq 0 ]; then "$@"
    elif have sudo; then sudo -E "$@"
    else fail "Run as root: curl … | sudo bash"; fi
  }
  # Already installed: update it (backup first, back to the previous version if it fails).
  if [ -f "$DIR/.env" ] && [ -f "$DIR/update.sh" ]; then
    bold "EA-Hub is installed in $DIR: updating it"
    if [ -n "$FROM" ]; then
      info "Installed from a local copy: update it with $DIR/update.sh (or the offline bundle's steps)."
      return
    fi
    if [ "$CHECK" = 1 ]; then as_root bash "$DIR/update.sh" --check; return; fi
    as_root bash "$DIR/update.sh" --yes --version "$TAG"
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
  # then the setup wizard (address, database password) starts EA-Hub.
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

kubernetes_target() {
  # The published chart of this release, or the chart of a local copy (--from).
  local CHART_REF
  if [ -n "$FROM" ]; then CHART_REF=("$FROM/deploy/helm/ea-hub"); else CHART_REF=("$CHART" --version "$VERSION"); fi
  bold "1. Tools"
  case ":$PATH:" in *":$TOOLS:"*) ;; *) PATH="$TOOLS:$PATH" ;; esac
  local t
  for t in kubectl helm; do
    if have "$t"; then ok "$t found"
    elif [ "$CHECK" = 1 ]; then info "would install $t into $TOOLS"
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

  if [ -z "$NAMESPACE" ]; then ask NAMESPACE "Namespace" "ea-hub"; fi
  local full
  case "$RELEASE" in *ea-hub*) full=$RELEASE ;; *) full=$RELEASE-ea-hub ;; esac

  # ------------------------------------------------ already installed: update it
  if helm status "$RELEASE" -n "$NAMESPACE" >/dev/null 2>&1; then
    bold "3. EA-Hub is installed (release $RELEASE in $NAMESPACE): updating it"
    # Installs owned by the operator or by GitOps are updated there, not here.
    if kubectl get eahubs.ea-hub.e20e-tools.github.io -n "$NAMESPACE" -o name 2>/dev/null | grep -q .; then
      fail "The EA-Hub operator manages this installation: update it in OperatorHub (or change the EAHub resource)."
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
    [ "$CHECK" = 1 ] || ok "EA-Hub $VERSION is running."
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
    info "Empty: no ingress; open it with kubectl port-forward."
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
      url="http://localhost:8080"
    fi
  fi
  sets+=(--set "appUrl=$url")
  if ! kubectl get storageclass -o jsonpath='{range .items[*]}{.metadata.annotations.storageclass\.kubernetes\.io/is-default-class}{"\n"}{end}' 2>/dev/null | grep -q true; then
    warn "No default StorageClass: the volumes may stay Pending. Set one, or add --set storage.storageClass=… with helm later."
  fi

  bold "4. Install"
  info "Release $RELEASE, namespace $NAMESPACE, chart $VERSION, address $url"
  confirm "Install EA-Hub now?" || fail "Stopped."
  run helm upgrade --install "$RELEASE" "${CHART_REF[@]}" -n "$NAMESPACE" --create-namespace \
    "${sets[@]}" ${EXTRA[@]+"${EXTRA[@]}"} --wait --timeout 20m
  [ "$CHECK" = 1 ] && return
  ok "EA-Hub is running: $url"
  local code
  code=$(kubectl -n "$NAMESPACE" exec "deploy/$full" -c app -- node selfhost/scripts/setup-code.mjs 2>/dev/null || true)
  echo
  printf '\033[1mCreate the admin account: open %s/setup\033[0m\n' "$url"
  info "Setup code: ${code:-kubectl -n $NAMESPACE exec deploy/$full -c app -- node selfhost/scripts/setup-code.mjs}"
  [ -n "$ADDRESS" ] || info "Open it first with: kubectl -n $NAMESPACE port-forward svc/$full 8080:80"
  info "Run this installer again later to update EA-Hub."
}

case "$TARGET" in
  docker) docker_target ;;
  kubernetes|rancher|openshift) kubernetes_target ;;
esac
