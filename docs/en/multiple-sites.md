# Several sites on one server

One server can run several E20E-Hub sites, each fully separate from the others. Each site has its own address, database, design, content, admins, backups and updates. The command `selfhost/scripts/instances.sh` creates and manages them.

- **Separate:** each site is its own Docker Compose project in `instances/<name>/`. It has its own copy of the E20E-Hub files, its own `.env`, database, uploaded files, backups and HTTPS certificates. Sites share no database or volume.
- **Isolated:** each site has its own private Docker network. One site cannot reach another site's database, app or web server, and cannot resolve its names. The CI tests this on every change.
- **Independent:** stopping, updating, restoring or removing one site does not touch the others. A site that crashes or fails an update does not affect them either.
- **Limited:** each site has CPU and memory limits, so one busy site cannot slow down the others.
- **One pair of ports:** a small shared **gateway** owns ports 80 and 443. It sends each visitor to the site that owns the address they typed.

The admin panel of each site works as on a single installation: **Site address** and **New SSL certificate** (Settings → Application health), backups, mail and keys.

## How it works

```text
                     internet: ports 80 and 443
                                  │
                    ┌─────────────▼──────────────┐
                    │ gateway (selfhost-gateway) │  reads only the name asked for;
                    │  never decrypts anything   │  passes the connection on unchanged
                    └──────┬──────────────┬──────┘
         edge network of A │              │ edge network of B   (gateway + that site's Caddy only)
                  ┌────────▼───────┐ ┌────▼───────────┐
                  │ Caddy of A     │ │ Caddy of B     │  each site's own HTTPS certificates
                  ├────────────────┤ ├────────────────┤
                  │ app, db, cron, │ │ app, db, cron, │  private network of each site:
                  │ backup  (A)    │ │ backup  (B)    │  no path between A and B
                  └────────────────┘ └────────────────┘
```

- On port 443 the gateway reads the TLS server name (SNI). On port 80 it reads the `Host` header. It then connects the visitor to that site's Caddy, over a network that only the gateway and that Caddy join. The encrypted traffic passes through unchanged: each site keeps its own certificates and private keys.
- **Which site owns a name:** the gateway asks each site the same question that site's own Caddy asks before it requests a certificate. Its approved names are its address, an address being moved to, and earlier addresses that redirect. The first site that approves a name keeps it for as long as it still approves it, so a second site cannot take it over. A name that two sites approve at the same time is not served at all. The gateway remembers which site owns which name across restarts, so a stopped site keeps its names.
- **Visitor addresses:** the gateway starts each connection with a PROXY protocol header. The site sees the visitor's real address for sign-in rate limits and logs, not the gateway's.
- **A site that is down:** its visitors get "This site is stopped or starting" on HTTP, and the HTTPS connection is closed. The gateway and the other sites keep working.
- HTTP/3 (QUIC) is not used behind the gateway: the gateway passes TCP only, so visitors use HTTP/2.

## Requirements

