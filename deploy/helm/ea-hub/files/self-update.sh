#!/bin/sh
# "Update now" in the admin panel, on a Helm install with selfUpdate.enabled: the update agent.
# The app only records the request (selfhost_ops.jobs, kind 'update'); this runs every minute
# (a CronJob, one at a time) in its own pod with its own ServiceAccount, and:
#   - records that it is alive (selfhost_ops.state 'update_agent'): the panel offers the button
#     only then;
#   - takes the oldest waiting request and runs
#       helm upgrade <release> <repo>/<chart> --version <newest> --reset-then-reuse-values
#     which takes a backup first (backup.beforeUpgrade) and runs the migrations (the chart's
#     hooks), exactly as an update by hand; when it fails (--atomic) Helm puts the previous
#     version back;
#   - records the result on the request.
# Environment: PG* (the database superuser), RELEASE, NAMESPACE, REPO_URL, CHART, TIMEOUT, HELM.
set -u

q() { psql -X -q -t -A -v ON_ERROR_STOP=1 "$@"; }

# Alive. The database may be restarting: try again next minute.
q -c "insert into selfhost_ops.state (key, value) values ('update_agent', 'helm')
  on conflict (key) do update set value = excluded.value, updated_at = now()" >/dev/null || exit 0

# One agent at a time (concurrencyPolicy: Forbid): a request still marked running was cut off
# (the pod stopped). One left waiting longer than 15 minutes is not started any more.
q -c "update selfhost_ops.jobs set status = 'failed', finished_at = now(), detail = case
    when status = 'running' then 'interrupted (the update pod stopped)'
    else 'not started within 15 minutes (the update agent was off)' end
  where kind = 'update' and (status = 'running'
    or (status = 'pending' and created_at < now() - interval '15 minutes'))" >/dev/null || true

# Not while a backup task runs (the update takes a backup itself).
[ -z "$(q -c "select 1 from selfhost_ops.jobs where kind <> 'update'
  and status in ('pending', 'running') limit 1")" ] || exit 0

id=$(q -c "update selfhost_ops.jobs set status = 'running', started_at = now()
  where id = (select id from selfhost_ops.jobs where kind = 'update' and status = 'pending'
    order by id limit 1 for update skip locked)
  returning id") || exit 0
[ -n "$id" ] || exit 0
echo "$(date -u '+%F %T') update requested in the admin panel (task $id)"

finish() { # status detail
  i=0
  # The database restarts during the upgrade when its own image changes.
  while [ $i -lt 30 ]; do
    # psql substitutes :'variables' only in what it reads, not in -c.
    printf '%s\n' "update selfhost_ops.jobs set status = :'s', finished_at = now(),
        detail = left(:'d', 300) where id = :'id'::bigint;" |
      q -v s="$1" -v d="$2" -v id="$id" >/dev/null && return 0
    i=$((i + 1)); sleep 10
  done
  echo "could not record the result of task $id: $1 $2" >&2
}

out=/tmp/update.log
# The task's result in the panel: one plain line (Helm's full output is in this pod's log).
err() { grep -m 1 -i '^error' "$out" | cut -c1-200; }
run() {
  result="could not read the chart repository $REPO_URL"
  "$HELM" repo add ea-hub-updates "$REPO_URL" --force-update >/dev/null &&
    current=$("$HELM" list -n "$NAMESPACE" -f "^${RELEASE}\$" -o json |
      sed -n 's/.*"chart":"[^"]*-\([0-9][0-9.]*\)".*/\1/p') &&
    newest=$("$HELM" search repo "ea-hub-updates/$CHART" -o json |
      sed -n 's/.*"version":"\([0-9][0-9.]*\)".*/\1/p' | head -n 1) || { result="$result: $(err)"; return 1; }
  [ -n "$newest" ] || { result="no chart $CHART in $REPO_URL"; return 1; }
  echo "installed: ${current:-unknown}, newest: $newest"
  if [ "$current" = "$newest" ]; then result="already on $newest"; return 0; fi
  # The newest, not an older one (a repository that lags behind).
  if [ "$(printf '%s\n%s\n' "$current" "$newest" | sort -t. -k1,1n -k2,2n -k3,3n | tail -n 1)" != "$newest" ]; then
    result="the repository's newest ($newest) is older than the installed $current"; return 1
  fi
  if "$HELM" upgrade "$RELEASE" "ea-hub-updates/$CHART" --version "$newest" -n "$NAMESPACE" \
    --reset-then-reuse-values --atomic --wait --timeout "$TIMEOUT"; then
    result="updated ${current:-?} -> $newest"; return 0
  fi
  result="the update to $newest failed, ${current:-the previous version} runs again: $(err)"
  return 1
}
if run >"$out" 2>&1; then status=done; else status=failed; fi
cat "$out"
echo "$result"
finish "$status" "$result"
[ "$status" = done ]
