# Deploying EA-Hub with Docker (one machine)

The simplest way to run EA-Hub, on a laptop to try it out, on an office server for internal use, or on a cloud virtual machine for the internet. A setup wizard asks a few questions and starts everything with one command.

## What runs

| Service | Purpose |
|---|---|
| `db` | PostgreSQL 16. Data is kept in the Docker volume `db-data` |
| `migrate` | Prepares the database and the first admin, then **exits**. That is normal |
| `app` | The EA-Hub web app. Uploads are kept in the volume `storage-data` |
| `caddy` | Front web server, with automatic free HTTPS when you use a domain name |
| `cron` | Daily jobs: newsletter, cleanup, search index |
| `backup` | Daily backup of the database and uploads into `./backups` |

## 1. Requirements

### Hardware

| | Minimum | Recommended |
|---|---|---|
| CPU | 2 cores | 4 cores |
| Memory | 4 GB (2 GB works for a quick try) | 8 GB |
| Disk | 10 GB free | 30 GB+ SSD (backups grow over time) |
| Architecture | x86-64 (amd64) or arm64 | |

### Software

> **New to servers? (optional)** On a fresh Linux server, one command installs everything below, prepares the server and downloads EA-Hub:
>
> ```bash
> curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/prepare-server.sh | sudo bash
> ```
>
> It checks the machine (system, CPU, memory, disk), installs curl, git and **Docker Engine + Compose v2** from Docker's official repository, limits Docker's log size, turns on clock synchronisation, adds swap on servers with less than 4 GB, opens ports 22/80/443 if a firewall is active, downloads the latest release to `/opt/ea-hub` and offers to start the setup wizard (step 3). Running it again is safe. Ubuntu 22.04+, Debian 11+, RHEL/Rocky/AlmaLinux/CentOS Stream 8+, Fedora and Amazon Linux 2023; amd64 or arm64.
>
> To see what it would do first: `curl -fsSL …/prepare-server.sh -o prepare-server.sh && sudo bash prepare-server.sh --check`. Other options: `--dir`, `--version`, `--no-firewall`, `--no-swap`, `--yes` (`--help` lists them).

