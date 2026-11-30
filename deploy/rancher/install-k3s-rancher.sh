#!/usr/bin/env bash
# One server, Rancher's supported setup: K3s on the host, Rancher installed into it with Helm,
# and EA-Hub next to it on its own host name. Both share ports 80/443 through K3s's Traefik,
# with HTTPS certificates from Let's Encrypt (cert-manager).
#
#   curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/rancher/install-k3s-rancher.sh -o install.sh
#   sudo bash install.sh --email you@example.com
#
# Options:
#   --email ADDRESS        Let's Encrypt notices and the first EA-Hub admin (required)
#   --ip ADDRESS           the server's public IP (found by itself otherwise)
#   --rancher-host NAME    default rancher.<ip-with-dashes>.sslip.io
#   --ea-hub-host NAME     default ea-hub.<ip-with-dashes>.sslip.io
#   --ea-hub-version X.Y.Z default: the newest release
#   --no-ea-hub            Rancher only (install EA-Hub later from Rancher's Apps)
#   --self-signed          no Let's Encrypt (closed networks, tests): Rancher's own certificates
#   --yes                  do not ask before stopping a Rancher container that holds port 80/443
#
# For tests (CI): EA_HUB_CHART (a chart folder instead of the published one), EA_HUB_IMAGE_TAR
# (an image to load into K3s), EA_HUB_HELM_ARGS (more helm arguments, e.g. the image).
#
# A Rancher started earlier with `docker run` is stopped (not removed): its built-in cluster
# cannot run EA-Hub (no storage, no Ingress controller). Start it again with `docker start <name>`
# after `systemctl stop k3s` if you ever need it.
set -euo pipefail

EMAIL="" IP="" RANCHER_HOST="" EAHUB_HOST="" EAHUB_VERSION="" WITH_EAHUB=1 SELF_SIGNED=0 YES=0
while [ $# -gt 0 ]; do
  case "$1" in
    --email) EMAIL=${2:?}; shift 2 ;;
    --ip) IP=${2:?}; shift 2 ;;
    --rancher-host) RANCHER_HOST=${2:?}; shift 2 ;;
    --ea-hub-host) EAHUB_HOST=${2:?}; shift 2 ;;
    --ea-hub-version) EAHUB_VERSION=${2:?}; shift 2 ;;
    --no-ea-hub) WITH_EAHUB=0; shift ;;
    --self-signed) SELF_SIGNED=1; shift ;;
    --yes) YES=1; shift ;;
    -h|--help) sed -n '2,24p' "$0"; exit 0 ;;
    *) echo "unknown option: $1 (see --help)" >&2; exit 2 ;;
  esac
done

