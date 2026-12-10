// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** selfhost.alerts in memory; admins come from `admins`. */
const sent = new Map<string, { detail: string; at: number }>();
let admins = ["admin@hub.test"];
let clock = 0;
/** selfhost_ops.jobs rows the "Update now" alert reads. */
let updateJobs: Record<string, string | null>[] = [];

vi.mock("../server/db", () => ({
  db: () => ({
    unsafe: async (query: string, params: unknown[] = []) => {
      if (query.includes("from selfhost_ops.jobs")) return updateJobs;
      if (query.includes("from auth.users"))
        return admins.map((email) => ({ email }));
      if (query.startsWith("delete")) {
        sent.delete(String(params[0]));
        return [];
      }
      // claim: insert or update when the detail changed or repeatHours passed
      const [kind, detail, repeat] = params as [string, string, number | null];
      const row = sent.get(kind);
      const due =
        !row ||
        row.detail !== detail ||
        (repeat !== null && clock - row.at > repeat * 3600_000);
      if (!due) return [];
      sent.set(kind, { detail, at: clock });
      return [{ kind }];
    },
  }),
}));
const mail = vi.hoisted(() => ({
  sendMail: vi.fn(async (_mail: { to: string[] }) => true),
  mailConfigured: vi.fn(() => true),
}));
vi.mock("../server/mail", () => mail);
const ops = vi.hoisted(() => ({
  listBackups: vi.fn(),
  diskSpace: vi.fn(async () => [] as unknown[]),
  latestRelease: vi.fn(async () => null as unknown),
}));
vi.mock("../server/ops", async (orig) => ({
  ...(await orig<typeof import("../server/ops")>()),
  listBackups: ops.listBackups,
  diskSpace: ops.diskSpace,
  latestRelease: ops.latestRelease,
}));
const site = vi.hoisted(() => ({
  siteCertificate: vi.fn(async () => null as unknown),
}));
vi.mock("../server/site", () => site);
vi.mock("../server/config", () => ({
  selfhostConfig: () => ({ appUrl: "http://hub.test" }),
}));

beforeEach(() => {
  sent.clear();
  updateJobs = [];
  admins = ["admin@hub.test"];
  clock = Date.parse("2026-11-29T12:00:00Z");
  vi.stubEnv("EA_HUB_VERSION", "1.4.4");
  mail.sendMail.mockClear();
  mail.mailConfigured.mockReturnValue(true);
  ops.listBackups.mockResolvedValue([
    {
      name: "2026-11-29_0100",
      takenAt: "2026-11-29T01:00:00Z",
      size: 1,
      files: [],
    },
  ]);
  ops.diskSpace.mockResolvedValue([]);
  ops.latestRelease.mockResolvedValue(null);
  site.siteCertificate.mockResolvedValue(null);
});
afterEach(() => vi.unstubAllEnvs());

