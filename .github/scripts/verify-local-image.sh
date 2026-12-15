#!/usr/bin/env bash
set -euo pipefail

mode=${1:?request or wait required}
kind=${2:?image kind required}
digest=${3:?image digest required}

case "$GITHUB_REPOSITORY" in E20E-Tools/Marsadi|E20E-Tools/E20E-Hub) ;; *) exit 2 ;; esac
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
  if envelope=$(curl -fsS --max-time 10 --get 'https://bani.e20e.tools/api/ingest/release-verdict' \
    --data-urlencode "project=${GITHUB_REPOSITORY#*/}" --data-urlencode "kind=$kind" \
    --data-urlencode "run=$GITHUB_RUN_ID" --data-urlencode "attempt=$GITHUB_RUN_ATTEMPT" \
    --data-urlencode "sha=$GITHUB_SHA" --data-urlencode "digest=$digest" 2>/dev/null); then
    verdict=$(E20E_ENVELOPE="$envelope" E20E_KIND="$kind" E20E_DIGEST="$digest" node <<'NODE'
const {verify} = require('node:crypto');
const key = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAUfDJqcOsrhmIqNDGb+1YkBovFJ1NR+t1gpBh/haGgQw=
-----END PUBLIC KEY-----`;
try {
  const {payload, signature} = JSON.parse(process.env.E20E_ENVELOPE);
  const message = Buffer.from(payload, 'base64url');
  if (!verify(null, message, key, Buffer.from(signature, 'base64url'))) process.exit(0);
  const row = JSON.parse(message);
  const env = process.env;
  const age = Date.now()/1000 - row.issued;
  if (row.project === env.GITHUB_REPOSITORY.split('/')[1] && row.kind === env.E20E_KIND &&
      row.run === env.GITHUB_RUN_ID && row.attempt === env.GITHUB_RUN_ATTEMPT && row.sha === env.GITHUB_SHA &&
      row.digest === env.E20E_DIGEST && Number.isSafeInteger(row.issued) && age >= -60 && age < 2700 &&
      ['passed','blocked'].includes(row.decision)) process.stdout.write(row.decision);
} catch {}
NODE
)
    if [[ "$verdict" == passed || "$verdict" == blocked ]]; then
      printf '%s %s · signed local decision: %s\n' "$kind" "$digest" "$verdict" >>"$GITHUB_STEP_SUMMARY"
      if [[ "$verdict" == passed ]]; then exit 0; fi
      echo "::error::Local image gate rejected $kind."
      exit 1
    fi
  fi
  sleep 20
done
echo "::error::Local image approval did not arrive for $kind."
exit 1
