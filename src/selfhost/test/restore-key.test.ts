// @vitest-environment node
import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { encryptDir, keygen } from "../../../selfhost/scripts/backup-crypt.mjs";

const state = vi.hoisted(() => ({
  backups: "",
  incoming: "",
  jobs: [] as { status: string }[],
}));
vi.mock("../server/ops", () => ({ backupDir: () => state.backups }));
vi.mock("../server/backup-jobs", () => ({
  JobError: class JobError extends Error {},
  incomingDir: () => state.incoming,
  recentJobs: async () => state.jobs,
}));

import { dropDecrypted, stageDecrypted } from "../server/restore-key";

const NAME = "2026-12-08_0100";
const keys = keygen();
const dump = randomBytes(200_000);
const files = randomBytes(1000);

beforeEach(async () => {
  state.backups = await mkdtemp(path.join(tmpdir(), "eahub-bk-"));
  state.incoming = await mkdtemp(path.join(tmpdir(), "eahub-in-"));
  state.jobs = [];
  const folder = path.join(state.backups, NAME);
  await mkdir(folder);
  await writeFile(path.join(folder, "database.dump"), dump);
  await writeFile(path.join(folder, "storage.tar.gz"), files);
  await encryptDir(state.backups, keys.publicKey);
});

const copy = () => path.join(state.incoming, `decrypted-${NAME}`);

describe("restoring an encrypted backup from the panel", () => {
  it("decrypts into the shared folder and leaves the backup encrypted", async () => {
    await stageDecrypted(NAME, ` ${keys.privateKey}\n`);
    expect(
      Buffer.compare(await readFile(path.join(copy(), "database.dump")), dump),
    ).toBe(0);
    expect(
      Buffer.compare(
        await readFile(path.join(copy(), "storage.tar.gz")),
        files,
      ),
    ).toBe(0);
    expect((await readdir(path.join(state.backups, NAME))).sort()).toEqual([
      "database.dump.enc",
      "storage.tar.gz.enc",
    ]);
    await dropDecrypted(NAME);
    expect(await readdir(state.incoming)).toEqual([]);
  });

  it("refuses a wrong key without naming it, and leaves nothing behind", async () => {
    const other = keygen().privateKey;
    const error = await stageDecrypted(NAME, other).catch((e: Error) => e);
    expect((error as Error).message).toContain("does not open");
    expect((error as Error).message).not.toContain(other);
    expect(await readdir(state.incoming)).toEqual([]);
    await expect(stageDecrypted(NAME, "hello")).rejects.toThrow(
      "not a backup private key",
    );
    await expect(stageDecrypted("../x", keys.privateKey)).rejects.toThrow(
      "choose a backup",
    );
  });

  it("waits for a running task", async () => {
    state.jobs = [{ status: "running" }];
    await expect(stageDecrypted(NAME, keys.privateKey)).rejects.toThrow(
      "still running",
    );
    expect(await readdir(state.incoming)).toEqual([]);
  });
});