| Software | Linux server | Windows 10/11 | macOS |
|---|---|---|---|
| Docker Engine 24+ with **Compose v2** | `curl -fsSL https://get.docker.com \| sh` | [Docker Desktop](https://www.docker.com/products/docker-desktop/) (WSL 2 backend) | Docker Desktop |
| git (optional) | `sudo apt install git` | [git for Windows](https://git-scm.com/download/win) | `xcode-select --install` |

Check:

```bash
docker version          # Server: Docker Engine 24 or newer
docker compose version  # Docker Compose version v2.x
```

### Network (only for internet access with HTTPS)

- A domain or sub-domain (e.g. `hub.example.com`) with a DNS **A record** pointing to the machine's public IP.
- Ports **80** and **443** open to the internet: `sudo ufw allow 80,443/tcp` on Ubuntu, plus your cloud's firewall or security group.

## 2. Get the code

```bash
git clone https://github.com/E20E-Tools/ea-hub-selfhost.git
cd ea-hub-selfhost
git checkout "$(git describe --tags --abbrev=0)"   # the latest release, not the development branch
```

Without git: download the ZIP from the repository page (**Code → Download ZIP**) and extract it.

## 3. Run the setup wizard

```bash
./setup.sh                 # Linux / macOS
```

```powershell
.\setup.ps1                # Windows PowerShell
# if blocked: powershell -ExecutionPolicy Bypass -File .\setup.ps1
```

The wizard asks:

| Question | Example | Notes |
|---|---|---|
| Site address | `hub.example.com` or `192.168.1.10` | Suggests this server's IP; always HTTPS (an IP gets its temporary `…sslip.io` name) |
| Postgres password | Enter | Generated (recommended) |

That is all. It writes everything to `.env`, including random `APP_ENCRYPTION_KEY`, `CRON_SECRET` and database passwords, then starts EA-Hub right away with the E20E design and content, and prints a **setup code** for the admin account.

The first admin account is not asked during the deployment: it is created in the browser, on the first visit, at `/setup`, with a one-time **setup code** that only whoever deployed can read. The page closes for good once the account exists.

SMTP and the optional keys (`OPENAI_API_KEY`, Turnstile) are not asked: the site runs without them. Add them after it starts in the admin panel, under **Settings → Application health → Mail and keys**. They're stored encrypted and in use at once, and the section has a "Send a test e-mail" button. A value set in `.env` takes precedence: the panel shows it but can't change it. `CONTACT_EMAIL` in `.env` changes where contact-form messages go.

The first start downloads or builds the image, which takes 3–10 minutes. If the published image cannot be downloaded, the wizard builds it on your machine automatically.

### Without the wizard

```bash
cp .env.example .env
# edit .env: APP_URL, SITE_ADDRESS, ADMIN_EMAIL, ADMIN_PASSWORD, and four random values:
#   POSTGRES_PASSWORD, APP_DB_PASSWORD, APP_ENCRYPTION_KEY, CRON_SECRET   (openssl rand -hex 32)
docker compose up -d
```

## 4. Check that it runs

```bash
docker compose ps
```

```text
NAME               SERVICE   STATUS
ea-hub-app-1       app       Up 2 minutes (healthy)
ea-hub-backup-1    backup    Up 2 minutes
ea-hub-caddy-1     caddy     Up 2 minutes
ea-hub-cron-1      cron      Up 2 minutes
ea-hub-db-1        db        Up 2 minutes (healthy)
```

`migrate` is not in the list because it has finished, which is expected. See what it did with `docker compose logs migrate`:

```text
[migrate] 91 migrations applied in total
[migrate] admin account created
[migrate] done
```

Then check the health endpoint:

```bash
curl http://localhost/healthz        # {"ok":true,"database":"ok"}
```

## 5. Open the site and sign in

**Create the admin account (first visit only).** Open the address the wizard printed followed by **`/setup`**, e.g. `https://hub.example.com/setup` (`/admin` leads there while there is no admin). Enter:

- the **setup code** the wizard printed (lost it? `docker compose exec app node selfhost/scripts/setup-code.mjs`; it is never written to the logs);
- your **e-mail** (the sign-in name; contact-form messages reach it unless `CONTACT_EMAIL` is set);
- a **password** of at least 10 characters, twice.

The code works once: after the account exists, `/setup` leads to `/admin` for good. Automated installs can still set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` instead: then the account is created during the deployment and this page never shows.

**Sign in** at **`/admin`**:

![Admin sign-in](images/admin-sign-in.jpg)

![Admin dashboard](images/admin-dashboard.jpg)

## 6. HTTPS

The site runs on HTTPS only, from the first start; the certificate is free and renews by itself (Let's Encrypt through Caddy's on-demand TLS: Caddy asks the app which names it may serve).

| Situation | What happens |
|---|---|
| New installation, no domain yet | a temporary address such as `https://5-222-5-198.sslip.io` (sslip.io points it back to this server's IP) with a real certificate; `http://<ip>` redirects there |
| Your domain | add an **A** record pointing to the server, open ports 80 and 443, then in **Settings → Application health → Site address and HTTPS certificate** enter the domain: the app checks DNS, gets the certificate, moves, and redirects the old address. Or `sudo ./setup.sh --address hub.example.com`, which takes precedence |
| New certificate | the **New SSL certificate** button deletes the stored one and restarts Caddy, which requests another (rarely needed; Let's Encrypt limits certificates per week) |
| Installation still on `http://` | the same section offers **Turn on HTTPS** on the temporary address |
| Internal network, no internet | the server's private IP: Caddy's own authority (`TLS_ISSUER=internal`); browsers warn until its root certificate is installed |
| Ports 80/443 taken | `HTTP_PORT` / `HTTPS_PORT` in `.env` (public certificates need 80 and 443 reachable) |

Limits to know:
- The temporary name needs public DNS to resolve `sslip.io`; a closed network uses its own name (or `setup.sh --address` with an internal name and `TLS_ISSUER=internal`).
- A cloud server behind NAT (Azure, Google Cloud) only knows its private IP: type its public IP or domain in the wizard.
- After a move, sign in again on the new address; with single sign-on, register the new redirect URI (`<new address>/api/selfhost/auth/oidc/callback`) at the provider.
- Behind Cloudflare (`TRUST_CLOUDFLARE=true`) or another TLS proxy, plain-HTTP visits are left to that proxy (no redirect loop).

## 7. Day-to-day operations

| Task | Command |
|---|---|
| Status | `docker compose ps` |
| Live app log | `docker compose logs -f app` |
| Update to the newest version | `./update.sh`: backup, files and image of the newest release, restart, health check, and the previous version started again if the new one does not become healthy (`--check` only tells whether there is one; `--version v1.4.1` for a given release). An installation older than v1.4.1 has no `update.sh`: `curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/update.sh -o /tmp/update.sh && sudo EA_HUB_DIR=/opt/ea-hub bash /tmp/update.sh` |
| Backup now | `docker compose exec backup sh /backup/backup.sh now` |
| List backups | `docker compose exec backup sh /backup/backup.sh list` |
| Restore | `docker compose stop app cron` → `docker compose exec backup sh /backup/backup.sh restore <name>` → `docker compose start app cron` |
| Change a setting | edit `.env` (or rerun the wizard, which keeps existing secrets), then `docker compose up -d` |
| Change the site address only | `sudo ./setup.sh --address hub.example.com`: no questions, HTTPS for a domain, everything else kept, restarts |
| Update from the admin panel | On by default for a new installation made as root (`EA_HUB_PANEL_UPDATE=off ./setup.sh` skips it): an **Update now** button with each new release (the server runs `update.sh` within a minute; the app gets no Docker access, and any admin can start it). Off: `sudo ./update.sh --panel off`; on again: `sudo ./update.sh --panel on` |
| Update by itself | `sudo ./update.sh --auto weekly` (Sundays 03:17 server time, or `daily`); `--auto off` stops it. Each run backs up first and rolls back on failure; log in `/var/log/ea-hub-update.log` |
| Reset the admin password | put the new password in `ADMIN_PASSWORD`, set `ADMIN_RESET_PASSWORD=true`, then run `docker compose up -d --force-recreate migrate app`; set it back to `false` afterwards |
| Stop (keeps all data) | `docker compose down` |
| Delete everything, **including data** | `docker compose down -v` |

Backups are written to `./backups` every day at `BACKUP_HOUR_UTC` (01:00 by default) and kept for `BACKUP_KEEP_DAYS` (14). **Copy that folder and your `.env` off the machine regularly.**

Manual, scheduled and admin-panel updates require a running backup service and a successful pre-update backup. If the service is stopped, start it with `docker compose up -d backup` and retry. The Linux update agent needs `flock` from util-linux. After a failed release, the script restarts the previous version only if it can confirm that the migration history is unchanged. If it reports that database recovery is required, use the named backup and the [restore instructions for another version](backup.md) before starting the previous release.

### In the admin panel (Settings → Application health)

- **Address and HTTPS warning:** shown when the site is opened at another address than the configured one, or runs without HTTPS, with the command that fixes it.
- **New release:** a notice with the update command when a newer release is out (looked up on GitHub every 6 hours; `UPDATE_CHECK=false` turns it off on servers without internet).
- **Backups:** the latest daily backups with their size, and download buttons for the database and the uploaded files (a link valid for 10 minutes).
- **Backup tasks, no commands:** **Back up now**, **Test restoring the newest backup**, **Restore a backup** (type its name to confirm; a backup of the current data is taken first, the site shows a maintenance page for a few minutes and comes back by itself), **Upload a backup from another server** (`database.dump`, optionally `storage.tar.gz`; checked, then listed), and **Recent tasks** with their status. The backup service runs them within seconds; the app never gets access to Docker.
- **Restore test:** every Sunday after the backup (`BACKUP_VERIFY_DAY`: 0 = Sunday … 6, `off`), the newest backup is restored into a temporary database, compared with the live one and dropped; the result shows next to each backup. Run it now: `docker compose exec backup sh /backup/backup.sh verify`.
- **Off-server copies:** under **Mail and keys → Off-server backup copies**, choose the **Destination**, fill in its settings, **Save**, then **Test off-server storage**. Every backup is copied each hour; **Copy now** copies right away. Changing the destination copies every backup to the new one.
  - **S3 storage:** bucket, keys and (except for AWS) the endpoint: AWS, Backblaze B2, Cloudflare R2, Wasabi, MinIO. Large files go up in parts.
  - **SFTP (SSH server):** server, port, user, a password or an SSH private key, folder. The first test shows the **server's key** and its SHA256 fingerprint: compare it with the server's administrator, then press **Trust this key**. Nothing is sent before that; if the key ever changes, copies stop and you are alerted.
  - **SMB (Windows share or NAS):** server, user, password, optional domain, and `share/folder` (Synology, QNAP, Windows).
  - **WebDAV:** URL, user, password, folder. Nextcloud and ownCloud: `https://<server>/remote.php/dav/files/<user>`, preferably with an app password.
  - **Folder on the server (NFS or a second disk):** mount it once with `sudo ./selfhost/scripts/mount-offsite.sh nfs <server>:/<export>` (or `disk /dev/sdb1`; also `status` and `remove`). The script mounts it at `./offsite-folder`, adds it to `/etc/fstab` with `nofail`, checks the app (uid 1000) can write there, and restarts the app. The NFS export must be owned by uid 1000 or exported with `rw,all_squash,anonuid=1000,anongid=0`. A folder on the backups' own disk is refused.
  - **Delete copies there after (days):** empty keeps every copy (the default). With a number (at least 7), backup folders older than that are deleted there every hour; the newest 3 always stay, and nothing is deleted while new copies stop arriving. On S3 a lifecycle rule works too.
- **E-mail alerts** once mail is set: no backup in 26 hours, a failed restore test, a failed off-server copy, less than 10% free disk, a new release, an HTTPS certificate not renewed 14 days before its end. Each is sent to every admin at most once a day (a new release once). `ALERTS=false` turns them off. **Test the new-release e-mail** (next to **Send a test e-mail**) sends you the latest release's e-mail now, with what changed, so you can check it before the next release.

> **Never change** `APP_ENCRYPTION_KEY` or `POSTGRES_PASSWORD` after the first start.

### Rotate secrets

```bash
selfhost/scripts/rotate-secrets.sh all        # or: app-db | postgres | cron | metrics
```

The script writes new random values to `.env` (the old file is kept as `.env.bak-<time>`), changes the database passwords in PostgreSQL, and recreates the containers that use them. Nothing is printed. After rotating `metrics`, copy the new `METRICS_TOKEN` from `.env` into your Prometheus scrape config. `APP_ENCRYPTION_KEY` is never rotated.

The **database passwords** can also be changed from the admin panel: Settings → Application health → Database passwords → **Change the passwords**. This needs the server's agent, which is turned on once with `sudo ./update.sh --panel on`, the same agent as "Update now"; it runs on Linux servers only, not on Docker Desktop. The button asks for your password, then the agent runs `rotate-secrets.sh postgres` and `app-db` within a minute. The site restarts. Nobody sees the new passwords.

### The built-in E20E design and content

A new installation starts with the E20E design and content (theme, menu, logo, colours, products, partner pages and their images), loaded into its own PostgreSQL on the first start. Nothing is fetched from Supabase or any other service. Change anything later in the admin. The setup wizard asks two related questions: the **contact e-mail** that receives contact-form messages, and whether to **start with the E20E design** (`SEED_CONTENT=false` gives the plain default design). Both apply to a new database only; an existing installation keeps its own content. Details: [selfhost/content/README.md](../../selfhost/content/README.md).

**On an existing installation** (its database was created before this feature, or with the plain design), apply the E20E design and content once. It writes the site settings, products and partner pages over the ones with the same id and adds the others; nothing is deleted, and accounts, requests and messages stay:

```bash
cd /opt/ea-hub
docker compose exec -T backup sh /backup/backup.sh now           # backup first
docker compose run --rm --no-deps -e SEED_CONTENT=force migrate
docker compose restart app
```

**Compare your site with the original, page by page:** on GitHub, **Actions → Compare sites → Run workflow** with your site's address. It checks every page in Arabic and English (title, headings, menu, text, images, font, colours) and keeps a report and screenshots. Or locally: `node selfhost/scripts/compare-sites.mjs http://your-server https://www.e20e.tools`.

**Move content between installations:** in the admin panel, **Settings → Application health → Site content**.
- **Export content** downloads one file with the design, menu, texts, products, partner pages, testimonials and their images.
- **Import content** on another installation writes it over the content with the same id and adds the rest; nothing is deleted.

The file never contains accounts, messages, requests or keys (64 MB at most). Take a backup before importing.

### Monitoring (Prometheus and Grafana)

The app serves Prometheus metrics at `/metrics` once `METRICS_TOKEN` is set in `.env` (empty = off):

```bash
cd /opt/ea-hub
sed -i '/^METRICS_TOKEN=/d' .env
echo "METRICS_TOKEN=$(openssl rand -hex 32)" >> .env
docker compose up -d app
```

The metrics are: the app up, requests by method, uptime, memory, and whether the database answers and how fast. Scrape them from your Prometheus server with the token from `.env`. The `namespace` label is what the Grafana dashboard selects by (on Kubernetes it comes from the cluster):

```yaml
scrape_configs:
  - job_name: ea-hub
    scheme: https
    metrics_path: /metrics
    authorization:
      credentials: "<METRICS_TOKEN from .env>"
    static_configs:
      - targets: ["ea-hub.example.com"]
        labels:
          namespace: ea-hub
```

**Grafana dashboard:** in Grafana, **Dashboards → New → Import**, then upload [deploy/helm/ea-hub/files/grafana-dashboard.json](../../deploy/helm/ea-hub/files/grafana-dashboard.json) (the same dashboard the Helm chart installs) and pick your Prometheus data source. Choose `ea-hub` in its **namespace** list.

### While the site updates or restarts

During an update (`./update.sh` or **Update now** in the admin panel), a restore, or a restart, visitors see a short "being updated" page in English and Arabic instead of an error. The page reloads itself every 15 seconds and the site comes back on its own. During a restore from the admin panel, the app shows its own maintenance page.

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| `APP_URL is missing — run ./setup.sh` | There is no `.env` yet: run the wizard |
| `migrate` exited with an error | `docker compose logs migrate`. `password authentication failed` means `POSTGRES_PASSWORD` changed after the first start: restore it |
| Site unreachable from other machines | Open the firewall port; check that `curl http://localhost/healthz` works on the server itself |
| No HTTPS certificate | The DNS A record must point to this machine and ports 80/443 must be reachable; see `docker compose logs caddy` |
| `denied` when pulling `ghcr.io/…` | Run `docker login ghcr.io`, or build locally with `docker compose build` |
| Links or images use the wrong address | `APP_URL` must be exactly what users type; fix it, then `docker compose up -d` |

More: [Troubleshooting](troubleshooting.md).
