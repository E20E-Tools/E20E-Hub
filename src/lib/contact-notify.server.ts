import { z } from "zod";
import { mailConfigured, sendApplicationMail } from "./application-mail.server";

const SYSTEM_ACTOR = "00000000-0000-0000-0000-000000000000";
const email = z.string().trim().email().max(255);
export const contactMailConfigured = () => mailConfigured("notification");

export async function notifyContactSubmission(
  messageId: string,
  kind = "request.general",
) {
  try {
    const { supabaseAdmin } =
      await import("@/integrations/supabase/client.server");
    const { data: settings, error: settingsError } = await supabaseAdmin
      .from("contact_settings")
      .select(
        "recipient_email, notify_enabled, auto_reply_enabled, auto_reply_text",
      )
      .eq("id", true)
      .maybeSingle();
    if (settingsError) throw Error("Contact settings unavailable");
    const notify = settings?.notify_enabled ?? true;
    const autoReply = settings?.auto_reply_enabled ?? false;
    if (!notify && !autoReply) return;

    const audit = async (action: string, note: string) => {
      await supabaseAdmin.from("admin_activity").insert({
        actor_id: SYSTEM_ACTOR,
        actor_email: "system",
        action,
        target: `${kind} ${messageId} ${note}`.slice(0, 200),
      });
    };
    if (!(await contactMailConfigured())) {
      await audit("contact.email_skipped", "email sending inactive");
      return;
    }

    const support = kind.startsWith("support.");
    const { data: submission, error } = support
      ? await supabaseAdmin
          .from("support_offers")
          .select("name,email,body:message")
          .eq("id", messageId)
          .single()
      : await supabaseAdmin
          .from("suggestion_requests")
          .select("name,email,body:need")
          .eq("id", messageId)
          .single();
    if (error || !submission) {
      await audit("contact.email_failed", "submission unavailable");
      return;
    }
    const visitor = email.safeParse(submission.email);
    const inbox = email.safeParse(settings?.recipient_email || "ea@e20e.tools");
    const deliveries: Promise<void>[] = [];
    if (notify && inbox.success) {
      deliveries.push(
        sendApplicationMail("notification", {
          to: inbox.data,
          key: `contact-admin-${messageId}`,
          subject: "طلب جديد على منصة E20E.Tools",
          text: [
            `رقم الطلب: ${messageId}`,
            `نوع الطلب: ${kind}`,
            `الاسم: ${submission.name}`,
            `البريد: ${submission.email}`,
            "",
            submission.body?.slice(0, 2500),
            "",
            `لوحة الإدارة: https://www.e20e.tools/admin?section=customers&tab=${support ? "offers" : "requests"}`,
          ].join("\n"),
          ...(visitor.success && { replyTo: visitor.data }),
        }),
      );
    }
    if (autoReply && visitor.success) {
      const ar = /\p{Script=Arabic}/u.test(submission.name + submission.body);
      const fallback = ar
        ? "شكرًا لتواصلك مع E20E.Tools. تم استلام رسالتك."
        : "Thank you for contacting E20E.Tools. We received your message.";
      deliveries.push(
        sendApplicationMail("notification", {
          to: visitor.data,
          key: `contact-confirm-${messageId}`,
          subject: ar
            ? "تم استلام رسالتك في E20E.Tools"
            : "E20E.Tools received your message",
          text: `${settings?.auto_reply_text?.trim() || fallback}\n\n${ar ? "رقم الطلب" : "Request reference"}: ${messageId}`,
          ...(inbox.success && { replyTo: inbox.data }),
        }),
      );
    }
    const results = await Promise.allSettled(deliveries);
    const sent = results.filter(
      (result) => result.status === "fulfilled",
    ).length;
    if (sent > 0) await audit("contact.email_sent", `${sent} accepted`);
    if (sent !== results.length || (notify && !inbox.success))
      await audit("contact.email_failed", "one or more notices failed");
  } catch {
    console.error("contact notification failed");
  }
}
