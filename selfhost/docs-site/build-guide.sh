#!/usr/bin/env bash
# Builds docs/en/E20E-Hub-Deployment-Guide.pdf and .docx from the English guides, in the docs
# site's order. Rebuilds only when the guides changed (their checksum is kept next to them),
# so the binary files never change for nothing. CI runs it on main and opens a pull request
# with the result (.github/workflows/docs.yml).
#
#   selfhost/docs-site/build-guide.sh            only if the guides changed
#   selfhost/docs-site/build-guide.sh --force    always
#
# Needs pandoc 3 and WeasyPrint (pip install weasyprint).
set -euo pipefail
cd "$(dirname "$0")/../.."

files=(
  docs/en/README.md
  docs/en/platforms.md
  docs/en/install.md
  docs/en/deploy-docker.md
  docs/en/deploy-kubernetes.md
  docs/en/deploy-kubernetes-local.md
  docs/en/deploy-openshift.md
  docs/en/deploy-rancher.md
  docs/en/deploy-aws-ecs-fargate.md
  docs/en/deploy-azure-container-apps.md
  docs/en/deploy-google-cloud-run.md
  docs/en/backup.md
  docs/en/updating.md
  docs/en/single-sign-on.md
  docs/en/troubleshooting.md
  docs/en/architecture.md
)
sum=$(cat "${files[@]}" selfhost/docs-site/build-guide.sh selfhost/docs-site/guide.css | sha256sum | cut -d' ' -f1)
if [ "${1:-}" != --force ] && [ "$(cat docs/en/.guide-source 2>/dev/null)" = "$sum" ]; then
  echo "guide up to date"
  exit 0
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
common=(--from gfm --toc --toc-depth=2 --resource-path=docs/en
  --metadata "title=E20E-Hub self-host: deployment guide"
  --metadata "subtitle=Docker, Kubernetes, OpenShift, Rancher, AWS, Azure and Google Cloud")
pandoc "${common[@]}" -o docs/en/E20E-Hub-Deployment-Guide.docx "${files[@]}"
pandoc "${common[@]}" --standalone --embed-resources --css selfhost/docs-site/guide.css \
  -o "$work/guide.html" "${files[@]}"
weasyprint "$work/guide.html" docs/en/E20E-Hub-Deployment-Guide.pdf
echo "$sum" > docs/en/.guide-source
ls -l docs/en/E20E-Hub-Deployment-Guide.*