- A Linux server prepared with [`prepare-server.sh`](deploy-docker.md#1-requirements). It installs Docker and checks for **Docker Compose 2.24.4 or newer** and for container CPU/memory limits. Both are needed here.
- **Memory:** about 1 GB for the server, plus about 2 GB for each site with the built-in AI search model, or about 1 GB without it (`WITH_LOCAL_MODEL=0`). Two sites fit on a 4–6 GB server; plan 2 GB per extra site.
- **Disk:** 10 GB plus each site's data and backups.
- **One DNS name per site**, pointing to this server (an A record). Ports 80 and 443 must be open, as for one site.

Run the commands from the E20E-Hub folder (`/opt/ea-hub` after `prepare-server.sh`), as root or as a user in the `docker` group.

## Create a site

```bash
cd /opt/ea-hub
sudo selfhost/scripts/instances.sh create shop --address shop.example.com
```

It copies the E20E-Hub files of this folder's release to `instances/shop/`, writes the site's `.env` with new secrets, connects the site to the gateway (and starts the gateway the first time), and starts the site. No account questions are asked. At the end it prints the link and the **one-time setup code** of the first admin, as the setup wizard does:

```text
Create the admin account: open https://shop.example.com/setup
  Setup code: 7KQ2-…
```

Open the link, type the code, and choose the admin's e-mail and password. The code works only until the admin account exists. To print it again: `cd instances/shop && docker compose exec app node selfhost/scripts/setup-code.mjs`.

Options:

| Option | Meaning |
|---|---|
| `--address <domain or IP>` | The site's address. A public IP gets a temporary `…sslip.io` HTTPS name. Each site needs its own address. |
| `--cpus 1.5` | CPU limit of the app (default: 2, or 1 on a one-core server). |
| `--memory 3g` | Memory limit of the app (default `2g`). |
| `--version v1.6.0` | Use another release for this site (default: the release of this folder). |
| `--set KEY=VALUE` | Any `.env` setting from the start, for example `--set SEED_CONTENT=false` (an empty site, no E20E design) or `--set WITH_LOCAL_MODEL=0`. Repeat as needed. |

Each site then has its own design, content and name, set in its own admin panel. The **built-in E20E design** is loaded into every new site unless `SEED_CONTENT=false`.

## Every day

```bash
selfhost/scripts/instances.sh list              # every site: address, status, version
selfhost/scripts/instances.sh stop shop         # the others keep running
selfhost/scripts/instances.sh start shop
selfhost/scripts/instances.sh restart shop
selfhost/scripts/instances.sh logs shop         # add a service (app, caddy, db…) or -f
selfhost/scripts/instances.sh backup shop       # a backup now, in instances/shop/backups
```

`list` shows each site's address as its admin panel set it, its status (`up`, `starting`, `exited`…), its release, and the gateway:

```text
SITE             ADDRESS                                      STATUS     VERSION
blog             https://blog.example.com                     up         v1.6.0 (ea-hub-selfhost:1.6.0)
shop             https://shop.example.com                     up         v1.6.0 (ea-hub-selfhost:1.6.0)
(gateway)        ports 80 and 443                             up         v1.6.0
```

Inside `instances/<name>/` every Docker Compose command works as on a single installation, because the site's `.env` names its project and files. For example: `cd instances/shop && docker compose ps`, and the [backup and restore](backup.md) commands.

## Updating

Each site is updated on its own, with the same safety as `update.sh`: a backup first, then the new release, then a health check. If the new version is not healthy, it goes back to the previous version by itself.

```bash
selfhost/scripts/instances.sh update shop --check     # is there a newer release?
selfhost/scripts/instances.sh update shop             # update it (asks first; --yes does not)
selfhost/scripts/instances.sh update shop --version v1.6.1
sudo selfhost/scripts/instances.sh update shop --auto weekly   # by itself every Sunday 03:17
sudo selfhost/scripts/instances.sh update shop --panel on      # an "Update now" button in that site's admin panel
```

Automatic updates and "Update now" get one schedule per site (`/etc/cron.d/ea-hub-update-<name>`, `/etc/cron.d/ea-hub-panel-update-<name>`) and one log per site (`/var/log/ea-hub-update-<name>.log`). "Update now" updates only the site whose admin clicked it, and the admins of that site get an e-mail with the result. Update one site first and check it before the others.

**The gateway and `instances.sh`** come from the files of the main folder (`/opt/ea-hub`). Update them with:

```bash
selfhost/scripts/instances.sh gateway update          # this folder → newest release; a newer router restarts the gateway (a second or two)
```

## Remove a site

```bash
selfhost/scripts/instances.sh remove shop
```

It asks you to type the site's name. Then it takes a **final backup** and keeps it, with the site's `.env`, in `instances/.removed/shop-<date>/`. Finally it deletes the site's containers, data and network. The other sites are not touched. `--no-backup` keeps nothing. `--yes` does not ask.

The kept `.env` holds the site's secrets: delete the folder when you no longer need it.

## Move a single installation into a site

An existing single installation (set up with `setup.sh`) becomes the first site with one command. It keeps the same data, uploaded files, admins, HTTPS certificates and backups. Nothing is copied: the site uses the same Docker volumes.

```bash
cd /opt/ea-hub
sudo selfhost/scripts/instances.sh migrate main
```

It:
1. takes a backup;
2. stops the single installation and moves its `.env` and `backups/` to `instances/main/`;
3. starts the gateway on the installation's ports and starts the site behind it.

The site is offline for a minute or two. If the site does not become healthy, the single installation is started again as it was. After the move:

- Its address is unchanged, and its automatic updates now update the site. If `/etc/cron.d` cannot be written, the command shows what to run.
- The main folder is no longer an installation of its own: `./setup.sh` and `./update.sh` there point you to `instances.sh`.
- Add the next site: `selfhost/scripts/instances.sh create blog --address blog.example.com`.

## The gateway

```bash
selfhost/scripts/instances.sh gateway status     # is it running?
selfhost/scripts/instances.sh gateway routes     # which site owns which name
selfhost/scripts/instances.sh gateway logs
selfhost/scripts/instances.sh gateway restart    # every site is unreachable for a second or two
```

- It runs the E20E-Hub image (its Node.js) with only one file, `router.mjs`. It runs read-only, without privileges, limited to 1 CPU and 256 MB. No extra image is needed, and it works offline.
- It is shared with the other self-hosted apps of the server (see [Several apps on one server](#several-apps-on-one-server)). Its folder is `/opt/selfhost-gateway` (or `~/.selfhost-gateway` for a user who cannot write to `/opt`; `SELFHOST_GATEWAY_DIR` chooses another). Other ports, for example behind another proxy: set `HTTP_PORT`/`HTTPS_PORT` in its `gateway.env`, the same values in each site's `.env`, then `gateway restart`.
- Creating, starting or removing a site only connects or disconnects the gateway from that site's network: the other sites are not interrupted.
- Up to 1.6.23 the gateway was E20E-Hub's own (Compose project `ea-hub-gateway`, `instances/gateway/`). The next `instances.sh` command that changes the gateway replaces it with the shared one and keeps its ports.
- A name stays with its first site while that site approves it. To give a name to another site, first set another address in the first site's admin panel. Its old address still redirects to the new one, so it is still approved: remove the old site, or wait until it no longer lists that name. Then set the name in the other site.

## Several apps on one server

The gateway is shared with the other self-hosted apps built the same way (Tech Radar, and later ones). Each app ships the same `deploy/gateway/selfhost-gateway.sh` and `router.mjs`. Each app's sites keep their own Caddy, certificates, data and backups.

Nothing extra is needed: install E20E-Hub as usual (`./setup.sh`). When setup finds ports 80/443 taken by another app, it does not fail:

1. The other app is moved behind the shared gateway by its own `instances.sh` (a backup first, same data, same address). That app needs a release that knows the shared gateway (Tech Radar 1.0.15 or newer): update it first.
2. E20E-Hub becomes site `main` behind the same gateway, and prints the link and setup code of its first admin.
3. If both would use the server's bare IP address (`https://203-0-113-7.sslip.io`), E20E-Hub gets its own name under it: `https://hub.203-0-113-7.sslip.io`. A domain name is kept as given: point it at the server.

A program outside Docker on ports 80/443 (nginx, Apache) is not moved: setup stops and says so.

**A server where E20E-Hub could not start its Caddy** because another app held the ports (`Bind for 0.0.0.0:80 failed: port is already allocated`): update that app first, then get this release and run setup again:

```bash
cd /opt/ea-hub
sudo git fetch --tags && sudo git checkout v1.6.24
sudo ./setup.sh
```

## Security

- Each site has its own `.env` (secrets, mode 600), database password, encryption key, setup code and certificates.
- **Networks:** a site's database, app and jobs are only on that site's private network. Its Caddy is also on an **edge network** that only the gateway joins. Edge networks are `internal`, with no route to the internet. Docker keeps networks apart, so there is no path from one site to another.
- **The gateway does not decrypt traffic** and holds no certificate or key. It reads only the name asked for. It refuses input that is not TLS or HTTP, a name that does not arrive within 10 seconds, and more than 32 KB before the name. It asks the sites about unknown names, at most 64 questions at a time.
- **Limits** (each site's `.env`, then `docker compose up -d` in its folder):

| Setting | Default | What |
|---|---|---|
| `LIMIT_APP_CPUS`, `LIMIT_APP_MEMORY` | 2, `2g` | the app (and the database migrations) |
| `LIMIT_DB_CPUS`, `LIMIT_DB_MEMORY` | 1, `1g` | PostgreSQL |
| `LIMIT_CADDY_CPUS`, `LIMIT_CADDY_MEMORY` | 1, `256m` | the site's Caddy |
| `LIMIT_SMALL_CPUS`, `LIMIT_SMALL_MEMORY`, `LIMIT_BACKUP_MEMORY` | 0.5, `256m`, `512m` | jobs, backups, off-server copies |

## Troubleshooting

| What you see | What to do |
|---|---|
| `Docker Compose … is too old` | `sudo ./prepare-server.sh` (it offers to update it), or install `docker-compose-plugin` from Docker's repository. |
| A site shows "This site is stopped or starting" | `instances.sh list`, then `instances.sh logs <name>` and `instances.sh start <name>`. |
| A new address does not get a certificate | Check that its DNS points to this server. Then check that no other site owns the name: `instances.sh gateway routes`. |
| "…is claimed by a and b" in `gateway logs` | Two sites approve the same name: change the address in one of them. |
| The gateway does not start: `network … not found` | `instances.sh gateway start` creates the missing networks again. |
| `instances/<name> already exists` | A folder left by an interrupted `create`: `instances.sh remove <name> --no-backup`, or delete the folder if `list` does not show it. |

## Files

| Path | What |
|---|---|
| `selfhost/scripts/instances.sh` | the command |
| `instances/<name>/` | a site: its own copy of the E20E-Hub files, `.env`, `backups/` |
| `/opt/selfhost-gateway/` | the shared gateway: `sites.d/` (one file per site of every app), generated `config/sites` and `compose.yml`, `gateway.env` (ports) |
| `instances/.removed/` | final backups and `.env` of removed sites |
| `deploy/gateway/` | the shared gateway (`selfhost-gateway.sh`, `router.mjs`): the same files in every self-hosted app |
| `deploy/compose/instance.yml` | what makes a site a site: no published port, edge network, limits |
| `deploy/compose/Caddyfile.instance` | a site's Caddy: visitor address from the gateway, no HTTP/3 |
