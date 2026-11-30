// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

/** selfhost.backups / selfhost.alerts in memory. */
const rows = new Map<
  string,
  { offsite_at?: boolean; offsite_detail?: string }
>();
let locked = false;
let target: string | undefined;
vi.mock("../server/db", () => ({
  db: () => ({
    unsafe: async (q: string, p: unknown[] = []) => {
      if (q.includes("set offsite_at = null")) {
        for (const r of rows.values()) r.offsite_at = false;
        return [];
      }
      if (q.includes("where kind = 'offsite:target'"))
        return target ? [{ detail: target }] : [];
      if (q.includes("'offsite:target', $1")) {
        target = String(p[0]);
        return [];
      }
      if (q.includes("where offsite_at is not null"))
        return [...rows]
          .filter(([, r]) => r.offsite_at)
          .map(([name]) => ({ name }));
      if (q.includes("'job:offsite', 'running'")) {
        if (locked) return [];
        locked = true;
        return [{ kind: "job:offsite" }];
      }
      if (q.includes("detail = 'idle'")) {
        locked = false;
        return [];
      }
      if (q.includes("offsite_at) values"))
        rows.set(String(p[0]), { offsite_at: true });
      else if (q.includes("offsite_detail) values"))
        rows.set(String(p[0]), { offsite_detail: String(p[2]) });
      return [];
    },
  }),
}));

/** A fake S3: objects by key, multipart uploads, a switch to fail parts. */
const objects = new Map<string, number>();
const uploads = new Map<string, Buffer[]>();
let failParts = false;
let aborted = 0;
const calls: string[] = [];
function s3(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(String(input));
  const key = decodeURIComponent(url.pathname.replace(/^\/bucket\//, ""));
  const method = init?.method ?? "GET";
  const body = init?.body
    ? Buffer.from(init.body as Uint8Array)
    : Buffer.alloc(0);
  calls.push(`${method} ${key}${url.search}`);
  const p = url.searchParams;
  if (method === "HEAD")
    return Promise.resolve(
      objects.has(key)
        ? new Response(null, {
            headers: { "content-length": String(objects.get(key)) },
          })
        : new Response(null, { status: 404 }),
    );
  if (method === "POST" && p.has("uploads")) {
    uploads.set("u1", []);
    return Promise.resolve(new Response("<x><UploadId>u1</UploadId></x>"));
  }
  if (method === "PUT" && p.has("partNumber")) {
    if (failParts)
      return Promise.resolve(
        new Response("<Error><Code>SlowDown</Code></Error>", { status: 503 }),
      );
    uploads.get(p.get("uploadId")!)!.push(body);
    return Promise.resolve(
      new Response("", { headers: { etag: `"e${p.get("partNumber")}"` } }),
    );
  }
  if (method === "POST" && p.has("uploadId")) {
    const parts = uploads.get(p.get("uploadId")!)!;
    objects.set(
      key,
      parts.reduce((a, b) => a + b.length, 0),
    );
    return Promise.resolve(new Response("<CompleteMultipartUploadResult/>"));
  }
  if (method === "DELETE" && p.has("uploadId")) {
    aborted++;
    return Promise.resolve(new Response(null, { status: 204 }));
  }
  if (method === "PUT") {
    objects.set(key, body.length);
    return Promise.resolve(new Response(""));
  }
  if (method === "DELETE") {
    objects.delete(key);
    return Promise.resolve(new Response(null, { status: 204 }));
  }
  return Promise.resolve(new Response(null, { status: 400 }));
}

let dir = "";
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "eahub-offsite-"));
  rows.clear();
  objects.clear();
  uploads.clear();
  calls.length = 0;
  failParts = false;
  aborted = 0;
  locked = false;
  target = undefined;
  vi.stubEnv("BACKUP_DIR", dir);
  vi.stubEnv("OFFSITE_S3_BUCKET", "bucket");
  vi.stubEnv("OFFSITE_S3_ACCESS_KEY_ID", "AKIDEXAMPLE");
  vi.stubEnv("OFFSITE_S3_SECRET_ACCESS_KEY", "secret-example");
  vi.stubEnv("OFFSITE_S3_ENDPOINT", "https://s3.test");
  vi.stubEnv("OFFSITE_S3_PREFIX", "");
  vi.spyOn(globalThis, "fetch").mockImplementation(s3 as typeof fetch);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function backup(name: string, files: Record<string, number>) {
  await mkdir(path.join(dir, name), { recursive: true });
  for (const [f, size] of Object.entries(files))
    await writeFile(path.join(dir, name, f), Buffer.alloc(size, 7));
}
const later = Date.parse("2026-12-01T00:00:00Z");

