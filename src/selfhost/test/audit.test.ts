import { afterEach, describe, expect, it, vi } from "vitest";

const unsafe = vi.fn();
vi.mock("../server/db", () => ({ db: () => ({ unsafe }) }));

const { actorFrom, auditRow, recordActivity, SYSTEM_ACTOR } =
  await import("../server/audit");

afterEach(() => {
  unsafe.mockReset();
  vi.restoreAllMocks();
});

describe("admin audit log (server actions)", () => {
  it("takes the actor from the session claims", () => {
    expect(
      actorFrom({
        sub: "2f1c7a52-8a0e-4d3b-9b1e-0c5d6f7a8b9c",
        email: "a@example.com",
      }),
    ).toEqual({
      id: "2f1c7a52-8a0e-4d3b-9b1e-0c5d6f7a8b9c",
      email: "a@example.com",
    });
    expect(actorFrom({ role: "service_role" })).toEqual({
      id: SYSTEM_ACTOR,
      email: "",
    });
    expect(actorFrom(null)).toEqual({ id: SYSTEM_ACTOR, email: "" });
  });

  it("keeps the table's limits and one line per entry", () => {
    const row = auditRow(
      { id: SYSTEM_ACTOR, email: "a@example.com" },
      "x".repeat(80),
      `line one\nline two ${"y".repeat(300)}`,
    );
    expect(row.action).toHaveLength(60);
    expect(row.target).toHaveLength(200);
    expect(row.target.startsWith("line one line two")).toBe(true);
  });

  it("writes the entry and a JSON log line", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    unsafe.mockResolvedValue([]);
    await recordActivity(
      { id: SYSTEM_ACTOR, email: "a@example.com" },
      "server.mail-and-keys",
      "SMTP_HOST, SMTP_PASS",
    );
    expect(unsafe).toHaveBeenCalledWith(
      expect.stringContaining("insert into public.admin_activity"),
      [
        SYSTEM_ACTOR,
        "a@example.com",
        "server.mail-and-keys",
        "SMTP_HOST, SMTP_PASS",
      ],
    );
    const line = JSON.parse(String(log.mock.calls[0]![0])) as {
      audit: { action: string };
    };
    expect(line.audit.action).toBe("server.mail-and-keys");
  });

  it("never fails the admin action when the database refuses", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    unsafe.mockRejectedValue(new Error("no table"));
    await expect(
      recordActivity(
        { id: SYSTEM_ACTOR, email: "" },
        "server.backup-requested",
      ),
    ).resolves.toBeUndefined();
  });
});
