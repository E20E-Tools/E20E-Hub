// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

let dir = "";
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "eahub-backups-"));
  vi.stubEnv(
    "APP_ENCRYPTION_KEY",
    "ops-test-root-secret-long-enough-1234567890",
  );
  vi.stubEnv("DATABASE_URL", "postgres://x@localhost/x");
  vi.stubEnv("APP_URL", "http://hub.test");
  vi.stubEnv("BACKUP_DIR", dir);
  const cfg = await import("../server/config");
  cfg.resetSelfhostConfig();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function backup(name: string, files: Record<string, string>) {
  await mkdir(path.join(dir, name), { recursive: true });
  for (const [f, body] of Object.entries(files))
    await writeFile(path.join(dir, name, f), body);
}

describe("releases", () => {
  it("compares versions by number", async () => {
    const { isNewer } = await import("../server/ops");
    expect(isNewer("1.4.10", "1.4.9")).toBe(true);
    expect(isNewer("v2.0.0", "1.9.9")).toBe(true);
    expect(isNewer("1.4.4", "1.4.4")).toBe(false);
    expect(isNewer("1.4.3", "1.4.4")).toBe(false);
    expect(isNewer("1.5.0", "dev")).toBe(false);
  });

  it("reads the latest release, caches it, and stays quiet offline or when off", async () => {
    const ops = await import("../server/ops");
    ops.resetReleaseCache();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        tag_name: "v9.8.7",
        html_url: "https://x/r",
        published_at: "t",
      }),
    );
    expect((await ops.latestRelease(1000))?.version).toBe("9.8.7");
    await ops.latestRelease(2000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    ops.resetReleaseCache();
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await ops.latestRelease(3000)).toBeNull();
    ops.resetReleaseCache();
    vi.stubEnv("UPDATE_CHECK", "false");
    expect(await ops.latestRelease(4000)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("backups", () => {
  it("lists finished backups only, newest first", async () => {
    await backup("2026-11-28_0100", {
      "database.dump": "aa",
      "storage.tar.gz": "bbb",
    });
    await backup("2026-11-29_0100", { "database.dump.enc": "c" });
    await backup("2026-11-30_0100.partial", { "database.dump": "x" });
    await backup("notes", { "database.dump": "x" });
    const { folderBackups } = await import("../server/ops");
    const list = await folderBackups();
    expect(list?.map((b) => b.name)).toEqual([
      "2026-11-29_0100",
      "2026-11-28_0100",
    ]);
    expect(list?.[1]).toMatchObject({
      size: 5,
      takenAt: "2026-11-28T01:00:00Z",
    });
    vi.stubEnv("BACKUP_DIR", "");
    expect(await folderBackups()).toBeNull();
  });

  it("downloads a file only with a valid, unexpired link", async () => {
    await backup("2026-11-29_0100", { "database.dump": "dump-bytes" });
    const ops = await import("../server/ops");
    const link = ops.backupLink("2026-11-29_0100", "database.dump")!;
    const url = new URL(link, "http://hub.test");
    const ok = await ops.serveBackupFile(url);
    expect(ok.status).toBe(200);
    expect(await ok.text()).toBe("dump-bytes");
    expect(ok.headers.get("content-disposition")).toContain(
      "ea-hub-backup-2026-11-29_0100",
    );

    const tampered = new URL(url);
    tampered.searchParams.set("file", "storage.tar.gz");
    expect((await ops.serveBackupFile(tampered)).status).toBe(403);
    const old = new URL(
      ops.backupLink(
        "2026-11-29_0100",
        "database.dump",
        Date.now() - 3600_000,
      )!,
      "http://hub.test",
    );
    expect((await ops.serveBackupFile(old)).status).toBe(403);
    // No paths outside the backups, no other files.
    expect(ops.backupLink("../etc", "database.dump")).toBeNull();
    expect(ops.backupLink("2026-11-29_0100", "../../.env")).toBeNull();
    const traversal = new URL(url);
    traversal.searchParams.set("name", "../2026-11-29_0100");
    expect((await ops.serveBackupFile(traversal)).status).toBe(404);
  });
});

describe("response headers", () => {
  it("removes the Supabase sources from the CSP and keeps the rest", async () => {
    const { selfhostResponse } = await import("../server/headers");
    const csp =
      "default-src 'self'; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.groq.com; img-src 'self'";
    const out = selfhostResponse(
      new Response("x", {
        status: 201,
        headers: { "content-security-policy": csp, "x-a": "1" },
      }),
    );
    expect(out.status).toBe(201);
    expect(out.headers.get("x-a")).toBe("1");
    expect(out.headers.get("content-security-policy")).toBe(
      "default-src 'self'; connect-src 'self' https://api.groq.com; img-src 'self'",
    );
    const plain = new Response("y");
    expect(selfhostResponse(plain)).toBe(plain);
  });
});
