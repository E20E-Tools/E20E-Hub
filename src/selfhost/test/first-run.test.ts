// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setupCode as scriptCode } from "../../../selfhost/scripts/lib.mjs";

const KEY = "0123456789abcdef0123456789abcdef-test";

/** public.user_roles / auth.users in memory. */
let admins = 0;
let users: { id: string; email: string }[] = [];
let attempts = 0;
vi.mock("../server/auth", () => ({
  allowAttempt: async () => ++attempts <= 10,
  UNKNOWN_CLIENT: "unknown-client",
}));
vi.mock("../server/crypto", () => ({ hashPassword: async () => "hash" }));
vi.mock("../server/db", () => {
  const run = async (q: string, p: unknown[] = []) => {
    if (q.includes("from public.user_roles where role = 'admin'"))
      return [{ e: admins > 0 }];
    if (q.startsWith("insert into auth.users")) {
      if (users.some((u) => u.email === p[0])) return [];
      const id = `u${users.length + 1}`;
      users.push({ id, email: String(p[0]) });
      return [{ id }];
    }
    if (q.startsWith("insert into public.user_roles")) admins++;
    return [];
  };
  return {
    db: () => ({
      unsafe: run,
      begin: async (fn: (tx: { unsafe: typeof run }) => unknown) =>
        fn({ unsafe: run }),
    }),
  };
});

beforeEach(async () => {
  vi.stubEnv("APP_ENCRYPTION_KEY", KEY);
  admins = 0;
  users = [];
  attempts = 0;
  (await import("../server/first-run")).resetSetupCache();
});
afterEach(() => vi.unstubAllEnvs());

const post = (
  fields: Record<string, string>,
  headers: Record<string, string> = {},
) =>
  new Request("https://hub.example.com/setup", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      ...headers,
    },
    body: new URLSearchParams(fields).toString(),
  });

describe("the setup code", () => {
  it("is the same in the app and in the scripts, and reads loosely", async () => {
    const { setupCode, normalizeCode } = await import("../server/first-run");
    const code = setupCode(KEY);
    expect(code).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
    expect(code).toBe(scriptCode(KEY));
    expect(setupCode("short")).toBe("");
    expect(normalizeCode(code.toLowerCase().replace(/-/g, " "))).toBe(
      normalizeCode(code),
    );
    expect(normalizeCode("o1-il")).toBe("0111");
  });

  it("is the deployment's own code when SETUP_CODE is set (Helm)", async () => {
    const { setupCode, chosenSetupCode } = await import("../server/first-run");
    process.env["SETUP_CODE"] = "abcd1234EFGH5678";
    try {
      expect(setupCode()).toBe("ABCD-1234-EFGH-5678");
      expect(scriptCode()).toBe("ABCD-1234-EFGH-5678");
      // An explicit key still derives its code.
      expect(setupCode(KEY)).toBe(scriptCode(KEY));
      expect(chosenSetupCode("short")).toBe("");
    } finally {
      delete process.env["SETUP_CODE"];
    }
  });
});

describe("the first visit", () => {
  it("leads /admin to /setup until an admin exists, then creates it once", async () => {
    const { firstRun, setupCode } = await import("../server/first-run");
    const admin = await firstRun(
      new Request("https://hub.example.com/admin"),
      "1.2.3.4",
    );
    expect(admin?.status).toBe(303);
    expect(admin?.headers.get("location")).toBe("/setup");
    expect(
      await firstRun(new Request("https://hub.example.com/"), "1.2.3.4"),
    ).toBeNull();
    const form = await firstRun(
      new Request("https://hub.example.com/setup"),
      "1.2.3.4",
    );
    expect(form?.status).toBe(200);
    expect(await form?.text()).toContain("Setup code");

    const good = {
      code: setupCode(KEY),
      email: "Owner@Example.com",
      password: "a-long-password",
      confirm: "a-long-password",
    };
    const wrong = await firstRun(
      post({ ...good, code: "AAAA-AAAA-AAAA-AAAA" }),
      "1.2.3.4",
    );
    expect(wrong?.status).toBe(400);
    expect(await wrong?.text()).toContain("setup code is not right");
    expect(admins).toBe(0);
    expect(
      (await firstRun(post({ ...good, confirm: "other-password" }), "1.2.3.4"))
        ?.status,
    ).toBe(400);
    expect(
      (
        await firstRun(
          post({ ...good, password: "short", confirm: "short" }),
          "1.2.3.4",
        )
      )?.status,
    ).toBe(400);
    expect(
      (
        await firstRun(
          post(good, { "sec-fetch-site": "cross-site" }),
          "1.2.3.4",
        )
      )?.status,
    ).toBe(403);
    expect(
      (
        await firstRun(
          post(good, { origin: "https://evil.example" }),
          "1.2.3.4",
        )
      )?.status,
    ).toBe(403);
    expect(admins).toBe(0);

    const done = await firstRun(post(good), "1.2.3.4");
    expect(done?.status).toBe(200);
    expect(await done?.text()).toContain("ready");
    expect(admins).toBe(1);
    expect(users[0]?.email).toBe("owner@example.com");

    // Closed for good: /setup leads to /admin, and /admin is the normal page.
    const after = await firstRun(
      new Request("https://hub.example.com/setup"),
      "1.2.3.4",
    );
    expect(after?.headers.get("location")).toBe("/admin");
    expect(
      await firstRun(new Request("https://hub.example.com/admin"), "1.2.3.4"),
    ).toBeNull();
    expect((await firstRun(post(good), "1.2.3.4"))?.status).toBe(303);
    expect(admins).toBe(1);
  });

  it("limits attempts", async () => {
    const { firstRun } = await import("../server/first-run");
    const bad = {
      code: "x",
      email: "a@b.co",
      password: "a-long-password",
      confirm: "a-long-password",
    };
    for (let i = 0; i < 10; i++) await firstRun(post(bad), "1.2.3.4");
    expect(await (await firstRun(post(bad), "1.2.3.4"))?.text()).toContain(
      "Too many attempts",
    );
  });
  it("lets the right code in when visitors share one unknown address", async () => {
    const { firstRun, setupCode } = await import("../server/first-run");
    const bad = {
      code: "x",
      email: "a@b.co",
      password: "a-long-password",
      confirm: "a-long-password",
    };
    // Someone else used up the shared limit.
    for (let i = 0; i < 11; i++) await firstRun(post(bad), "unknown-client");
    expect(
      await (await firstRun(post(bad), "unknown-client"))?.text(),
    ).toContain("Too many attempts");
    const good = { ...bad, code: setupCode(KEY), email: "owner@example.com" };
    expect(
      await (await firstRun(post(good), "unknown-client"))?.text(),
    ).toContain("ready");
    expect(admins).toBe(1);
  });
});
