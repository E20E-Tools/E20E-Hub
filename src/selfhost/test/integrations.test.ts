// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

/** Rows of selfhost.settings, held in memory instead of Postgres. */
const rows = new Map<string, string>();

vi.mock("../server/db", () => {
  const unsafe = async (query: string, params: string[] = []) => {
    if (query.startsWith("select key, value"))
      return [...rows].map(([key, value]) => ({ key, value }));
    if (query.startsWith("delete")) rows.delete(params[0]!);
    else if (query.startsWith("insert")) rows.set(params[0]!, params[1]!);
    return [];
  };
  return {
    db: () => ({
      unsafe,
      begin: async (work: (tx: { unsafe: typeof unsafe }) => Promise<void>) =>
        work({ unsafe }),
    }),
  };
});
vi.mock("@/lib/server-keys.server", () => ({
  encryptSecret: async (v: string) => `enc:${v}`,
  decryptSecret: async (v: string) => v.replace(/^enc:/, ""),
}));
const mail = vi.hoisted(() => ({
  installResendBridge: vi.fn(),
  resetMailTransport: vi.fn(),
  SMTP_PLACEHOLDER: "selfhost-smtp",
}));
vi.mock("../server/mail", () => mail);

afterEach(() => {
  rows.clear();
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function load() {
  return import("../server/integrations");
}

describe("mail and keys from the admin panel", () => {
  it("never overrides a value set in .env, and refuses to change it", async () => {
    vi.stubEnv("SMTP_HOST", "smtp.from-env.test");
    vi.stubEnv("OPENAI_API_KEY", "");
    const m = await load();
    await expect(
      m.saveIntegrations({ SMTP_HOST: "smtp.panel.test" }),
    ).rejects.toThrow(/\.env/);
    await m.saveIntegrations({ OPENAI_API_KEY: "sk-panel-key-123456" });
    expect(process.env["SMTP_HOST"]).toBe("smtp.from-env.test");
    expect(process.env["OPENAI_API_KEY"]).toBe("sk-panel-key-123456");
    const states = new Map(
      (await m.integrationStates()).map((s) => [s.key, s]),
    );
    expect(states.get("SMTP_HOST")).toMatchObject({
      source: "env",
      value: "smtp.from-env.test",
    });
    expect(states.get("OPENAI_API_KEY")).toMatchObject({
      source: "panel",
      value: null,
    });
  });

  it("stores encrypted values only, and resets the mail connection on change", async () => {
    vi.stubEnv("SMTP_HOST", "");
    const m = await load();
    await m.saveIntegrations({
      SMTP_HOST: "smtp.panel.test",
      SMTP_PASSWORD: "p@ss",
    });
    expect(rows.get("SMTP_PASSWORD")).toBe("enc:p@ss");
    expect(process.env["SMTP_HOST"]).toBe("smtp.panel.test");
    expect(mail.resetMailTransport).toHaveBeenCalled();
    expect(mail.installResendBridge).toHaveBeenCalled();
  });

  it("validates values and keys", async () => {
    const m = await load();
    await expect(m.saveIntegrations({ SMTP_PORT: "abc" })).rejects.toThrow(
      /invalid/,
    );
    await expect(
      m.saveIntegrations({ SMTP_FROM: "no-at-sign" }),
    ).rejects.toThrow(/invalid/);
    await expect(m.saveIntegrations({ PATH: "/bin" })).rejects.toThrow(
      /unknown/,
    );
    await expect(m.saveIntegrations(["x"])).rejects.toThrow(/object/);
    expect(rows.size).toBe(0);
  });

  it("removes the mail placeholder when SMTP is cleared", async () => {
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("RESEND_API_KEY", "");
    const m = await load();
    await m.saveIntegrations({ SMTP_HOST: "smtp.panel.test" });
    process.env["RESEND_API_KEY"] = "selfhost-smtp";
    await m.saveIntegrations({ SMTP_HOST: null });
    expect(process.env["SMTP_HOST"]).toBeFalsy(); // back to what the deployment passed ("")
    expect(process.env["RESEND_API_KEY"]).toBeUndefined();
  });
  it("does not lock the SMTP group on the port docker-compose always passes", async () => {
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("SMTP_PORT", "587");
    vi.stubEnv("SMTP_SECURE", "");
    const m = await load();
    const port = (await m.integrationStates()).find(
      (x) => x.key === "SMTP_PORT",
    );
    expect(port?.source).toBeNull();
    await m.saveIntegrations({
      SMTP_HOST: "smtp.panel.test",
      SMTP_PORT: "465",
    });
    expect(process.env["SMTP_PORT"]).toBe("465");
    expect(process.env["SMTP_SECURE"]).toBe("true");
    await m.saveIntegrations({ SMTP_PORT: "2525" });
    expect(process.env["SMTP_SECURE"]).toBe("false");
    // Cleared: back to what the deployment passed.
    await m.saveIntegrations({ SMTP_HOST: null, SMTP_PORT: null });
    expect(process.env["SMTP_PORT"]).toBe("587");
    expect(process.env["SMTP_SECURE"]).toBe("");
  });

  it("gives notices and the newsletter a sender when mail is set", async () => {
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("NOTIFY_FROM", "");
    vi.stubEnv("NEWSLETTER_FROM", "news@deploy.test");
    const m = await load();
    await m.saveIntegrations({
      SMTP_HOST: "smtp.panel.test",
      SMTP_USER: "hub@panel.test",
    });
    expect(process.env["NOTIFY_FROM"]).toBe("E20E-Hub <hub@panel.test>");
    expect(process.env["NEWSLETTER_FROM"]).toBe("news@deploy.test");
    await m.saveIntegrations({ SMTP_FROM: "Hub <from@panel.test>" });
    expect(process.env["NOTIFY_FROM"]).toBe("Hub <from@panel.test>");
    await m.saveIntegrations({ SMTP_HOST: null });
    expect(process.env["NOTIFY_FROM"]).toBe("");
  });
});
