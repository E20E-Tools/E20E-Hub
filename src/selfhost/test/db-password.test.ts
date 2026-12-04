// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** selfhost_ops in memory. */
const jobs: Record<string, string | null>[] = [];
let agent: string | null = null;
vi.mock("../server/db", () => ({
  db: () => ({
    unsafe: async (q: string, p: unknown[] = []) => {
      if (q.includes("'db_password_agent'"))
        return agent ? [{ value: agent }] : [];
      if (q.includes("status in ('pending', 'running')"))
        return jobs.filter(
          (j) => j["status"] === "pending" || j["status"] === "running",
        );
      if (q.startsWith("insert into selfhost_ops.jobs")) {
        expect(q).toContain("'db-password'");
        // The request carries nothing but who asked: no password anywhere.
        expect(p).toEqual([expect.any(String)]);
        const row = {
          id: String(jobs.length + 1),
          status: "pending",
          detail: null,
          requested_by: String(p[0]),
          created_at: "now",
          finished_at: null,
        };
        jobs.push(row);
        return [row];
      }
      if (q.includes("kind = 'db-password'") && q.includes("order by id desc"))
        return jobs.slice(-1);
      return [];
    },
  }),
}));

beforeEach(() => {
  jobs.length = 0;
  agent = null;
  vi.resetModules();
  vi.unstubAllEnvs();
});

describe("database passwords from the panel", () => {
  it("needs a running agent and says how to turn it on", async () => {
    vi.stubEnv("EA_HUB_PLATFORM", "compose");
    const m = await import("../server/db-password");
    await expect(m.requestDbPassword("a@x")).rejects.toThrow(/--panel on/);
    const info = await m.dbPasswordInfo();
    expect(info["available"]).toBe(false);
    expect(String(info["hint"])).toMatch(/update\.sh --panel on/);
    vi.stubEnv("EA_HUB_PLATFORM", "kubernetes");
    expect(m.dbPasswordHint()).toMatch(/dbPassword\.panel/);
  });

  it("records one request at a time, with no password in it", async () => {
    agent = "kubernetes";
    const m = await import("../server/db-password");
    const job = await m.requestDbPassword("a@x");
    expect(job).toMatchObject({ status: "pending", requestedBy: "a@x" });
    await expect(m.requestDbPassword("a@x")).rejects.toThrow(/already/);
    const info = await m.dbPasswordInfo();
    expect(info).toMatchObject({ available: true, agent: "kubernetes" });
    expect(JSON.stringify(info)).not.toMatch(/password"?:\s*"[^"]/i);
  });
});
