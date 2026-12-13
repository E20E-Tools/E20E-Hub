#!/usr/bin/env bash
# Makes the GitHub CLI available to later steps. GitHub-hosted runners ship it; the
# self-hosted runners do not, so download a pinned release and check its checksum.
set -euo pipefail

if command -v gh >/dev/null 2>&1; then
  gh --version | head -n 1
  exit 0
fi

version=2.107.0
case "$(uname -m)" in
  x86_64) arch=amd64; sum=3ff57ee1d323cf8ccb836f8fa4e59b9490aec0ebf596478e90f2ddd796bbb270 ;;
  aarch64) arch=arm64; sum=2aa49071b5cc4665ae6f3af7d513f874fa9a648daf0aa4107f0630444ffbca1f ;;
  *) echo "Unsupported architecture: $(uname -m)" >&2; exit 1 ;;
esac

name="gh_${version}_linux_${arch}"
dir="$(mktemp -d "${RUNNER_TEMP:?}/gh.XXXXXX")"
curl --fail --silent --show-error --location --retry 3 -o "$dir/$name.tar.gz" \
  "https://github.com/cli/cli/releases/download/v${version}/${name}.tar.gz"
echo "${sum}  $dir/$name.tar.gz" | sha256sum --check --quiet
tar -xzf "$dir/$name.tar.gz" -C "$dir"
echo "$dir/$name/bin" >> "${GITHUB_PATH:?}"
echo "Installed gh ${version}."
