# Updating

When a new release is published, the admin panel shows **A new version is available** with what changed and the update command for your platform, and admins get one e-mail (to see it now: **Test the new-release e-mail** under Mail and keys). Updates replace the app's code (the image) only: your database, uploaded files, settings and backups are kept.

## Docker Compose: one command

```bash
cd /opt/ea-hub        # the installation folder
sudo ./update.sh      # or: ./update.sh --check  to only see whether an update is available
```

The script, in order:
1. Takes a backup (database and uploaded files) and shows its name.
2. Moves the installation files to the newest release and sets `EA_HUB_IMAGE` to that release's image.
3. Downloads the image and restarts; the `migrate` service applies the database updates.
4. Waits until the site is healthy. If it is not, it starts the previous version again and prints the commands to restore the backup.

Your `.env`, uploaded files and backups are not changed. Other options: `--version v1.4.1` for a given release, `--yes` to not be asked, `--auto weekly` (or `daily`) to update by itself, `--auto off` to stop that.

**Several sites on one server:** each site is updated on its own with the same steps: `selfhost/scripts/instances.sh update <name>` ([multiple-sites.md](multiple-sites.md#updating)).

### "Update now" in the admin panel

To let admins update from the panel instead of the command line, turn it on once on the server:

```bash
cd /opt/ea-hub && sudo ./update.sh --panel on      # off again: sudo ./update.sh --panel off
```

From then on, **A new version is available** has an **Update now** button. The app itself never gets access to Docker: the button only records the request. A cron entry on the server checks every minute and runs the same update as `./update.sh --yes` (backup, new release, restart, previous version back if the new one does not start). The panel follows it, shows the result, and reloads on the new version. It always installs the newest release. Only one update runs at a time, whether started by hand, by `--auto` or from the panel. A request the server has not picked up within 15 minutes is dropped. When it is done or failed, the admins get an e-mail with the result (once mail is set). The log is in `/var/log/ea-hub-update.log`.

**Installations older than v1.4.1** (no `update.sh` yet): download it once and run it on the installation folder:

```bash
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/update.sh -o /tmp/update.sh
sudo EA_HUB_DIR=/opt/ea-hub bash /tmp/update.sh
```

### The image version

The setup wizard writes the image of the release you installed in `.env`, for example `EA_HUB_IMAGE=ghcr.io/e20e-tools/ea-hub-selfhost:1.4.1`, so the image always matches the installation files; `update.sh` changes it on every update. An image from your own registry is never changed by either.

## Helm (Kubernetes, Rancher, OpenShift)

```bash
helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version <version> -n ea-hub --reset-then-reuse-values
```

Or from a checkout of this repository:

```bash
git fetch --tags -q && git checkout "$(git describe --tags --abbrev=0 origin/main)"
helm upgrade ea-hub ./deploy/helm/ea-hub -n ea-hub --reset-then-reuse-values
```

Use `--reset-then-reuse-values` (Helm 3.14 or newer) rather than `--reuse-values`: it keeps your settings and adds the defaults of any new setting in the new release. New pods must be ready before the old ones stop, so with two or more replicas there is no downtime. To go back: `helm rollback ea-hub`.

With GitOps (Argo CD, Flux, Rancher Fleet), change the chart version in Git.

### "Update now" in the admin panel (Helm)

Off by default. To turn it on:

```bash
helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version <installed version> -n ea-hub \
  --reset-then-reuse-values --set selfUpdate.enabled=true
```

From then on, **A new version is available** has an **Update now** button, as on Docker Compose. The app itself never gets access to Kubernetes: the button only records the request. A CronJob (`ea-hub-updater`) checks every minute, in its own pod, and runs `helm upgrade` of the release to the newest chart in the Helm repository, with `--reset-then-reuse-values --atomic`: the backup before the upgrade and the migrations run as in an update by hand, and Helm puts the previous version back if the new one does not become ready. The panel follows it and shows the result, and the admins get an e-mail. Only one update runs at a time; a request not picked up within 15 minutes is dropped. The log: `kubectl -n ea-hub logs job/<newest ea-hub-updater-… job>` and `helm history ea-hub -n ea-hub`.

Before turning it on:

- **It is powerful.** The updater's ServiceAccount may change everything in the release's namespace (Helm upgrades every object of the release), and nothing outside it. Keep EA-Hub in a namespace of its own.
- **Not with GitOps or the operator.** Argo CD, Flux, Rancher Fleet or the OpenShift operator would put the old version back. Update through them instead.
- **Air-gapped clusters:** set `selfUpdate.repository` to your mirror of the chart repository, and mirror `selfUpdate.helmImage` (`alpine/helm`, the image the helm binary is taken from).
- It always installs the newest chart version of the repository, including a new major version: read the release notes before you press the button.

## Cloud services (AWS ECS, Azure Container Apps, Google Cloud Run)

Change the image tag to the new version in your template or with the platform's command (see each platform's guide). The platform rolls out the new version, and `MIGRATE_ON_START=true` applies the database updates.

---

## An automatic backup before every upgrade

A backup is taken before the database updates are applied, so a failed upgrade can always go back:

- **Docker Compose:** on every `docker compose up`, the `backup-before-migrate` service saves a backup in `./backups` before the `migrate` service runs. Turn it off with `BACKUP_BEFORE_MIGRATE=0` in `.env`.
- **Helm:** on every `helm upgrade`, the `ea-hub-backup-before-upgrade` job takes a backup before the upgrade. Turn it off with `backup.beforeUpgrade=false`.

## Upgrading PostgreSQL to a new major version

- **Docker Compose:** run `selfhost/scripts/pg-major-upgrade.sh 17`. It takes a backup, keeps the old data volume as it is, starts the new version on an empty volume, restores the data, and prints the commands to go back. The move from 16 to 17 is tested in CI.
- **Helm with the bundled database:** take a backup, install the new version on a **new** volume, and restore the data with `backup.sh restore`. Never change the major version on an existing data volume.
- **CloudNativePG:** follow the operator's major upgrade method (importing the data into a new Cluster).

**To undo a failed upgrade:**
1. Set the image back to its previous tag (`EA_HUB_IMAGE` in `.env`, or `helm rollback ea-hub`).
2. Restore the newest backup as in [Backup and restore](backup.md): `backup.sh list`, then `backup.sh restore <backup-name>`.

## For maintainers of this repository: following the original project

The original repository `E20E-Tools/ea-hub-v2` is the upstream. The [`upstream-sync.yml`](../../.github/workflows/upstream-sync.yml) workflow runs every day at 04:17 UTC (or by hand: **Actions → Upstream sync → Run workflow**):

1. It fetches `upstream/main`.
2. It merges it into the `upstream-sync` branch.
3. It opens a pull request to `main`, or updates the open one.

Nothing is merged automatically. Review the pull request, wait for CI (tests, Compose, Kubernetes) to pass, then merge it.

**Releases after an upstream sync are one approval** (`.github/workflows/release.yml`):
1. The sync pull request lists the new upstream commits, and the workflow's bot mentions you in a comment, so you get a notification.
2. When you merge it (squash), a **Release vX.Y.Z** pull request opens by itself: the next patch version set in every file that names it, with the Azure template rebuilt.
3. When you merge that one, its commit is tagged `vX.Y.Z`, which publishes the images, the chart and the release files. Servers then update with `./update.sh`.

**A release of your own changes, any time:** in GitHub, open **Actions > Release > Run workflow** (or run `gh workflow run release.yml`, adding `-f version=1.7.0` for a version other than the next patch). The same **Release vX.Y.Z** pull request opens, holding everything merged into `main` since the last release. Merge it once CI passes, and it is tagged and published as in step 3. The workflow refuses a version that is not newer than the current one, or that is released already.

A release by hand still works: set the version with `selfhost/scripts/set-version.sh X.Y.Z`, merge, then tag the merge commit (`git tag -a vX.Y.Z -m 'EA-Hub self-host vX.Y.Z' <commit> && git push origin vX.Y.Z`). Images, the chart and the release files are published only for tags.

### One-time setup: read access to the original repository

The original repository is private, so the workflow needs a token:

1. In GitHub open **Settings → Developer settings → Fine-grained tokens → Generate new token** (https://github.com/settings/personal-access-tokens/new).
2. Choose the owner `E20E-Tools`, then the repositories `ea-hub-v2` and `ea-hub-selfhost`.
3. Permissions: **Contents**, **Pull requests** and **Workflows**: Read and write (the workflow only reads `ea-hub-v2`).
4. In `ea-hub-selfhost` open **Settings → Secrets and variables → Actions → New repository secret**, name it `UPSTREAM_TOKEN` and paste the token.
5. Try it: **Actions → Upstream sync → Run workflow**.

### When there is a conflict

Files specific to this repository (such as `README.md`, `.env.example`, `Dockerfile`, `docker-compose.yml`) keep our version automatically through `.gitattributes`. When another file conflicts, the workflow opens a **draft** pull request titled `DO NOT MERGE` from the `upstream-sync-conflicts` branch. **Never merge it**: that would remove the self-host layer. Resolve the conflict by hand instead, then close the draft:

```bash
git fetch origin
git checkout -B upstream-sync origin/main
git config merge.ours.driver true
git remote add upstream https://github.com/E20E-Tools/ea-hub-v2.git   # once
git fetch upstream main
git merge upstream/main          # resolve the conflicts, then:
git commit
git push --force origin upstream-sync
gh pr create --head upstream-sync --base main --title "Sync with upstream"   # or from the GitHub page
```

The files most likely to conflict are `src/server.ts`, `vite.config.ts` and `package.json`, which have a few lines added for this repository, marked `Self-host`. Keep those lines and take the rest from upstream.

### Where changes go, and what protects main

- `main` accepts changes only through pull requests that pass the **All checks** job (the whole CI). Force pushes and deleting `main` are blocked, for everyone. Files CI regenerates on `main` (the Kubernetes manifests, the Azure ARM template) arrive as pull requests from the `bot/kubernetes-manifests` and `bot/azure-template` branches: merge them once their checks pass.
- **App files come from ea-hub-v2** (`.github/workflows/app-files.yml`) fails a pull request that changes the application's own files: make that change in `ea-hub-v2`. Self-host files are allowed, and so are the few shared files with lines marked `Self-host` (`package.json`, `bun.lock`, `vite.config.ts`, `src/server.ts`, two admin components), with a notice. The upstream sync's own pull requests are exempt, and an admin can allow an exception with the label `app-change-approved`.
- Pull requests from outside contributors (forks) run CI only after an admin approves them, and never get the repository's secrets.

### When the replacement layer needs a change

If upstream starts using a Supabase feature not supported in [`src/selfhost`](../../src/selfhost) (such as a new `supabase-js` function), the tests in CI fail with a clear message. Add the support in `src/selfhost/supabase-js` or `src/selfhost/server`. See [Architecture](architecture.md).
