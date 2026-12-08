// @vitest-environment node
import { randomBytes } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  utimes,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  currentPublicKey,
  decryptDir,
  encryptDir,
  keygen,
} from "../../../selfhost/scripts/backup-crypt.mjs";
import {
  isPublicKey,
  KEY_FILE,
  newBackupKeyPair,
  publicKeyOfPrivate,
  syncBackupKeyFile,
} from "../server/backup-key";

const tmp = () => mkdtemp(path.join(tmpdir(), "eahub-key-"));
afterEach(() => vi.unstubAllEnvs());

describe("backup encryption from the admin panel", () => {
  it("makes key pairs that backup-crypt.mjs uses, and checks a pasted private key", async () => {
    const pair = newBackupKeyPair();
    expect(isPublicKey(pair.publicKey)).toBe(true);
    expect(publicKeyOfPrivate(pair.privateKey)).toBe(pair.publicKey);
    expect(publicKeyOfPrivate(` ${pair.privateKey}\n`)).toBe(pair.publicKey);
    expect(publicKeyOfPrivate(newBackupKeyPair().privateKey)).not.toBe(
      pair.publicKey,
    );
    expect(publicKeyOfPrivate(pair.publicKey)).toBeNull();
    expect(publicKeyOfPrivate("ea-hub-backup-key:short")).toBeNull();
    // The script's own pairs are understood too.
    const k = keygen();
    expect(publicKeyOfPrivate(k.privateKey)).toBe(k.publicKey);
    // A backup encrypted with the panel's public key opens with its private key.
    const dir = await tmp();
    const folder = path.join(dir, "2026-12-08_0100");
    await mkdir(folder);
    const data = randomBytes(300_000);
    await writeFile(path.join(folder, "database.dump"), data);
    expect(await encryptDir(dir, pair.publicKey)).toBe(1);
    expect(await decryptDir(folder, pair.privateKey)).toBe(1);
    expect(
      Buffer.compare(await readFile(path.join(folder, "database.dump")), data),
    ).toBe(0);
  });

  it("writes the key in effect to the shared folder, and removes it when off", async () => {
    const dir = await tmp();
    const { publicKey } = newBackupKeyPair();
    vi.stubEnv("BACKUP_PUBLIC_KEY", publicKey);
    await syncBackupKeyFile(dir);
    expect((await readFile(path.join(dir, KEY_FILE), "utf8")).trim()).toBe(
      publicKey,
    );
    vi.stubEnv("BACKUP_PUBLIC_KEY", "");
    await syncBackupKeyFile(dir);
    expect(await readdir(dir)).toEqual([]);
    // No shared folder (Kubernetes): nothing to do.
    await syncBackupKeyFile(undefined);
  });

  it("the watcher takes .env first, else the panel's file, and ignores a broken key", async () => {
    const dir = await tmp();
    const file = path.join(dir, KEY_FILE);
    const a = keygen();
    const b = keygen();
    expect(await currentPublicKey("", file)).toBeNull();
    await writeFile(file, `${b.publicKey}\n`);
    expect(await currentPublicKey("", file)).toBe(b.publicKey);
    expect(await currentPublicKey(a.publicKey, file)).toBe(a.publicKey);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await writeFile(file, "ea-hub-backup-pub:nope\n");
    expect(await currentPublicKey("", file)).toBeNull();
  });

  it("leaves a decrypted backup for a day (time to restore), then removes the plain files", async () => {
    const dir = await tmp();
    const k = keygen();
    const folder = path.join(dir, "2026-12-08_0100");
    await mkdir(folder);
    await writeFile(path.join(folder, "database.dump"), randomBytes(1000));
    await encryptDir(dir, k.publicKey);
    await decryptDir(folder, k.privateKey);
    expect((await readdir(folder)).sort()).toEqual([
      ".decrypted",
      "database.dump",
      "database.dump.enc",
    ]);
    expect(await encryptDir(dir, k.publicKey)).toBe(0);
    expect(await readdir(folder)).toContain("database.dump");
    const old = new Date(Date.now() - 25 * 3600_000);
    await utimes(path.join(folder, ".decrypted"), old, old);
    await encryptDir(dir, k.publicKey);
    expect(await readdir(folder)).toEqual(["database.dump.enc"]);
  });
});
