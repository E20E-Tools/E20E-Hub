/**
 * Restoring an encrypted backup from the admin panel (Docker Compose).
 *
 * The admin types the backup private key with the restore. The app decrypts the backup into the
 * folder it shares with the backup service (incoming/decrypted-<name>); the backup service
 * restores those files as rows only (as it does with uploads) and removes them. The key is only
 * held in memory for this request: never stored, logged or recorded, and never part of an error
 * message. The encrypted backup itself is not changed.
 */
import { mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { decryptFile } from "../../../selfhost/scripts/backup-crypt.mjs";
import { publicKeyOfPrivate } from "./backup-key";
import { incomingDir, JobError, recentJobs } from "./backup-jobs";
import { backupDir } from "./ops";

const BACKUP_NAME = /^\d{4}-\d{2}-\d{2}_\d{4}$/;

const copyDir = (name: string) => path.join(incomingDir(), `decrypted-${name}`);
const isFile = (p: string) =>
  stat(p).then(
    (s) => s.isFile(),
    () => false,
  );

let preparing = false;

export async function dropDecrypted(name: string): Promise<void> {
  if (BACKUP_NAME.test(name))
    await rm(copyDir(name), { recursive: true, force: true });
}

/** Decrypts backup `name` for a restore. Nothing to do when its files are not encrypted. */
export async function stageDecrypted(
  name: string,
  privateKey: string,
): Promise<void> {
  const root = backupDir();
  if (!root || !BACKUP_NAME.test(name)) throw new JobError("choose a backup");
  const folder = path.join(root, name);
  if (
    (await isFile(path.join(folder, "database.dump"))) ||
    !(await isFile(path.join(folder, "database.dump.enc")))
  )
    return;
  if (!publicKeyOfPrivate(privateKey))
    throw new JobError(
      "that is not a backup private key (it starts with ea-hub-backup-key:)",
    );
  const running = (await recentJobs(5)).some(
    (j) => j.status === "pending" || j.status === "running",
  );
  if (preparing || running)
    throw new JobError("another task is still running: wait for it");
  preparing = true;
  const target = copyDir(name);
  try {
    await rm(target, { recursive: true, force: true });
    await mkdir(target, { recursive: true, mode: 0o750 });
    for (const file of ["database.dump", "storage.tar.gz"]) {
      const enc = path.join(folder, `${file}.enc`);
      if (await isFile(enc))
        await decryptFile(enc, path.join(target, file), privateKey.trim());
    }
  } catch (e) {
    await rm(target, { recursive: true, force: true });
    throw new JobError(
      (e as NodeJS.ErrnoException).code === "ENOSPC"
        ? "not enough disk space to decrypt this backup"
        : "this private key does not open this backup (or the backup file is damaged)",
    );
  } finally {
    preparing = false;
  }
}
