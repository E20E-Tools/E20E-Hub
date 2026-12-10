# Backup and restore

## What is backed up

Each backup is a folder named after its date and time (UTC), for example `backups/2026-12-01_0100/`, holding:

| File | Contents |
|---|---|
| `database.dump` | The whole database: content, orders, accounts and settings |
| `storage.tar.gz` | Uploaded files: logos, product images and attachments |

> Also keep the `.env` file somewhere safe outside the server. Without the `APP_ENCRYPTION_KEY` in it, the saved encrypted keys cannot be read after a restore.

## Docker Compose

Backups run **automatically every day** at `BACKUP_HOUR_UTC` (default 01:00 UTC) and the last `BACKUP_KEEP_DAYS` days are kept (default 14). They are saved in the `backups/` folder next to the project.

| What | Command |
|---|---|
| Back up now | `docker compose exec backup sh /backup/backup.sh now` |
| List backups | `docker compose exec backup sh /backup/backup.sh list` |
| Test a restore now | `docker compose exec backup sh /backup/backup.sh verify` |

The backups are also listed in the admin panel (**Settings → Application health → Backups**), where you can do all of this without a command:

- **Back up now** and **Test restoring the newest backup**.
- **Restore a backup:** choose it, type its name and your password to confirm. A backup of the current data is taken first (so you can go back), and the site shows a maintenance page for a few minutes, then comes back by itself.
- **Upload a backup from another server:** a `database.dump` file (and optionally `storage.tar.gz`). The files are checked, then listed as a new backup.
  - An uploaded backup is restored as **rows only**, into this site's own tables. Nothing else in the file runs: no table definitions, functions or constraints, which pg_restore would run with full database rights. All rows come back, or none (the restore stops and nothing changes).
  - So it must come from the **same E20E-Hub version** as this server, and hold only this site's tables.
  - To restore one from another version, and only if you trust where the file comes from, restore it in full on the server. It asks you to type the backup's name, backs up the data as it is now first, and then tells you to run `docker compose up -d`, which brings the database up to this version:
    ```bash
    docker compose exec backup sh /backup/backup.sh restore-upload 2026-12-01_0100
    ```
- **Download** any file, and see the **recent tasks** with their status.

The backup service runs these tasks within seconds (the app never gets access to Docker). On Kubernetes, OpenShift and the cloud services, backups are handled with the platform's own tools: see [Platforms](platforms.md).

### Weekly restore test

Every Sunday after the daily backup (`BACKUP_VERIFY_DAY`: 0 = Sunday … 6, or `off`), the newest backup is restored into a temporary database, compared with the live one, and the temporary database is dropped. Your data is not touched. The result shows next to each backup in the admin panel, and admins get an e-mail if it fails. With encryption on, that backup is tested just before it is encrypted. A backup that is already encrypted cannot be tested on the server, because the private key is not there: testing it shows the result from before encryption, if there is one.

