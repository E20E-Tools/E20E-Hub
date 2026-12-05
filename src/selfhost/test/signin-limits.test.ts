// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** public.consume_rate_limit in memory: counts per bucket and subject. */
const used = new Map<string, number>();
vi.mock("../server/db", () => ({
  SERVICE: "service_role",
  db: () => ({}),
  asRole: async (
    _role: unknown,
    fn: (tx: {
      unsafe: (q: string, p: unknown[]) => Promise<{ ok: boolean }[]>;
    }) => unknown,
  ) =>
    fn({
      unsafe: async (_q, [bucket, subject, limit]) => {
        const key = `${bucket} ${subject}`;
        const n = used.get(key) ?? 0;
        if (n >= Number(limit)) return [{ ok: false }];
        used.set(key, n + 1);
        return [{ ok: true }];
      },
    }),
}));
vi.mock("../server/mail", () => ({ sendMail: async () => undefined }));

beforeEach(() => used.clear());

describe("sign-in limits", () => {
  it("a stranger guessing an account's password does not lock its owner out", async () => {
    const { signInAllowed } = await import("../server/auth");
    let refused = 0;
    for (let i = 0; i < 40; i++)
      if (!(await signInAllowed("admin@example.com", "203.0.113.9"))) refused++;
    // 10 tries for this account from that address, then nothing more from it.
    expect(refused).toBe(30);
    // The owner, from their own address, still signs in.
    expect(await signInAllowed("admin@example.com", "198.51.100.7")).toBe(true);
  });

  it("one address cannot try many accounts beyond its own limit", async () => {
    const { signInAllowed } = await import("../server/auth");
    let allowed = 0;
    for (let i = 0; i < 50; i++)
      if (await signInAllowed(`user${i}@example.com`, "203.0.113.9")) allowed++;
    expect(allowed).toBe(30);
  });

  it("without a known client address, only the account's own limit applies", async () => {
    const { signInAllowed, UNKNOWN_CLIENT } = await import("../server/auth");
    for (let i = 0; i < 50; i++)
      await signInAllowed(`user${i}@example.com`, UNKNOWN_CLIENT);
    // Others guessing other accounts do not block this one.
    expect(await signInAllowed("admin@example.com", UNKNOWN_CLIENT)).toBe(true);
  });
});
