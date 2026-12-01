#!/usr/bin/env bash
# deploy/install.sh's cloud paths (AWS, Azure, Google Cloud) against stand-in CLIs that record their
# arguments: a first run creates, a second run updates (and keeps every secret). Nothing is
# created in any cloud.   bash selfhost/ci/test-installer-cloud.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
root=$PWD
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
mkdir -p "$t/bin" "$t/state" "$t/home"
log="$t/calls.log"
# The system's commands only (no real aws, az, gcloud or terraform), plus curl's folder.
sys=/usr/bin:/bin
c=$(command -v curl)
case ":$sys:" in *":${c%/*}:"*) ;; *) sys="$sys:${c%/*}" ;; esac

# ---- stand-in CLIs: each call is logged; a few answers depend on what was "created"
cat >"$t/bin/aws" <<'EOF'
#!/usr/bin/env bash
echo "aws $*" >>"$CALLS"
case "$*" in
  "sts get-caller-identity"*) echo '{"Account":"1"}' ;;
  "configure get region"*) echo eu-central-1 ;;
  "cloudformation describe-stacks"*StackStatus*) [ -f "$STUB/aws-stack" ] && echo CREATE_COMPLETE || exit 255 ;;
  "cloudformation describe-stacks"*Url*) echo https://d1.cloudfront.net/admin ;;
  "cloudformation describe-stacks"*SetupCode*) echo "aws ecs execute-command …" ;;
  "cloudformation deploy"*) touch "$STUB/aws-stack" ;;
esac
EOF
cat >"$t/bin/az" <<'EOF'
#!/usr/bin/env bash
echo "az $*" >>"$CALLS"
case "$*" in
  "account show"*) echo '{}' ;;
  "containerapp show"*) [ -f "$STUB/az-app" ] || exit 3 ;;
  "containerapp job list"*) printf 'eahub-newsletter\neahub-daily-cleanup\n' ;;
  "group show"*) exit 3 ;;
  "deployment group create"*) touch "$STUB/az-app" ;;
  "deployment group show"*) echo https://eahub.azurecontainerapps.io ;;
esac
EOF
cat >"$t/bin/gcloud" <<'EOF'
#!/usr/bin/env bash
echo "gcloud $*" >>"$CALLS"
case "$*" in
  "auth print-access-token"*|"auth application-default print-access-token"*) echo token ;;
  "config get-value project"*) echo my-project ;;
  "run services describe"*) exit 1 ;;
esac
EOF
cat >"$t/bin/terraform" <<'EOF'
#!/usr/bin/env bash
echo "terraform $*" >>"$CALLS"
case "$*" in
  *" apply "*) dir=${1#-chdir=}; echo '{}' >"$dir/terraform.tfstate" ;;
  *"output -raw url"*) echo https://ea-hub.run.app/admin ;;
esac
EOF
chmod +x "$t/bin/"*

run() { # run <target> [env…] — the installer with the stand-ins, no questions
  local target=$1; shift
  env -i PATH="$t/bin:$sys" HOME="$t/home" CALLS="$log" STUB="$t/state" \
    EA_HUB_STATE_DIR="$t/home/.ea-hub" EA_HUB_TOOLS_DIR="$t/bin" "$@" \
    bash "$root/deploy/install.sh" --yes --target "$target" --from "$root" </dev/null
}
check() { grep -q -- "$1" "$log" || { echo "FAIL: no call matching: $1"; echo "--- calls:"; cat "$log"; exit 1; }; }
version=$(sed -n 's/^version: *//p' deploy/helm/ea-hub/Chart.yaml)
image="ghcr.io/e20e-tools/ea-hub-selfhost:$version"

echo "== AWS: create, then update"
run aws EA_HUB_ADMIN_EMAIL=admin@example.com >"$t/out" 2>&1 || { cat "$t/out"; exit 1; }
check "cloudformation deploy --stack-name ea-hub .*--parameter-overrides Image=$image AdminEmail=admin@example.com"
grep -q "This creates billable resources" "$t/out"
: >"$log"
run aws >"$t/out" 2>&1 || { cat "$t/out"; exit 1; }
grep -q "EA-Hub runs in the stack ea-hub" "$t/out"
check "cloudformation deploy --stack-name ea-hub .*--no-fail-on-empty-changeset --parameter-overrides Image=$image\$"
! grep -q "billable" "$t/out"

echo "== Azure: create, then update (the secrets are kept)"
: >"$log"
run azure EA_HUB_ADMIN_EMAIL=admin@example.com >"$t/out" 2>&1 || { cat "$t/out"; exit 1; }
check "deployment group create -g ea-hub-rg -n main .* image=$image adminEmail=admin@example.com"
keep="$t/home/.ea-hub/azure-ea-hub-rg.env"
if [ "$(uname -s)" = Linux ] && [ "$(stat -c %a "$keep")" != 600 ]; then echo "FAIL: $keep is not private"; exit 1; fi
sum=$(sha256sum "$keep")
: >"$log"
run azure >"$t/out" 2>&1 || { cat "$t/out"; exit 1; }
grep -q "EA-Hub runs in ea-hub-rg: updating it" "$t/out"
check "containerapp update -n eahub -g ea-hub-rg --image $image"
check "containerapp job update -n eahub-newsletter -g ea-hub-rg --image $image"
! grep -q "deployment group create" "$log"
[ "$(sha256sum "$keep")" = "$sum" ] || { echo "FAIL: the Azure secrets changed"; exit 1; }

echo "== Google Cloud: create, then update"
: >"$log"
run gcp EA_HUB_ADMIN_EMAIL=admin@example.com >"$t/out" 2>&1 || { cat "$t/out"; exit 1; }
check "terraform -chdir=.*gcp-my-project apply -input=false -auto-approve -var project=my-project -var region=europe-west1 -var image_tag=$version"
grep -q 'admin_email = "admin@example.com"' "$t/home/.ea-hub/gcp-my-project/terraform.tfvars"
: >"$log"
run gcp >"$t/out" 2>&1 || { cat "$t/out"; exit 1; }
grep -q "EA-Hub runs in my-project (europe-west1): updating it" "$t/out"
check "apply -input=false -auto-approve -var project=my-project -var region=europe-west1 -var image_tag=$version"

echo "== Not signed in: stops with the provider's sign-in command"
printf '#!/usr/bin/env bash\nexit 1\n' >"$t/bin/aws"
if run aws >"$t/out" 2>&1; then echo "FAIL: should stop"; exit 1; fi
grep -q "AWS: not signed in. Run: aws configure" "$t/out"

echo "All cloud installer checks passed."
