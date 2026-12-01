// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, readFile, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

/** selfhost_ops in memory. */
const jobs: Record<string, string | null>[] = [];
let maintenanceValue: string | null = null;
let agentAlive = false;
vi.mock("../server/db", () => ({
  db: () => ({
    unsafe: async (q: string, p: unknown[] = []) => {
      if (q.includes("'update_agent'"))
        return agentAlive ? [{ "?column?": 1 }] : [];
      if (q.includes("from selfhost_ops.state"))
        return maintenanceValue ? [{ value: maintenanceValue }] : [];
      if (q.includes("status in ('pending', 'running')"))
        return jobs
          .filter((j) => j["status"] === "pending" || j["status"] === "running")
          .slice(0, 1);
      if (q.startsWith("insert into selfhost_ops.jobs")) {
        const row = {
          id: String(jobs.length + 1),
          kind: String(p[0]),
          arg: (p[1] as string | null) ?? null,
          status: "pending",
          detail: null,
          requested_by: String(p[2]),
          created_at: "now",
          finished_at: null,
        };
        jobs.push(row);
        return [row];
      }
      if (q.includes("from selfhost_ops.jobs order by id desc"))
        return [...jobs].reverse();
      return [];
    },
  }),
}));

let incoming = "";
beforeEach(async () => {
  jobs.length = 0;
  maintenanceValue = null;
  agentAlive = false;
  incoming = await mkdtemp(path.join(tmpdir(), "eahub-incoming-"));
  vi.resetModules();
  vi.stubEnv("BACKUP_INCOMING", incoming);
  vi.stubEnv("BACKUP_DIR", "/backups");
  vi.stubEnv("BACKUP_UPLOAD_MAX_GB", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("update from the panel", () => {
  it("needs the server's update agent, stores no argument, one at a time", async () => {
    const m = await import("../server/backup-jobs");
    await expect(m.requestJob("update", undefined, "a@x")).rejects.toThrow(
      /--panel on/,
    );
    agentAlive = true;
    expect(await m.updateAgent()).toBe(true);
    const job = await m.requestJob("update", "v0.0.1; rm -rf /", "a@x");
    expect(job.kind).toBe("update");
    expect(job.arg).toBeNull();
    await expect(m.requestJob("update", undefined, "a@x")).rejects.toThrow(
      /already/,
    );
  });
});

describe("backup tasks", () => {
  it("accepts valid tasks and refuses the rest", async () => {
    const m = await import("../server/backup-jobs");
    expect((await m.requestJob("backup", undefined, "a@x")).kind).toBe(
      "backup",
    );
    expect((await m.requestJob("verify", "2026-11-30_0100", "a@x")).arg).toBe(
      "2026-11-30_0100",
    );
    await expect(m.requestJob("restore", "../etc", "a@x")).rejects.toThrow(
      /choose a backup/,
    );
    await expect(m.requestJob("drop", "", "a@x")).rejects.toThrow(
      /unknown task/,
    );
    await expect(m.requestJob("import", "not-an-id", "a@x")).rejects.toThrow(
      /unknown upload/,
    );
  });

  it("allows one restore only when nothing else is waiting", async () => {
    const m = await import("../server/backup-jobs");
    await m.requestJob("backup", undefined, "a@x");
    await expect(
      m.requestJob("restore", "2026-11-30_0100", "a@x"),
    ).rejects.toThrow(/still running/);
    jobs[0]!["status"] = "done";
    expect((await m.requestJob("restore", "2026-11-30_0100", "a@x")).kind).toBe(
      "restore",
    );
  });

  it("imports only an upload that has its database.dump", async () => {
    const m = await import("../server/backup-jobs");
    const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
    await expect(m.requestJob("import", id, "a@x")).rejects.toThrow(
      /database.dump/,
    );
    await mkdir(path.join(incoming, id), { recursive: true });
    await writeFile(path.join(incoming, id, "database.dump"), "x");
    expect((await m.requestJob("import", id, "a@x")).kind).toBe("import");
  });
});

describe("maintenance while a restore runs", () => {
  it("serves a page that reloads itself, but not to health checks and task polls", async () => {
    const m = await import("../server/backup-jobs");
    maintenanceValue = "restore 2026-11-30_0100";
    const page = await m.maintenancePage(new Request("https://hub.test/about"));
    expect(page?.status).toBe(503);
    expect(await page!.text()).toContain("قيد الصيانة");
    expect(
      await m.maintenancePage(new Request("https://hub.test/healthz")),
    ).toBeNull();
    expect(
      await m.maintenancePage(
        new Request("https://hub.test/api/selfhost/backups/jobs"),
      ),
    ).toBeNull();
  });

  it("is off without the backup service (Kubernetes, cloud)", async () => {
    vi.stubEnv("BACKUP_DIR", "");
    const m = await import("../server/backup-jobs");
    maintenanceValue = "restore x";
    expect(
      await m.maintenancePage(new Request("https://hub.test/about")),
    ).toBeNull();
  });
});

describe("uploads", () => {
  const post = (
    q: string,
    body: BodyInit,
    headers: Record<string, string> = {},
  ) =>
    new Request(`https://hub.test/api/selfhost/backups/upload?${q}`, {
      method: "POST",
      body,
      headers,
      // @ts-expect-error Node's fetch needs duplex for a streamed body
      duplex: "half",
    });

  it("streams a file into a new upload, and adds the second file to it", async () => {
    const m = await import("../server/backup-jobs");
    const first = await m.receiveUpload(
      post("file=database.dump", "dump-bytes"),
    );
    expect(first.size).toBe(10);
    expect(
      await readFile(path.join(incoming, first.id, "database.dump"), "utf8"),
    ).toBe("dump-bytes");
    const second = await m.receiveUpload(
      post(`file=storage.tar.gz&id=${first.id}`, "tgz"),
    );
    expect(second.id).toBe(first.id);
  });

  it("refuses other files, bad ids and files over the limit", async () => {
    vi.stubEnv("BACKUP_UPLOAD_MAX_GB", "1");
    const m = await import("../server/backup-jobs");
    await expect(m.receiveUpload(post("file=../../.env", "x"))).rejects.toThrow(
      /database.dump or storage/,
    );
    await expect(
      m.receiveUpload(post("file=database.dump&id=../x", "x")),
    ).rejects.toThrow(/unknown upload/);
    await expect(
      m.receiveUpload(
        post("file=database.dump", "x", {
          "content-length": String(2 * 1024 ** 3),
        }),
      ),
    ).rejects.toThrow(/larger than 1 GB/);
  });
});

describe("platform", () => {
  it("knows what the panel manages on each platform", async () => {
    const { capabilities, platform, updateHint } =
      await import("../server/platform");
    expect(capabilities("compose")).toEqual({
      siteAddress: true,
      backupsList: true,
      backupTasks: true,
      offsitePanel: true,
      selfUpdate: true,
    });
    expect(capabilities("kubernetes")).toMatchObject({
      siteAddress: false,
      backupsList: true,
      backupTasks: false,
      selfUpdate: false,
    });
    // The Helm chart's updater (selfUpdate.enabled) sets EA_HUB_SELF_UPDATE=helm.
    vi.stubEnv("EA_HUB_SELF_UPDATE", "helm");
    expect(capabilities("kubernetes").selfUpdate).toBe(true);
    expect(capabilities("openshift").selfUpdate).toBe(true);
    expect(capabilities("cloudrun").selfUpdate).toBe(false);
    vi.stubEnv("EA_HUB_SELF_UPDATE", "");
    expect(capabilities("cloudrun")).toMatchObject({
      siteAddress: false,
      backupsList: false,
    });
    expect(updateHint("1.5.0", "kubernetes")).toContain("helm upgrade");
    expect(updateHint("1.5.0", "compose")).toContain("update.sh");
    vi.stubEnv("EA_HUB_PLATFORM", "openshift");
    expect(platform()).toBe("openshift");
    vi.stubEnv("EA_HUB_PLATFORM", "");
    vi.stubEnv("CADDY_HOST", "caddy");
    expect(platform()).toBe("compose");
  });
});
