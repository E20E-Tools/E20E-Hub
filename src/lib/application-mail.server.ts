import { readSmtpSettings, resolveSmtpAddress } from "./smtp-settings.server";
import { openSecret } from "./server-keys.server";

type Channel = "notification" | "newsletter";
type Message = {
  to: string;
  subject: string;
  text: string;
  key: string;
  replyTo?: string;
};

function smtpConfig() {
  const host = process.env["SMTP_HOST"]?.trim();
  const user = process.env["SMTP_USER"]?.trim();
  const pass = process.env["SMTP_PASSWORD"];
  const port = Number(process.env["SMTP_PORT"] || 465);
  if (!host || !user || !pass || ![465, 587].includes(port)) return null;
  return { host, user, pass, port };
}

function resendFrom(channel: Channel) {
  const newsletter = process.env["NEWSLETTER_FROM"]?.trim();
  return channel === "notification"
    ? process.env["NOTIFY_FROM"]?.trim() || newsletter
    : newsletter;
}

async function savedSmtp() {
  // CLI jobs without a backend client can still use the environment transport.
  if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"])
    return null;
  const row = await readSmtpSettings();
  if (!row.enabled) return null;
  const { plain: pass } = await openSecret(row.encrypted_password);
  if (!pass || (row.port !== 465 && row.port !== 587)) {
    throw Error("Saved SMTP settings cannot be opened");
  }
  return { host: row.host, port: row.port, user: row.username, pass };
}

function resendConfigured(channel: Channel) {
  const key = process.env["RESEND_API_KEY"];
  return Boolean(
    (!process.env["SMTP_HOST"]?.trim() || key === "selfhost-smtp") &&
    key &&
    resendFrom(channel),
  );
}

export async function mailConfigured(channel: Channel): Promise<boolean> {
  try {
    return Boolean(
      (await savedSmtp()) || smtpConfig() || resendConfigured(channel),
    );
  } catch {
    return false;
  }
}

export async function sendApplicationMail(
  channel: Channel,
  mail: Message,
  fetcher: typeof fetch = fetch,
) {
  const saved = await savedSmtp();
  const smtp = saved || smtpConfig();
  if (smtp) {
    const { default: nodemailer } = await import("nodemailer");
    const transport = nodemailer.createTransport({
      host: saved ? await resolveSmtpAddress(smtp.host) : smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      requireTLS: smtp.port === 587,
      tls: { minVersion: "TLSv1.2", servername: smtp.host },
      auth: { user: smtp.user, pass: smtp.pass },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 7000,
    });
    try {
      const result = await transport.sendMail({
        from: saved ? smtp.user : process.env["SMTP_FROM"]?.trim() || smtp.user,
        to: mail.to,
        replyTo: mail.replyTo,
        subject: mail.subject,
        text: mail.text,
      });
      if (!result.accepted.length) throw Error("SMTP recipient rejected");
    } finally {
      transport.close();
    }
    return;
  }
  if (!resendConfigured(channel))
    throw Error("Mail transport is not configured");
  const response = await fetcher("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env["RESEND_API_KEY"],
      "Content-Type": "application/json",
      "Idempotency-Key": mail.key,
    },
    body: JSON.stringify({
      from: resendFrom(channel),
      to: [mail.to],
      subject: mail.subject,
      text: mail.text,
      ...(mail.replyTo && { reply_to: mail.replyTo }),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error("Mail provider rejected the message");
}