describe("off-server backup copies", () => {
  it("copies each backup once, skipping files already there", async () => {
    await backup("2026-11-30_0100", {
      "database.dump": 1000,
      "storage.tar.gz": 2000,
    });
    const { runOffsite } = await import("../server/offsite");
    expect((await runOffsite(later)).copied).toEqual(["2026-11-30_0100"]);
    expect(objects.get("ea-hub-backups/2026-11-30_0100/database.dump")).toBe(
      1000,
    );
    expect(objects.get("ea-hub-backups/2026-11-30_0100/storage.tar.gz")).toBe(
      2000,
    );
    expect(rows.get("2026-11-30_0100")?.offsite_at).toBe(true);
    calls.length = 0;
    expect((await runOffsite(later)).copied).toEqual([]);
    expect(calls).toEqual([]); // recorded as copied: nothing to check again
  });

  it("uploads a large file in parts", async () => {
    await backup("2026-11-30_0100", { "database.dump": 64 * 1024 * 1024 + 10 });
    const { runOffsite } = await import("../server/offsite");
    await runOffsite(later);
    expect(objects.get("ea-hub-backups/2026-11-30_0100/database.dump")).toBe(
      64 * 1024 * 1024 + 10,
    );
    expect(calls.filter((c) => c.includes("partNumber"))).toHaveLength(2);
  });

  it("aborts a failed multipart upload and records why", async () => {
    await backup("2026-11-30_0100", { "database.dump": 64 * 1024 * 1024 + 10 });
    failParts = true;
    const { runOffsite } = await import("../server/offsite");
    expect((await runOffsite(later)).copied).toEqual([]);
    expect(aborted).toBe(1);
    expect(rows.get("2026-11-30_0100")?.offsite_detail).toMatch(/503 SlowDown/);
    expect(locked).toBe(false);
  });

  it("sends only the encrypted files when backups are encrypted, and waits for a fresh one", async () => {
    await backup("2026-11-30_0100", {
      "database.dump.enc": 10,
      "storage.tar.gz.enc": 20,
    });
    await backup("2026-12-01_0000", { "database.dump": 10 });
    const { runOffsite } = await import("../server/offsite");
    // 2026-12-01_0000 is 5 minutes old: not yet (encryption replaces its files first).
    expect((await runOffsite(later + 5 * 60_000)).copied).toEqual([
      "2026-11-30_0100",
    ]);
    expect([...objects.keys()].sort()).toEqual([
      "ea-hub-backups/2026-11-30_0100/database.dump.enc",
      "ea-hub-backups/2026-11-30_0100/storage.tar.gz.enc",
    ]);
  });

  it("does nothing without settings, and tests the connection", async () => {
    await backup("2026-11-30_0100", { "database.dump": 10 });
    const { runOffsite, testOffsite } = await import("../server/offsite");
    expect((await testOffsite()).ok).toContain("bucket/ea-hub-backups/");
    expect(objects.size).toBe(0); // the test object is removed again
    vi.stubEnv("OFFSITE_S3_BUCKET", "");
    expect((await runOffsite(later)).copied).toEqual([]);
    await expect(testOffsite()).rejects.toThrow(/bucket/);
  });
});

describe("a new destination", () => {
  it("counts every backup as not copied again", async () => {
    await backup("2026-11-30_0100", { "database.dump": 10 });
    const { runOffsite } = await import("../server/offsite");
    expect((await runOffsite(later)).copied).toEqual(["2026-11-30_0100"]);
    expect((await runOffsite(later)).copied).toEqual([]);
    vi.stubEnv("OFFSITE_S3_PREFIX", "elsewhere");
    expect((await runOffsite(later)).copied).toEqual(["2026-11-30_0100"]);
    expect(objects.has("elsewhere/2026-11-30_0100/database.dump")).toBe(true);
  });
});

describe("encryption and busy rounds", () => {
  it("with encryption on, never sends a plain file, even before it is encrypted", async () => {
    vi.stubEnv("BACKUP_PUBLIC_KEY", "age1example");
    await backup("2026-11-30_0100", {
      "database.dump": 10,
      "storage.tar.gz": 20,
    });
    const { runOffsite } = await import("../server/offsite");
    expect((await runOffsite(later)).copied).toEqual([]);
    expect(objects.size).toBe(0);
  });

  it("says busy while another round holds the lock", async () => {
    await backup("2026-11-30_0100", { "database.dump": 10 });
    locked = true;
    const { runOffsite } = await import("../server/offsite");
    expect(await runOffsite(later)).toEqual({ copied: [], busy: true });
  });
});

describe("backup list", () => {
  it("merges the folder with the database history", async () => {
    const { mergeBackups } = await import("../server/ops");
    const row = (name: string, extra: object = {}) => ({
      name,
      taken_at: "",
      size_bytes: 5,
      verified_at: null,
      verify_ok: null,
      verify_detail: null,
      offsite_at: null,
      offsite_detail: null,
      ...extra,
    });
    // Kubernetes: no folder, history only (no downloads).
    const k8s = mergeBackups(null, [
      row("2026-11-30_0100", { verify_ok: true, verified_at: "t" }),
    ]);
    expect(k8s).toMatchObject([
      { name: "2026-11-30_0100", files: [], size: 5, verifyOk: true },
    ]);
    // Compose: the folder decides what exists; the history adds the test results.
    const folder = [
      {
        name: "2026-11-30_0100",
        takenAt: "x",
        size: 9,
        files: [{ name: "database.dump", size: 9 }],
      },
    ];
    const merged = mergeBackups(folder, [
      row("2026-11-30_0100", { offsite_at: "t" }),
      row("2026-11-01_0100"),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged![0]).toMatchObject({
      size: 9,
      offsiteAt: "t",
      files: [{ name: "database.dump" }],
    });
    expect(mergeBackups(null, null)).toBeNull();
    // No folder and nothing recorded: no backup service here (cloud templates).
    expect(mergeBackups(null, [])).toBeNull();
  });
});
