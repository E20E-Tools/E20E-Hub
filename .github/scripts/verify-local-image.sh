#!/usr/bin/env bash
set -euo pipefail

mode=${1:?request or wait required}
kind=${2:?image kind required}
digest=${3:?image digest required}

case "$GITHUB_REPOSITORY" in E20E-Tools/Radari|E20E-Tools/E20E-Hub) ;; *) exit 2 ;; esac
case "$kind" in app|operator|bundle) ;; *) exit 2 ;; esac
[[ "$digest" =~ ^sha256:[a-f0-9]{64}$ && "$GITHUB_RUN_ID" =~ ^[0-9]+$ && "$GITHUB_RUN_ATTEMPT" =~ ^[0-9]+$ ]]
suffix="$GITHUB_RUN_ID/$GITHUB_RUN_ATTEMPT/$kind"
repo="repos/$GITHUB_REPOSITORY"
run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
if [[ "$mode" == request ]]; then
  gh api --method POST "$repo/statuses/$GITHUB_SHA" --silent \
    -f context="e20e/image-request/$suffix" -f description="$digest" -f state=pending -f target_url="$run_url"
  exit
fi
[[ "$mode" == wait ]]
for ((poll=0; poll<105; poll++)); do
  if response=$(gh api "$repo/commits/$GITHUB_SHA/statuses?per_page=100"); then
    result=$(jq -r --arg context "e20e/image-gate/$suffix" --arg digest "$digest" '
      first(.[] | select(.context==$context and .description==$digest and .creator.login=="e20etools") |
        select(.state=="failure" or (.state=="success" and (.target_url|test("^https://github[.]com/E20E-Tools/fleet-ci/actions/runs/[0-9]+$")))) |
        [.state,.target_url] | @tsv) // empty' <<<"$response")
    if [[ -n "$result" ]]; then
      IFS=$'\t' read -r state audit_url <<<"$result"
      printf '%s %s · %s · %s\n' "$kind" "$digest" "$state" "$audit_url" >>"$GITHUB_STEP_SUMMARY"
      if [[ "$state" == success ]]; then exit 0; fi
      echo "::error::Local image gate rejected $kind."
      exit 1
    fi
  fi
  sleep 20
done
echo "::error::Local image approval did not arrive for $kind."
exit 1
