#!/usr/bin/env bash
# Mounts a place outside this server's disk at ./offsite-folder, for off-server backup copies
# to "Folder on the server" (Settings → Application health → Mail and keys). Docker Compose.
#
#   sudo selfhost/scripts/mount-offsite.sh nfs <server>:/<export> [mount options]
#   sudo selfhost/scripts/mount-offsite.sh disk /dev/sdb1          a second disk (or USB disk)
#   sudo selfhost/scripts/mount-offsite.sh status
#   sudo selfhost/scripts/mount-offsite.sh remove                    unmount, forget the mount
#
# The mount is added to /etc/fstab (nofail: the server still starts when the share is away),
# checked to be writable by the app (uid 1000), and the app is restarted to see it. Then
# choose "Folder on the server" in the panel and press "Test off-server storage".
#
# The NFS server must let uid 1000 write: either the export folder is owned by uid 1000, or
# the export maps every user to it (Linux /etc/exports: rw,all_squash,anonuid=1000,anongid=0).
set -euo pipefail
cd "$(dirname "$0")/../.."
log() { echo "[offsite] $*"; }
die() { echo "[offsite] $*" >&2; exit 1; }
[ -f docker-compose.yml ] || die "run this from the E20E-Hub folder"

DIR=$PWD/offsite-folder
if [ -f .env ]; then
  custom=$(grep -E '^OFFSITE_FOLDER=' .env | tail -n 1 | cut -d= -f2- || true)
  case "$custom" in /*) DIR=$custom ;; ./*) DIR=$PWD/${custom#./} ;; esac
fi
WHAT=${1:-status}
APP_UID=1000

[ "$WHAT" = status ] || [ "$(id -u)" = 0 ] || die "run it with sudo"

running() { docker compose ps -q app 2>/dev/null | grep -q .; }

writable() { # the app writes and removes a file there (as itself, uid 1000, inside its container)
  if running; then
    docker compose exec -T app node -e \
      "const f=require('fs'),p='/offsite-folder/.ea-hub-write-test';f.writeFileSync(p,'ok');f.unlinkSync(p)" \
      >/dev/null 2>&1
  elif command -v setpriv >/dev/null 2>&1; then
    setpriv --reuid=$APP_UID --regid=0 --clear-groups sh -c \
      "echo ok > '$DIR/.ea-hub-write-test' && rm -f '$DIR/.ea-hub-write-test'" 2>/dev/null
  else
    return 1
  fi
}

restart_app() { # the app sees a mount made after it started only once restarted
  if running; then
    log "restarting the app so it sees the change (a few seconds)"
    docker compose up -d --force-recreate --no-deps app >/dev/null
  fi
}

add_fstab() { # source type options
  local line="$1 $DIR $2 $3 0 0"
  sed -i "\|[[:space:]]${DIR}[[:space:]]|d" /etc/fstab
  echo "$line" >> /etc/fstab
  command -v systemctl >/dev/null 2>&1 && systemctl daemon-reload || true
}

finish() {
  restart_app
  if ! writable; then
    chown $APP_UID:0 "$DIR" 2>/dev/null || true
    chmod 2770 "$DIR" 2>/dev/null || true
  fi
  if ! writable; then
    umount "$DIR" || true
    sed -i "\|[[:space:]]${DIR}[[:space:]]|d" /etc/fstab
    restart_app
    die "mounted, but the app's user (uid $APP_UID) cannot write there. On the NFS server, own the export folder by uid $APP_UID or export it with rw,all_squash,anonuid=$APP_UID,anongid=0, then run this again."
  fi
  log "done: $DIR is mounted and writable"
  log "now: Settings → Application health → Mail and keys → Off-server backup copies → Folder on the server → Save → Test off-server storage"
}

case "$WHAT" in
  status)
    if mountpoint -q "$DIR" 2>/dev/null; then
      log "$DIR is mounted: $(findmnt -no SOURCE,FSTYPE "$DIR" | tr -s ' ')"
      if [ "$(id -u)" = 0 ]; then
        if writable; then log "the app can write there"; else log "the app (uid $APP_UID) cannot write there"; fi
      fi
    else
      log "$DIR is not mounted: copies to 'Folder on the server' are refused until it is"
    fi
    ;;
  nfs)
    SRC=${2:?usage: mount-offsite.sh nfs <server>:/<export> [options]}
    case "$SRC" in *:/*) ;; *) die "the share looks like server:/export (got: $SRC)" ;; esac
    OPTS=${3:-rw,hard,timeo=600,retrans=3}
    if ! command -v mount.nfs >/dev/null 2>&1; then
      log "installing the NFS client"
      if command -v apt-get >/dev/null 2>&1; then DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nfs-common >/dev/null
      elif command -v dnf >/dev/null 2>&1; then dnf install -y -q nfs-utils >/dev/null
      elif command -v yum >/dev/null 2>&1; then yum install -y -q nfs-utils >/dev/null
      else die "install the NFS client (nfs-common / nfs-utils) first"; fi
    fi
    mkdir -p "$DIR"
    mountpoint -q "$DIR" && die "$DIR is already mounted (remove it first: mount-offsite.sh remove)"
    log "mounting $SRC at $DIR"
    mount -t nfs -o "$OPTS" "$SRC" "$DIR" || die "could not mount $SRC (is the server reachable, and does it export this folder to this server's address?)"
    # Mounted before Docker starts after a reboot, so the app never binds the empty folder.
    add_fstab "$SRC" nfs "$OPTS,_netdev,nofail,x-systemd.before=docker.service,x-systemd.mount-timeout=60"
    finish
    ;;
  disk)
    DEV=${2:?usage: mount-offsite.sh disk /dev/sdXN}
    [ -b "$DEV" ] || die "$DEV is not a disk partition (see: lsblk)"
    FSTYPE=$(blkid -o value -s TYPE "$DEV" || true)
    [ -n "$FSTYPE" ] || die "$DEV has no file system: format it first, for example: mkfs.ext4 $DEV (this erases it)"
    UUID=$(blkid -o value -s UUID "$DEV")
    mkdir -p "$DIR"
    mountpoint -q "$DIR" && die "$DIR is already mounted (remove it first: mount-offsite.sh remove)"
    mount "$DEV" "$DIR"
    add_fstab "UUID=$UUID" "$FSTYPE" "defaults,nofail,x-systemd.before=docker.service,x-systemd.mount-timeout=60"
    finish
    ;;
  remove)
    if mountpoint -q "$DIR"; then umount "$DIR"; fi
    sed -i "\|[[:space:]]${DIR}[[:space:]]|d" /etc/fstab
    restart_app
    log "unmounted; choose another off-server destination in the panel"
    ;;
  *) die "usage: mount-offsite.sh nfs <server>:/<export> | disk <device> | status | remove" ;;
esac
