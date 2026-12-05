# Troubleshooting

Always start with these two commands:

```bash
docker compose ps                  # is any service stopped or not "healthy"?
docker compose logs --tail=100 app migrate caddy
```

On Kubernetes use these instead:

```bash
kubectl -n ea-hub get pods
kubectl -n ea-hub logs deploy/ea-hub -c migrate
kubectl -n ea-hub logs deploy/ea-hub
```

The admin panel's **Settings → Application health** page also shows the state of the database, migrations, storage, e-mail, jobs and backups.

**Asking for help: send one file instead of many commands.**

- In the admin panel: **Download diagnostics (for support)** under Application health. It holds the status, the recent panel tasks and the alerts, never a password or key (it does hold the site address and the e-mail of the admins who started tasks).
- On a Docker Compose server, with the logs too: `cd /opt/ea-hub && sudo ./selfhost/scripts/diagnostics.sh`. It writes `ea-hub-diagnostics-<time>.txt` with the version, the containers, the last 200 lines of each log, disk and memory. Every value of `.env` is replaced by `[KEY removed]`, and `.env` itself is not included. Logs can still hold e-mail and IP addresses: read the file before you send it.

---

### `APP_URL is missing — run ./setup.sh`
There is no `.env` file, or a setting is missing from it. Run `./setup.sh`, or copy `.env.example` to `.env` and fill it in.

### The `migrate` service stopped and the app does not start
Read its log: `docker compose logs migrate`.

| Message | Fix |
|---|---|
| `password authentication failed` | `POSTGRES_PASSWORD` was changed after the first start. Set it back: the database keeps the first password |
| `ADMIN_PASSWORD must be at least 10 characters` | The admin password is too short. Fix it in `.env`, then run `docker compose up -d` |
| `waiting for database`, then it stops | The database did not start. See `docker compose logs db`; a full disk is the usual cause |

Note: after a successful run, `migrate` shows `exited (0)`. That is normal.

### The site does not open in the browser
- Check that the services run: `docker compose ps`.
- On the server itself, try `curl -k https://localhost/healthz`. If that works but the site does not open from another computer, open the ports in the firewall (`sudo ufw allow 80,443/tcp`) and in your provider's console.
- If ports 80 or 443 are used by another program (IIS, Apache), stop it, or run `./setup.sh` again and choose other ports.

### The HTTPS certificate is not issued
- A DNS record of type A must point to the server's IP address: check with `nslookup hub.example.com`.
- Ports 80 and 443 must reach the server from the internet.
- Read the log: `docker compose logs caddy`.
- **New SSL certificate:** Settings → Application health → Site address and HTTPS certificate.
- On a closed network without internet, no public certificate can be issued: `TLS_ISSUER=internal` makes Caddy use its own (see [Docker → HTTPS](deploy-docker.md#6-https)).

### "Invalid sign-in" with the right password
- The e-mail must match `ADMIN_EMAIL`.
- After 10 failed attempts for one account within 15 minutes, sign-in from that device's network address is blocked for a quarter of an hour. Sign-in from another address still works, so a stranger who types wrong passwords cannot lock you out.
- If one person's mistakes block everybody, the site does not see visitors' addresses: `TRUST_PROXY_HOPS` does not match the proxies in front of it (one for Caddy, Traefik or an ingress; add one per extra proxy).
- **Reset the admin password:** put a new password in `ADMIN_PASSWORD`, set `ADMIN_RESET_PASSWORD=true` in `.env`, then run:
  ```bash
  docker compose up -d --force-recreate migrate app
  ```
  After signing in, set `ADMIN_RESET_PASSWORD=false` again.

### "Forgot password" sends no e-mail
Mail is not set up. Set it in **Settings → Application health → Mail and keys** (or with `SMTP_*` in `.env`), and use **Send a test e-mail**. For the admin, use the reset above.

### Links in e-mails, or images, point to the wrong address
`APP_URL` must match exactly the address people open, including `https` and any port. Change the address from **Settings → Application health → Site address**, or fix `APP_URL` and run `docker compose up -d`.

### Uploaded images do not show after changing the address
Signed links depend on the site's address. After fixing it, reload the page: the links are renewed by themselves.

### Uploading a large file fails
The default limit is 10 MB. Change it with `STORAGE_MAX_UPLOAD_MB` in `.env`.

### Semantic search, the assistant or Turnstile does not work
These features are optional and only work once their keys are set (**Mail and keys** in the admin panel, or `.env`).

### The disk is full
- Check the size of the backups: `du -sh backups/*`. Lower `BACKUP_KEEP_DAYS`, or move old backups away (see [Off-server copies](backup.md#off-server-copies-recommended)).
- Remove old Docker images: `docker image prune -f`.

### Pulling `ghcr.io/...` fails with `denied` or `unauthorized`
The image is private where you pull from. Either:
- sign in: `docker login ghcr.io` with a token that has `read:packages`, or
- build the image locally: `docker compose build && docker compose up -d`.

## There is no shell inside the app container

Since 1.2 the app image is built on a distroless image, without a shell or npm, which removes most vulnerabilities. So `docker compose exec app sh` does not work. Run Node directly instead:

```bash
docker compose exec app node -e "console.log(process.version)"
docker compose run --rm migrate node selfhost/scripts/migrate.mjs
```

Backup and `psql` commands run in the `backup` and `db` containers, which have a shell as usual.

---

Still stuck? Open an issue in the repository with the output of `docker compose ps` and `docker compose logs --tail=200 app migrate`. **Remove any password before you post it.**
