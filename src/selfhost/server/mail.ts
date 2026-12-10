/**
 * Outgoing mail for the self-hosted build.
 *
 * Upstream E20E-Hub sends mail through the Resend HTTP API (https://api.resend.com/emails).
 * When SMTP_HOST is set, `installResendBridge` routes those exact requests to your SMTP
 * server instead, so the upstream mail code works unchanged with any mail provider.
 */
type Mail = {
  to: string | string[];
  subject: string;
  text?: string | undefined;
  html?: string | undefined;
  from?: string | undefined;
  replyTo?: string | string[] | undefined;
  headers?: Record<string, string> | undefined;
};

const RESEND = "https://api.resend.com/emails";

export function smtpConfigured(): boolean {
  return Boolean(process.env["SMTP_HOST"]?.trim());
}

/** Mail can be sent: SMTP, or a real Resend key (not the bridge's placeholder). */
export function mailConfigured(): boolean {
  const resend = process.env["RESEND_API_KEY"]?.trim();
  return smtpConfigured() || Boolean(resend && resend !== SMTP_PLACEHOLDER);
}

function defaultFrom(): string {
  return (
    process.env["SMTP_FROM"]?.trim() ||
    process.env["NOTIFY_FROM"]?.trim() ||
    process.env["NEWSLETTER_FROM"]?.trim() ||
    (process.env["SMTP_USER"]?.includes("@")
      ? `E20E-Hub <${process.env["SMTP_USER"]!.trim()}>`
      : "") ||
    "E20E-Hub <no-reply@localhost>"
  );
}

type Transport = {
  sendMail(message: Record<string, unknown>): Promise<{ messageId?: string }>;
};
let transport: Promise<Transport> | undefined;

/** Drops the cached SMTP connection: the next mail uses the current settings. */
export function resetMailTransport(): void {
  transport = undefined;
}

async function smtp(): Promise<Transport> {
  if (!transport) {
    transport = import("nodemailer").then((m) => {
      const port = Number(process.env["SMTP_PORT"] ?? 587) || 587;
      // docker-compose passes SMTP_SECURE as "" when unset: empty means "from the port".
      const secure =
        (
          process.env["SMTP_SECURE"]?.trim() ||
          (port === 465 ? "true" : "false")
        ).toLowerCase() === "true";
      const user = process.env["SMTP_USER"]?.trim();
      return m.default.createTransport({
        host: process.env["SMTP_HOST"]!.trim(),
        port,
        secure,
        auth: user
          ? { user, pass: process.env["SMTP_PASSWORD"] ?? "" }
          : undefined,
      }) as unknown as Transport;
    });
  }
  return transport;
}

async function sendSmtp(mail: Mail): Promise<{ id: string }> {
  const info = await (
    await smtp()
  ).sendMail({
    from: mail.from || defaultFrom(),
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    replyTo: mail.replyTo,
    headers: mail.headers,
  });
  return { id: info.messageId ?? "smtp" };
}

/** Sends one test message over SMTP and throws with the server's reason when it fails. */
export async function sendTestMail(to: string): Promise<void> {
  if (!smtpConfigured()) throw new Error("SMTP is not set");
  await sendSmtp({
    to,
    subject: "E20E-Hub: test e-mail / رسالة تجريبية",
    text:
      "This test message shows that E20E-Hub can send e-mail.\n" +
      "هذه رسالة تجريبية تؤكد أن E20E-Hub يستطيع إرسال البريد.",
  });
}

/** Sends through SMTP, else through Resend when a real key is set. Returns false when neither is configured. */
export async function sendMail(mail: Mail): Promise<boolean> {
  try {
    if (smtpConfigured()) {
      await sendSmtp(mail);
      return true;
    }
    const key = process.env["RESEND_API_KEY"]?.trim();
    if (key && key !== SMTP_PLACEHOLDER) {
      const res = await originalFetch(RESEND, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...mail, from: mail.from || defaultFrom() }),
      });
      return res.ok;
    }
  } catch (error) {
    console.error(
      "[selfhost] mail delivery failed",
      (error as Error)?.message ?? error,
    );
  }
  return false;
}

/** RESEND_API_KEY value that only says "mail is on"; requests are delivered over SMTP. */
export const SMTP_PLACEHOLDER = "selfhost-smtp";
let originalFetch: typeof fetch = globalThis.fetch;

let bridgeInstalled = false;

/**
 * Routes Resend API calls to SMTP while SMTP_HOST is set. Called at startup and again when
 * the admin panel changes the mail settings; the bridge itself is installed only once and
 * checks SMTP_HOST on every request.
 */
export function installResendBridge(): void {
  if (!smtpConfigured()) return;
  if (!process.env["RESEND_API_KEY"])
    process.env["RESEND_API_KEY"] = SMTP_PLACEHOLDER;
  if (bridgeInstalled) return;
  bridgeInstalled = true;
  originalFetch = globalThis.fetch;
  const bridged: typeof fetch = async (input, init) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    if (
      url !== RESEND ||
      (init?.method ?? "GET").toUpperCase() !== "POST" ||
      !smtpConfigured()
    )
      return originalFetch(input, init);
    try {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        from?: string | undefined;
        to?: string | string[] | undefined;
        subject?: string | undefined;
        text?: string | undefined;
        html?: string | undefined;
        reply_to?: string | string[] | undefined;
        headers?: Record<string, string> | undefined;
      };
      const result = await sendSmtp({
        from: body.from,
        to: body.to ?? [],
        subject: body.subject ?? "",
        text: body.text,
        html: body.html,
        replyTo: body.reply_to,
        headers: body.headers,
      });
      return Response.json(result, { status: 200 });
    } catch (error) {
      console.error(
        "[selfhost] SMTP delivery failed",
        (error as Error)?.message ?? error,
      );
      return Response.json(
        { name: "smtp_error", message: "SMTP delivery failed" },
        { status: 502 },
      );
    }
  };
  globalThis.fetch = bridged;
}
