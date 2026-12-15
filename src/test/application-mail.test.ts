import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  mailConfigured,
  sendApplicationMail,
} from "@/lib/application-mail.server";

const mocks = vi.hoisted(() => ({
  settings: vi.fn(),
  resolve: vi.fn(),
  send: vi.fn(),
  close: vi.fn(),
  create: vi.fn(),
}));
vi.mock("@/lib/smtp-settings.server", () => ({
  readSmtpSettings: mocks.settings,
  resolveSmtpAddress: mocks.resolve,
}));
vi.mock("nodemailer", () => ({
  default: {
    createTransport: (options: unknown) => {
      mocks.create(options);
      return { sendMail: mocks.send, close: mocks.close };
    },
  },
}));

const message = {
  to: "ea@e20e.tools",
  subject: "اختبار",
  text: "Test",
  key: "test-1",
};
function config(port: string) {
  vi.stubEnv("SMTP_HOST", "mail.example.test");
  vi.stubEnv("SMTP_PORT", port);
  vi.stubEnv("SMTP_USER", "ea@e20e.tools");
  vi.stubEnv("SMTP_PASSWORD", "test-only");
  vi.stubEnv("SMTP_FROM", "");
  mocks.send.mockResolvedValue({ accepted: [message.to] });
}
beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("outbound mail", () => {
  it.each([
    ["465", true],
    ["587", false],
  ])("requires TLS when sending on port %s", async (port, secure) => {
    config(port);
    await expect(mailConfigured("newsletter")).resolves.toBe(true);
    await sendApplicationMail("notification", message);
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        secure,
        requireTLS: !secure,
        port: Number(port),
      }),
    );
    expect(mocks.send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "ea@e20e.tools",
        to: "ea@e20e.tools",
      }),
    );
    expect(mocks.close).toHaveBeenCalledOnce();
  });

  it("uses the encrypted mailbox saved by the admin and pins the vetted IP with the correct TLS name", async () => {
    config("465");
    vi.stubEnv("SUPABASE_URL", "https://example.test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only-backend-key");
    const { encryptSecret } = await import("@/lib/server-keys.server");
    mocks.settings.mockResolvedValue({
      enabled: true,
      host: "stored.example.test",
      port: 587,
      username: "from@example.test",
      encrypted_password: await encryptSecret("stored-test-password"),
    });
    mocks.resolve.mockResolvedValue("8.8.8.8");
    await sendApplicationMail("notification", message);
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "8.8.8.8",
        port: 587,
        tls: expect.objectContaining({ servername: "stored.example.test" }),
        auth: { user: "from@example.test", pass: "stored-test-password" },
      }),
    );
    expect(mocks.send).toHaveBeenCalledWith(
      expect.objectContaining({ from: "from@example.test" }),
    );
  });

  it("does not mark rejected or partially configured SMTP as sent", async () => {
    config("465");
    mocks.send.mockResolvedValue({ accepted: [] });
    await expect(sendApplicationMail("notification", message)).rejects.toThrow(
      "recipient rejected",
    );
    expect(mocks.close).toHaveBeenCalledOnce();
    vi.stubEnv("SMTP_PASSWORD", "");
    vi.stubEnv("RESEND_API_KEY", "existing");
    vi.stubEnv("NOTIFY_FROM", "notify@example.test");
    await expect(mailConfigured("notification")).resolves.toBe(false);
  });
});