describe("e-mail alerts", () => {
  const cert = (validFrom: string, validTo: string) => ({
    host: "hub.example.com",
    certificate: {
      subject: "hub.example.com",
      issuer: "Let's Encrypt",
      validFrom,
      validTo,
      trusted: true,
    },
  });

  it("warns daily when the HTTPS certificate was not renewed 14 days before its end", async () => {
    const { runAlerts } = await import("../server/alerts");
    // 90-day certificate, 20 days left: Caddy renews it soon, no alert.
    site.siteCertificate.mockResolvedValue(
      cert("2026-10-20T00:00:00Z", "2026-12-19T12:00:00Z"),
    );
    expect(await runAlerts(clock)).toEqual([]);
    // 10 days left.
    site.siteCertificate.mockResolvedValue(
      cert("2026-09-10T00:00:00Z", "2026-12-09T12:00:00Z"),
    );
    expect(await runAlerts(clock)).toEqual(["certificate"]);
    const m = mail.sendMail.mock.calls.at(-1)![0] as unknown as {
      subject: string;
      text: string;
    };
    expect(m.subject).toContain("expires soon");
    expect(m.text).toContain(
      "hub.example.com ends on 2026-12-09 UTC (in 10 days)",
    );
    expect(m.text).toContain("New SSL certificate");
    clock += 3600_000;
    expect(await runAlerts(clock)).toEqual([]);
    clock += 24 * 3600_000;
    expect(await runAlerts(clock)).toContain("certificate");
    // Expired.
    clock = Date.parse("2026-12-10T00:00:00Z");
    expect(await runAlerts(clock)).toContain("certificate");
    expect(
      (mail.sendMail.mock.calls.at(-1)![0] as unknown as { subject: string })
        .subject,
    ).toContain("has expired");
  });

  it("waits until a quarter of the life of a short-lived certificate is left", async () => {
    const { runAlerts } = await import("../server/alerts");
    // 6-day certificate, 2 days left: Caddy renews it now (a third), no alert yet.
    site.siteCertificate.mockResolvedValue(
      cert("2026-11-25T12:00:00Z", "2026-12-01T12:00:00Z"),
    );
    expect(await runAlerts(clock)).toEqual([]);
    // 1 day left (< 1.5 days).
    site.siteCertificate.mockResolvedValue(
      cert("2026-11-24T12:00:00Z", "2026-11-30T12:00:00Z"),
    );
    expect(await runAlerts(clock)).toEqual(["certificate"]);
  });

  it("sends nothing when all is well", async () => {
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(clock)).toEqual([]);
    expect(mail.sendMail).not.toHaveBeenCalled();
  });

  it("warns about an old backup and a full disk once a day, to every admin", async () => {
    admins = ["a@hub.test", "b@hub.test"];
    ops.listBackups.mockResolvedValue([
      {
        name: "2026-11-27_0100",
        takenAt: "2026-11-27T01:00:00Z",
        size: 1,
        files: [],
      },
    ]);
    ops.diskSpace.mockResolvedValue([
      { label: "storage", free: 5, total: 100 },
    ]);
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(clock)).toEqual(["backups", "disk:storage"]);
    expect(mail.sendMail.mock.calls[0]![0]).toMatchObject({
      to: ["a@hub.test", "b@hub.test"],
    });
    clock += 3600_000; // an hour later: not again
    expect(await runAlerts(clock)).toEqual([]);
    clock += 24 * 3600_000; // a day later: again
    expect(await runAlerts(clock)).toEqual(["backups", "disk:storage"]);
  });

  it("announces a new release once per version", async () => {
    ops.latestRelease.mockResolvedValue({
      version: "1.5.0",
      url: "u",
      publishedAt: "",
    });
    // No backups folder here: only the release matters in this test.
    ops.listBackups.mockResolvedValue(null);
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(clock)).toEqual(["version"]);
    clock += 48 * 3600_000;
    expect(await runAlerts(clock)).toEqual([]);
    ops.latestRelease.mockResolvedValue({
      version: "1.5.1",
      url: "u",
      publishedAt: "",
    });
    expect(await runAlerts(clock)).toEqual(["version"]);
  });

  it("gives the update command of the platform in the release mail", async () => {
    ops.latestRelease.mockResolvedValue({
      version: "1.5.0",
      url: "u",
      publishedAt: "",
    });
    ops.listBackups.mockResolvedValue(null);
    vi.stubEnv("EA_HUB_PLATFORM", "kubernetes");
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(clock)).toEqual(["version"]);
    const text = String(
      (mail.sendMail.mock.calls[0]![0] as { text?: string }).text,
    );
    expect(text).toContain("helm upgrade ea-hub ea-hub/ea-hub --version 1.5.0");
    expect(text).not.toContain("update.sh");
    vi.stubEnv("EA_HUB_PLATFORM", "");
  });

  it("lists what changed in the release mail", async () => {
    ops.latestRelease.mockResolvedValue({
      version: "1.5.0",
      url: "u",
      publishedAt: "",
      changes: ["Faster backups", "Sign-in limits"],
    });
    ops.listBackups.mockResolvedValue(null);
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(clock)).toEqual(["version"]);
    const text = String(
      (mail.sendMail.mock.calls[0]![0] as { text?: string }).text,
    );
    expect(text).toContain("- Faster backups\n- Sign-in limits");
  });

  it("sends the release mail as a test to one admin, even when up to date", async () => {
    vi.stubEnv("EA_HUB_VERSION", "1.5.0");
    ops.latestRelease.mockResolvedValue({
      version: "1.5.0",
      url: "u",
      publishedAt: "",
      changes: ["Faster backups"],
    });
    const { sendTestReleaseMail } = await import("../server/alerts");
    expect(await sendTestReleaseMail("me@hub.test")).toBe("1.5.0");
    const m = mail.sendMail.mock.calls[0]![0] as {
      to: string[];
      subject: string;
      text: string;
    };
    expect(m.to).toEqual(["me@hub.test"]);
    expect(m.subject).toMatch(/^\[Test \/ تجربة\] E20E-Hub 1\.5\.0 is available/);
    expect(m.text).toContain("- Faster backups");
    // It is a test: the real alert for that version still goes out later.
    expect(sent.has("version")).toBe(false);
    ops.latestRelease.mockResolvedValue(null);
    await expect(sendTestReleaseMail("me@hub.test")).rejects.toThrow(
      /could not be read/,
    );
    ops.latestRelease.mockResolvedValue({
      version: "1.5.0",
      url: "u",
      publishedAt: "",
    });
    mail.sendMail.mockResolvedValueOnce(false);
    await expect(sendTestReleaseMail("me@hub.test")).rejects.toThrow(
      /could not be sent/,
    );
  });

  it("does nothing without mail or when turned off, and retries a failed delivery", async () => {
    ops.latestRelease.mockResolvedValue({
      version: "1.5.0",
      url: "u",
      publishedAt: "",
    });
    const { runAlerts } = await import("../server/alerts");
    mail.mailConfigured.mockReturnValue(false);
    expect(await runAlerts(clock)).toEqual([]);
    mail.mailConfigured.mockReturnValue(true);
    vi.stubEnv("ALERTS", "false");
    expect(await runAlerts(clock)).toEqual([]);
    vi.stubEnv("ALERTS", "");
    mail.sendMail.mockResolvedValueOnce(false);
    expect(await runAlerts(clock)).toEqual([]);
    expect(await runAlerts(clock)).toEqual(["version"]);
  });

  it("gives a new installation a day for its first backup", async () => {
    ops.listBackups.mockResolvedValue([]);
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(Date.now())).toEqual([]);
  });
  it("warns about each full volume once a day, also when both share one disk", async () => {
    ops.listBackups.mockResolvedValue(null);
    ops.diskSpace.mockResolvedValue([
      { label: "storage", free: 5, total: 100 },
      { label: "backups", free: 5, total: 100 },
    ]);
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(clock)).toEqual(["disk:storage", "disk:backups"]);
    for (let h = 1; h <= 5; h++) {
      clock += 3600_000;
      expect(await runAlerts(clock)).toEqual([]);
    }
    expect(mail.sendMail).toHaveBeenCalledTimes(2);
  });
  it("reports an update from the panel once, done or failed (Docker Compose only)", async () => {
    vi.stubEnv("EA_HUB_VERSION", "1.6.1");
    updateJobs = [
      {
        id: "7",
        status: "done",
        detail: "E20E-Hub v1.6.1 is running",
        requested_by: "a@hub.test",
      },
    ];
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(clock)).toEqual([]); // no BACKUP_DIR: not Docker Compose
    vi.stubEnv("BACKUP_DIR", "/backups");
    expect(await runAlerts(clock)).toEqual(["update"]);
    const done = mail.sendMail.mock.calls.at(-1)![0] as unknown as {
      subject: string;
      text: string;
    };
    expect(done.subject).toContain("updated to 1.6.1");
    expect(done.text).toContain("a@hub.test");
    clock += 3600_000;
    expect(await runAlerts(clock)).toEqual([]); // once per update
    updateJobs = [
      {
        id: "8",
        status: "failed",
        detail: "update to v1.6.2 failed",
        requested_by: null,
      },
    ];
    expect(await runAlerts(clock)).toEqual(["update"]);
    const failed = mail.sendMail.mock.calls.at(-1)![0] as unknown as {
      subject: string;
      text: string;
    };
    expect(failed.subject).toContain("failed");
    expect(failed.text).toContain("/var/log/ea-hub-update.log");
  });
  it("warns when the restore test failed or an off-server copy failed", async () => {
    vi.stubEnv("OFFSITE_S3_BUCKET", "b");
    vi.stubEnv("OFFSITE_S3_ACCESS_KEY_ID", "AKID");
    vi.stubEnv("OFFSITE_S3_SECRET_ACCESS_KEY", "secret");
    ops.listBackups.mockResolvedValue([
      {
        name: "2026-11-29_0100",
        takenAt: "2026-11-29T01:00:00Z",
        size: 1,
        files: [{ name: "database.dump", size: 1 }],
        verifyOk: false,
        verifiedAt: "2026-11-29T01:05:00Z",
        verifyDetail: "restored 10 of 80 tables",
        offsiteAt: null,
        offsiteDetail: "upload: HTTP 403 AccessDenied",
      },
    ]);
    const { runAlerts } = await import("../server/alerts");
    expect(await runAlerts(clock)).toEqual(["restore", "offsite"]);
    clock += 3600_000;
    expect(await runAlerts(clock)).toEqual([]);
    // Settings cleared: no more off-server alerts.
    vi.stubEnv("OFFSITE_S3_BUCKET", "");
    clock += 48 * 3600_000;
    // (two days later the backup is old too)
    expect(await runAlerts(clock)).toEqual(["backups", "restore"]);
  });
});
