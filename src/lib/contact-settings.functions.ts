import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { smtpSettingsSchema } from "./smtp-settings.shared";

export type ContactSettingsView = {
  smtp: {
    enabled: boolean;
    host: string;
    port: 465 | 587;
    username: string;
    hasPassword: boolean;
  };
  recipientEmail: string;
  emailSendingActive: boolean;
  notifyEnabled: boolean;
  autoReplyEnabled: boolean;
  autoReplyText: string;
  updatedAt: string | null;
  updatedBy: string;
};

async function verify(context: import("./admin-guard.server").GuardContext) {
  const { requireAdmin } = await import("./admin-guard.server");
  await requireAdmin(context);
}

export const getContactSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ContactSettingsView> => {
    await verify(context);
    const { supabaseAdmin } =
      await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("contact_settings")
      .select("*")
      .eq("id", true)
      .maybeSingle();
    if (error) throw new Error("Contact settings load failed");
    const { readSmtpSettings } = await import("./smtp-settings.server");
    const smtp = await readSmtpSettings();
    return {
      smtp: {
        enabled: smtp.enabled,
        host: smtp.host || "business32-4.web-hosting.com",
        port: smtp.port === 587 ? 587 : 465,
        username: smtp.username || "ea@e20e.tools",
        hasPassword: Boolean(smtp.encrypted_password),
      },
      recipientEmail: data?.recipient_email ?? "ea@e20e.tools",
      emailSendingActive: await (
        await import("./contact-notify.server")
      ).contactMailConfigured(),
      notifyEnabled: data?.notify_enabled ?? true,
      autoReplyEnabled: data?.auto_reply_enabled ?? false,
      autoReplyText: data?.auto_reply_text ?? "",
      updatedAt: data?.updated_at ?? null,
      updatedBy: data?.updated_by ?? "",
    };
  });

export const contactSettingsSchema = z.object({
  recipientEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("اكتب بريد استلام صحيحًا.")
    .max(255),
  notifyEnabled: z.boolean(),
  autoReplyEnabled: z.boolean(),
  autoReplyText: z.string().trim().max(1000),
});

export const saveContactSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => contactSettingsSchema.parse(input))
  .handler(
    async ({
      data,
      context,
    }): Promise<{ ok: true } | { ok: false; message: string }> => {
      await verify(context);
      const email = (context.claims as { email?: unknown } | null)?.email;
      const actor = typeof email === "string" ? email : "";
      const { supabaseAdmin } =
        await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("contact_settings").upsert({
        id: true,
        recipient_email: data.recipientEmail,
        notify_enabled: data.notifyEnabled,
        auto_reply_enabled: data.autoReplyEnabled,
        auto_reply_text: data.autoReplyText,
        updated_at: new Date().toISOString(),
        updated_by: actor,
      } as never);
      if (error) return { ok: false, message: "errSaveContactSettings" };
      await supabaseAdmin.from("admin_activity").insert({
        actor_id: context.userId,
        actor_email: actor,
        action: "contact.settings",
        target: data.recipientEmail.slice(0, 200),
      });
      return { ok: true };
    },
  );

export const testContactMail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<{ ok: boolean; reason?: "limit" | "failed" }> => {
      await verify(context);
      const { consumeLimits } = await import("./rate-limit.server");
      const allowed = await consumeLimits([
        {
          bucket: "mail:admin-test",
          subject: context.userId,
          limit: 3,
          windowSeconds: 600,
        },
      ]);
      if (!allowed) return { ok: false, reason: "limit" };

      const { supabaseAdmin } =
        await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin
        .from("contact_settings")
        .select("recipient_email")
        .eq("id", true)
        .maybeSingle();
      if (error) return { ok: false, reason: "failed" };
      const address = contactSettingsSchema.shape.recipientEmail.safeParse(
        data?.recipient_email ?? "ea@e20e.tools",
      );
      if (!address.success) return { ok: false, reason: "failed" };
      try {
        const { sendApplicationMail } =
          await import("./application-mail.server");
        await sendApplicationMail("notification", {
          to: address.data,
          subject: "E20E.Tools | رسالة اختبار البريد",
          text: "هذه رسالة اختبار من إعدادات البريد في E20E.Tools.\nThis is a test from the E20E.Tools email settings.",
          key: "contact-test-" + crypto.randomUUID(),
        });
        return { ok: true };
      } catch {
        return { ok: false, reason: "failed" };
      }
    },
  );

export const saveSmtpSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => smtpSettingsSchema.parse(value))
  .handler(
    async ({
      data,
      context,
    }): Promise<
      | { ok: true }
      | { ok: false; reason: "password" | "host" | "conflict" | "save" }
    > => {
      await verify(context);
      const { readSmtpSettings, resolveSmtpAddress } =
        await import("./smtp-settings.server");
      const { encryptSecret } = await import("./server-keys.server");
      const { supabaseAdmin } =
        await import("@/integrations/supabase/client.server");
      try {
        const current = await readSmtpSettings();
        const sameMailbox =
          data.host === current.host &&
          data.port === current.port &&
          data.username === current.username;
        if (
          data.enabled &&
          !data.password &&
          !(sameMailbox && current.encrypted_password)
        ) {
          return { ok: false, reason: "password" };
        }
        if (data.enabled) {
          try {
            await resolveSmtpAddress(data.host);
          } catch {
            return { ok: false, reason: "host" };
          }
        }
        const password = data.password
          ? await encryptSecret(data.password)
          : sameMailbox
            ? current.encrypted_password
            : null;
        const { data: saved, error } = await supabaseAdmin
          .from("smtp_settings")
          .update({
            enabled: data.enabled,
            host: data.host,
            port: data.port,
            username: data.username,
            encrypted_password: password,
            revision: current.revision + 1,
          })
          .eq("id", true)
          .eq("revision", current.revision)
          .select("id")
          .maybeSingle();
        if (error) return { ok: false, reason: "save" };
        if (!saved) return { ok: false, reason: "conflict" };
        return { ok: true };
      } catch {
        return { ok: false, reason: "save" };
      }
    },
  );