**Copy the `backups/` folder somewhere else regularly** (see [Off-server copies](#off-server-copies-recommended)). A backup on the same server does not protect you if the server is lost.

### Restore on the same server

```bash
docker compose stop app cron                              # stop the site for a moment
docker compose exec backup sh /backup/backup.sh list      # pick the backup's name
docker compose exec backup sh /backup/backup.sh restore 2026-12-01_0100
docker compose start app cron
```

### Move to a new server

1. On the new server: install Docker, get the project, and copy the old `.env` **unchanged** and the `backups/` folder to it.
2. Prepare an empty database:
   ```bash
   docker compose up -d db
   docker compose run --rm migrate
   ```
3. Restore the backup:
   ```bash
   docker compose up -d backup
   docker compose exec backup sh /backup/backup.sh restore <backup-name>
   ```
4. Start the rest:
   ```bash
   docker compose up -d
   ```

## Helm / Kubernetes

A CronJob named `ea-hub-backup` runs every day and saves the backups on the `ea-hub-backups` volume. The list of backups and the weekly restore test result (`backup.verifyDay`) show in the admin panel and in the e-mail alerts; downloads and restores use the commands below.

```bash
# back up now
kubectl -n ea-hub create job --from=cronjob/ea-hub-backup backup-now
# restore: stop the app, then run a restore container on the same volume
kubectl -n ea-hub scale deploy/ea-hub --replicas=0
kubectl -n ea-hub run restore --rm -it --restart=Never --image=postgres:16-alpine \
  --overrides='{"spec":{"containers":[{"name":"restore","image":"postgres:16-alpine","stdin":true,"tty":true,
  "command":["sh"],"env":[{"name":"PGHOST","value":"ea-hub-postgres"},{"name":"PGUSER","value":"postgres"},
  {"name":"PGDATABASE","value":"eahub"},{"name":"PGPASSWORD","valueFrom":{"secretKeyRef":{"name":"ea-hub","key":"postgres-password"}}}],
  "volumeMounts":[{"name":"b","mountPath":"/backups"},{"name":"s","mountPath":"/backup"}]}],
  "volumes":[{"name":"b","persistentVolumeClaim":{"claimName":"ea-hub-backups"}},{"name":"s","configMap":{"name":"ea-hub-backup"}}]}}'
# inside the container:  sh /backup/backup.sh list   then   sh /backup/backup.sh restore <backup-name>
kubectl -n ea-hub scale deploy/ea-hub --replicas=1
```

To copy a backup to your computer, use `kubectl cp` from a pod that mounts the `ea-hub-backups` volume.

## Encrypted backups

Every backup can be encrypted with a public key, so only whoever holds the private key can read it, even if the server or the off-server storage leaks.

**Docker Compose, from the admin panel (easiest):** Settings → Application health → Mail and keys → **Backup encryption** → **Turn on backup encryption**. The private key is shown once: save it in a password manager or a vault, then paste it back to confirm. The server keeps only the public key, the `backup-crypt` service encrypts every backup within a minute (the existing ones too) and removes the plain files, and only encrypted files are copied off the server. A `BACKUP_PUBLIC_KEY` in `.env` wins over the panel. Copies sent off the server before you turned it on stay unencrypted there.

**From the command line:**

1. **Create a key pair once:**
   ```bash
   docker compose run --rm --no-deps migrate node selfhost/scripts/backup-crypt.mjs keygen
   ```
   Keep `BACKUP_PRIVATE_KEY` off the server, in a password manager or a vault: restores need it, and it cannot be recovered if lost.
2. **Turn encryption on:**
   - **Docker Compose:** put `BACKUP_PUBLIC_KEY=…` in `.env`, then `docker compose up -d`.
   - **Helm:** set `backup.encryption.publicKey`: an encryption step runs after the backup and before the off-server copy.

**To restore from the admin panel (Docker Compose):** choose the backup under **Restore a backup** and, when asked, paste the private key. It is used for that restore only and is not stored; the backup stays encrypted. The backup must be of the same E20E-Hub version as the server.

**To restore from the command line:** decrypt the backup first, then restore it as usual. A decrypted backup is left as it is for a day, then the plain files are removed again.

```bash
docker compose run --rm -e BACKUP_PRIVATE_KEY='…' backup-crypt \
  node selfhost/scripts/backup-crypt.mjs decrypt-dir /backups/<backup-name>
docker compose exec backup sh /backup/backup.sh restore <backup-name>
```

Encryption uses X25519 and AES-256-GCM, and detects any change to or truncation of a file.

## Off-server copies (recommended)

Backups kept on the server itself are lost with the server. Every backup can be copied automatically to storage outside it.

**The easiest way, from the admin panel (Docker Compose):** **Settings → Application health → Mail and keys → Off-server backup copies**. Choose the **Destination**, fill in its settings, press **Save**, then **Test off-server storage**. The destinations:

| Destination | What you enter | Note |
| --- | --- | --- |
| S3 storage | Bucket, both keys (and the endpoint, except for AWS) | AWS, Backblaze B2, Cloudflare R2, Wasabi, MinIO. Large files go up in parts |
| SFTP (SSH server) | Server, port, user, a password or an SSH private key, folder | The first test shows the **server's key** and its SHA256 fingerprint. Compare it with the server's administrator, then press **Trust this key**. Nothing is sent before that, and if the key ever changes, copies stop and you are alerted |
| SMB (Windows share or NAS) | Server, user, password, optional domain, and `share/folder` | Synology, QNAP, Windows shares |
| WebDAV | URL, user, password, folder | Nextcloud and ownCloud: `https://<server>/remote.php/dav/files/<user>`, preferably with an app password |
| Folder on the server (NFS or a second disk) | A folder inside the mounted folder (optional) | Mount it once on the server (below). A folder on the backups' own disk is refused, so a copy never counts as off-server while it sits next to the original |

**Mount NFS (or a second disk) once**, from the E20E-Hub folder on the server:

```bash
sudo ./selfhost/scripts/mount-offsite.sh nfs 10.0.0.5:/exports/backups   # an NFS share
sudo ./selfhost/scripts/mount-offsite.sh disk /dev/sdb1                  # or a second disk
sudo ./selfhost/scripts/mount-offsite.sh status                          # status
sudo ./selfhost/scripts/mount-offsite.sh remove                          # remove it
```

The script mounts it at `./offsite-folder`, adds it to `/etc/fstab` (with `nofail`, so the server still starts when the share is away, and mounted before Docker starts), checks that the app (uid 1000) can write there, then restarts the app so it sees the mount. On the NFS server, the export must be owned by uid 1000 or exported with `rw,all_squash,anonuid=1000,anongid=0`. Then choose **Folder on the server** in the panel and press **Test off-server storage**.

Every backup is copied each hour; **Copy now** copies right away. "Copied off the server" shows next to each backup, and admins get an e-mail when a copy fails. With encryption on, only the encrypted files leave the server. When you change the destination, every backup counts as not copied there yet, and they are all copied to the new one.

**Old copies there:** set **Delete copies there after (days)** (at least 7) and save. Every hour, backup folders older than that are deleted at the destination, for every kind of destination. Three safeguards: the newest 3 copies always stay, nothing is deleted while new copies stop arriving (when no copy there is newer than that number of days), and only backup folders (named like `2026-12-01_0100`) are touched, never other files. Empty (the default) keeps every copy. **Copy now** also deletes and says what it deleted.

On S3 you can use a lifecycle rule on the bucket instead (for example delete after 90 days); either way, add removal of incomplete multipart uploads after 7 days.

**Or with rclone from `.env` (Docker Compose, and storage other than S3 such as Azure Blob):** add to `.env`:

```bash
COMPOSE_PROFILES=offsite
OFFSITE_PATH=my-bucket/ea-hub
OFFSITE_TYPE=s3
OFFSITE_PROVIDER=AWS          # or Minio, or Other for any S3-compatible service
OFFSITE_REGION=eu-central-1
OFFSITE_ENDPOINT=             # only when not AWS, e.g. https://minio.example.com
OFFSITE_ACCESS_KEY_ID=...
OFFSITE_SECRET_ACCESS_KEY=...
```

Then run `docker compose up -d`. The `offsite` service copies `./backups` to the bucket every hour.

**Helm:** turn on `backup.offsite`. The details are in `values.yaml` and in [Kubernetes → Backup](deploy-kubernetes.md#backup).

To restore from an off-server copy, copy the backup's folder back into `backups` (for example with `rclone copy`), then follow the restore steps above.
