// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Call = { text: string; params: unknown[] };
const calls: Call[] = [];
let bypassRls = true;

vi.mock("postgres", () => ({
  default: () => ({
    // serviceRunsAsOwner(): whether service_role has BYPASSRLS.
    unsafe: async () => [{ bypass: bypassRls }],
    begin: async (work: (tx: unknown) => Promise<unknown>) =>
      work({
        unsafe: async (text: string, params: unknown[] = []) => {
          calls.push({ text, params });
          return [];
        },
      }),
  }),
}));

async function load() {
  vi.resetModules();
  const config = await import("../server/config");
  config.resetSelfhostConfig();
  return import("../server/db");
}

describe("asRole", () => {
  beforeEach(() => {
    calls.length = 0;
    bypassRls = true;
    process.env["DATABASE_URL"] = ["postgres://user", "pw@db.test/app"].join(
      ":",
    );
    process.env["APP_ENCRYPTION_KEY"] = "k".repeat(40);
    delete process.env["SELFHOST_ROOT_SECRET"];
    delete process.env["SELFHOST_STATEMENT_TIMEOUT_MS"];
  });
  afterEach(() => {
    delete process.env["DATABASE_URL"];
    delete process.env["APP_ENCRYPTION_KEY"];
    delete process.env["SELFHOST_STATEMENT_TIMEOUT_MS"];
  });

  it.each(["anon", "authenticated"] as const)(
    "limits how long one %s statement may run",
    async (role) => {
      const { asRole } = await load();
      await asRole({ role, claims: { role } }, async () => null);
      expect(calls).toHaveLength(1);
      expect(calls[0]!.text).toContain(
        "set_config('statement_timeout', $3, true)",
      );
      expect(calls[0]!.params).toEqual([role, `{"role":"${role}"}`, "8000ms"]);
    },
  );

  it("reads the limit from SELFHOST_STATEMENT_TIMEOUT_MS", async () => {
    process.env["SELFHOST_STATEMENT_TIMEOUT_MS"] = "3000";
    const { asRole, ANON } = await load();
    await asRole(ANON, async () => null);
    expect(calls[0]!.params[2]).toBe("3000ms");
  });

  it("keeps the default when the variable is not a usable number", async () => {
    process.env["SELFHOST_STATEMENT_TIMEOUT_MS"] = "0";
    const { asRole, ANON } = await load();
    await asRole(ANON, async () => null);
    expect(calls[0]!.params[2]).toBe("8000ms");
  });

  it.each([true, false])(
    "leaves service requests without a limit (BYPASSRLS %s)",
    async (bypass) => {
      bypassRls = bypass;
      const { asRole, SERVICE } = await load();
      await asRole(SERVICE, async () => null);
      expect(calls).toHaveLength(1);
      expect(calls[0]!.text).not.toContain("statement_timeout");
    },
  );
});