bold() { printf '\n\033[1m%s\033[0m\n' "$*"; }
info() { printf '  %s\n' "$*"; }
die() { printf '\033[31m  %s\033[0m\n' "$*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "run it as root: sudo bash install.sh …"
[ -n "$EMAIL" ] || die "--email is required (Let's Encrypt notices and the first EA-Hub admin)"
[[ "$EMAIL" == *@*.* ]] || die "--email does not look like an e-mail address"
command -v curl >/dev/null || die "curl is needed"
export PATH=$PATH:/usr/local/bin

if [ -z "$IP" ]; then
  IP=$(curl -fsS4 --max-time 10 https://api.ipify.org 2>/dev/null || true)
  [ -n "$IP" ] || IP=$(hostname -I | awk '{print $1}')
fi
[[ "$IP" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "could not find the server's IP: pass --ip"
DASHED=${IP//./-}
RANCHER_HOST=${RANCHER_HOST:-rancher.$DASHED.sslip.io}
EAHUB_HOST=${EAHUB_HOST:-ea-hub.$DASHED.sslip.io}

bold "EA-Hub on K3s with Rancher"
info "Rancher: https://$RANCHER_HOST"
[ "$WITH_EAHUB" = 1 ] && info "EA-Hub:  https://$EAHUB_HOST"

bold "1. Ports 80 and 443"
if command -v docker >/dev/null 2>&1; then
  holders=$(docker ps --format '{{.Names}} {{.Image}} {{.Ports}}' | grep -E ':(80|443)->' || true)
  if [ -n "$holders" ]; then
    echo "$holders" | sed 's/^/  in use: /'
    if echo "$holders" | grep -vq 'rancher/rancher'; then
      die "ports 80/443 are used by a container that is not Rancher: stop it first (for EA-Hub with Docker Compose: docker compose down in its folder)"
    fi
    if [ "$YES" = 0 ]; then
      read -r -p "  Stop this Rancher container (it is kept, not removed)? [y/N] " a </dev/tty || a=n
      [[ "$a" =~ ^[Yy]$ ]] || die "stopped: nothing changed"
    fi
    for c in $(echo "$holders" | awk '{print $1}'); do
      docker update --restart=no "$c" >/dev/null && docker stop "$c" >/dev/null && info "stopped $c (start it again: docker start $c)"
    done
  fi
fi
if ss -ltn 2>/dev/null | awk '{print $4}' | grep -Eq '(^|:)(80|443)$' && ! systemctl is-active -q k3s 2>/dev/null; then
  ss -ltnp | grep -E ':(80|443) ' | sed 's/^/  in use: /'
  die "ports 80/443 are still in use: stop that program first"
fi
info "free"

bold "2. Helm and the Rancher chart"
if ! command -v helm >/dev/null 2>&1; then
  curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash >/dev/null
fi
helm version --short
helm repo add rancher-stable https://releases.rancher.com/server-charts/stable --force-update >/dev/null
helm repo add jetstack https://charts.jetstack.io --force-update >/dev/null
helm repo update >/dev/null
RANCHER_CHART=$(helm show chart rancher-stable/rancher)
RANCHER_VERSION=$(awk '/^version:/{print $2}' <<<"$RANCHER_CHART")
# Rancher states the Kubernetes versions it supports ("< 1.37.0-0"): K3s follows it, since
# K3s's own newest release is often ahead of Rancher.
MAX_MINOR=$(awk -F'[<.]' '/^kubeVersion:/{gsub(/ /,""); for(i=1;i<=NF;i++) if($i ~ /^1$/){print $(i+1)-1; exit}}' <<<"$RANCHER_CHART")
[[ "$MAX_MINOR" =~ ^[0-9]+$ ]] || MAX_MINOR=""
info "Rancher $RANCHER_VERSION supports Kubernetes ${MAX_MINOR:+up to 1.$MAX_MINOR}"

bold "3. K3s (Kubernetes, with Traefik and local-path storage)"
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
  # K3s's pod and service networks must pass the firewall (prepare-server.sh turns ufw on).
  ufw allow from 10.42.0.0/16 to any >/dev/null
  ufw allow from 10.43.0.0/16 to any >/dev/null
  ufw allow 80/tcp >/dev/null && ufw allow 443/tcp >/dev/null
  info "firewall: K3s networks and ports 80/443 allowed"
fi
if ! command -v k3s >/dev/null 2>&1; then
  channel=${MAX_MINOR:+v1.$MAX_MINOR}
  curl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=${channel:-stable} sh -s - --write-kubeconfig-mode 600 >/dev/null
fi
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
for _ in $(seq 1 60); do kubectl get nodes 2>/dev/null | grep -q ' Ready' && break; sleep 5; done
kubectl get nodes -o wide | sed 's/^/  /'
for _ in $(seq 1 60); do kubectl -n kube-system get deploy traefik >/dev/null 2>&1 && break; sleep 5; done
kubectl -n kube-system rollout status deploy/traefik --timeout=5m >/dev/null
kubectl get storageclass | sed 's/^/  /'

bold "4. cert-manager"
helm upgrade --install cert-manager jetstack/cert-manager -n cert-manager --create-namespace \
  --set crds.enabled=true --wait --timeout 10m >/dev/null
if [ "$SELF_SIGNED" = 1 ]; then
  ISSUER=ea-hub-selfsigned
  kubectl apply -f - >/dev/null <<YAML
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata: { name: $ISSUER }
spec: { selfSigned: {} }
YAML
else
  ISSUER=letsencrypt
  kubectl apply -f - >/dev/null <<YAML
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata: { name: $ISSUER }
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: $EMAIL
    privateKeySecretRef: { name: letsencrypt-account }
    solvers:
      - http01: { ingress: { ingressClassName: traefik } }
YAML
fi
info "issuer: $ISSUER"

bold "5. Rancher $RANCHER_VERSION"
BOOTSTRAP=$(kubectl -n cattle-system get secret bootstrap-secret -o jsonpath='{.data.bootstrapPassword}' 2>/dev/null | base64 -d || true)
[ -n "$BOOTSTRAP" ] || BOOTSTRAP=$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 20)
tls=(--set ingress.tls.source=rancher)
[ "$SELF_SIGNED" = 1 ] || tls=(--set ingress.tls.source=letsEncrypt --set letsEncrypt.email="$EMAIL" --set letsEncrypt.ingress.class=traefik)
helm upgrade --install rancher rancher-stable/rancher -n cattle-system --create-namespace \
  --set hostname="$RANCHER_HOST" --set replicas=1 --set bootstrapPassword="$BOOTSTRAP" \
  --set ingress.ingressClassName=traefik "${tls[@]}" --wait --timeout 15m >/dev/null
kubectl -n cattle-system rollout status deploy/rancher --timeout=15m >/dev/null
info "ready"

if [ "$WITH_EAHUB" = 1 ]; then
  bold "6. EA-Hub"
  ver=()
  [ -n "$EAHUB_VERSION" ] && ver=(--version "$EAHUB_VERSION")
  if [ -n "${EA_HUB_IMAGE_TAR:-}" ]; then k3s ctr images import "$EA_HUB_IMAGE_TAR" >/dev/null; fi
  read -r -a extra <<<"${EA_HUB_HELM_ARGS:-}"
  helm upgrade --install ea-hub "${EA_HUB_CHART:-oci://ghcr.io/e20e-tools/charts/ea-hub}" "${ver[@]}" -n ea-hub --create-namespace "${extra[@]}" \
    --set appUrl="https://$EAHUB_HOST" \
    --set ingress.enabled=true --set ingress.className=traefik --set ingress.host="$EAHUB_HOST" \
    --set ingress.tls=true --set-string "ingress.annotations.cert-manager\.io/cluster-issuer=$ISSUER" \
    --set admin.email="$EMAIL" --wait --timeout 15m >/dev/null || {
    kubectl -n ea-hub get pods,pvc -o wide | sed 's/^/  /'
    kubectl -n ea-hub get events --sort-by=.lastTimestamp | tail -n 25 | sed 's/^/  /'
    die "EA-Hub did not start: the pods and events are above (logs: kubectl -n ea-hub logs deploy/ea-hub -c migrate)"
  }
  info "ready: $(helm -n ea-hub list -o json | sed -E 's/.*"chart":"([^"]+)".*/\1/')"
fi

bold "Done"
info "Rancher:  https://$RANCHER_HOST"
info "          first sign-in: user admin, password below; Rancher then asks for a new one"
info "          $BOOTSTRAP"
if [ "$WITH_EAHUB" = 1 ]; then
  info "EA-Hub:   https://$EAHUB_HOST/admin   ($EMAIL)"
  info "          password: kubectl -n ea-hub get secret ea-hub -o jsonpath='{.data.admin-password}' | base64 -d; echo"
fi
[ "$SELF_SIGNED" = 1 ] || info "The HTTPS certificates take a minute or two to arrive (Let's Encrypt)."
info "kubectl on this server: export KUBECONFIG=/etc/rancher/k3s/k3s.yaml"
