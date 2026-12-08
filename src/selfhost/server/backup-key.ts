/**
 * Backup encryption from the admin panel (Docker Compose).
 *
 * The keys are those of selfhost/scripts/backup-crypt.mjs (X25519, same text format). The panel:
 *   1. asks for a new key pair (newBackupKeyPair): the private key is shown once in the browser
 *      and never stored, logged or recorded here;
 *   2. turns encryption on only when the admin pastes that private key back
 *      (publicKeyOfPrivate must give the same public key), so it was saved for sure;
 *   3. stores only the public key, as the panel setting BACKUP_PUBLIC_KEY (integrations.ts).
 *
 * The app cannot write ./backups (read-only for it). It writes the public key, which is not a
 * secret, into the uploads folder it shares with the backup services (BACKUP_INCOMING): the
 * backup-crypt service (backup-crypt.mjs watch) reads it from there and encrypts each finished
 * backup within a minute; the optional rclone "offsite" service reads it to copy only encrypted
 * files. A key in .env (BACKUP_PUBLIC_KEY) always wins.
 */
import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
} from "node:crypto";
import { rm, writeFile, readFile, rename } from "node:fs/promises";
import path from "node:path";

const PUB_PREFIX = "ea-hub-backup-pub:";
const KEY_PREFIX = "ea-hub-backup-key:";
/** DER prefix of a raw X25519 private key (RFC 8410). */
const PKCS8 = Buffer.from("302e020100300506032b656e04220420", "hex");

export const PUBLIC_KEY_FORMAT = /^ea-hub-backup-pub:[A-Za-z0-9_-]{43}$/;
const PRIVATE_KEY_FORMAT = /^ea-hub-backup-key:[A-Za-z0-9_-]{43}$/;

/** The name of the key file in the shared uploads folder. */
export const KEY_FILE = ".backup-public-key";

export function newBackupKeyPair(): { publicKey: string; privateKey: string } {
  const { publicKey, privateKey } = generateKeyPairSync("x25519");
  return {
    publicKey: PUB_PREFIX + String(publicKey.export({ format: "jwk" }).x),
    privateKey: KEY_PREFIX + String(privateKey.export({ format: "jwk" }).d),
  };
}

/** The public key that belongs to a private key; null when it is not one. */
export function publicKeyOfPrivate(text: string): string | null {
  const t = text.trim();
  if (!PRIVATE_KEY_FORMAT.test(t)) return null;
  const raw = Buffer.from(t.slice(KEY_PREFIX.length), "base64url");
  if (raw.length !== 32) return null;
  try {
    const priv = createPrivateKey({
      key: Buffer.concat([PKCS8, raw]),
      format: "der",
      type: "pkcs8",
    });
    return (
      PUB_PREFIX + String(createPublicKey(priv).export({ format: "jwk" }).x)
    );
  } catch {
    return null;
  }
}

export function isPublicKey(text: string): boolean {
  if (!PUBLIC_KEY_FORMAT.test(text)) return false;
  return Buffer.from(text.slice(PUB_PREFIX.length), "base64url").length === 32;
}

/**
 * Puts the public key in effect (process.env, from .env or the panel) into the shared uploads
 * folder, or removes the file when encryption is off. Only where that folder exists (Docker
 * Compose); errors are logged, not thrown.
 */
export async function syncBackupKeyFile(
  dir = process.env["BACKUP_INCOMING"]?.trim(),
): Promise<void> {
  if (!dir) return;
  const file = path.join(dir, KEY_FILE);
  const key = process.env["BACKUP_PUBLIC_KEY"]?.trim() ?? "";
  try {
    const current = (await readFile(file, "utf8").catch(() => "")).trim();
    if (current === key) return;
    if (!key) {
      await rm(file, { force: true });
      return;
    }
    const tmp = `${file}.${randomUUID()}.tmp`; // two saves may run at once
    await writeFile(tmp, `${key}\n`, { mode: 0o644 });
    await rename(tmp, file);
  } catch (e) {
    console.error(
      `[selfhost] could not write the backup encryption key file: ${(e as Error)?.message ?? e}`,
    );
  }
}
