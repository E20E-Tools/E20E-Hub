import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Info } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { saveContactInfo } from "@/lib/admin.functions";
import {
  getContactSettings,
  saveContactSettings,
  testContactMail,
  saveSmtpSettings,
} from "@/lib/contact-settings.functions";
import { smtpSettingsSchema, type SmtpDraft } from "@/lib/smtp-settings.shared";
import type { Catalog } from "@/lib/catalog";
import type { ContactInfo } from "@/lib/contact-info";
import {
  BilingualField,
  Card,
  ErrorBlock,
  LoadingBlock,
  SaveBar,
  SettingRow,
  useAdminCopy,
  useDraft,
} from "./ui";

type Notify = {
  recipientEmail: string;
  notifyEnabled: boolean;
  autoReplyEnabled: boolean;
  autoReplyText: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactSettings({ catalog }: { catalog: Catalog }) {
  const { t, date, language } = useAdminCopy();
  const ar = language === "ar";
  const queryClient = useQueryClient();
  const info = useDraft<ContactInfo>({ ...catalog.settings.contactInfo });
  const settings = useQuery({
    queryKey: ["admin", "contact-settings"],
    queryFn: () => getContactSettings(),
  });
  const notify = useDraft<Notify>(
    settings.data
      ? {
          recipientEmail: settings.data.recipientEmail,
          notifyEnabled: settings.data.notifyEnabled,
          autoReplyEnabled: settings.data.autoReplyEnabled,
          autoReplyText: settings.data.autoReplyText,
        }
      : undefined,
  );
  const saveInfo = useServerFn(saveContactInfo);
  const saveNotify = useServerFn(saveContactSettings);
  const sendTest = useServerFn(testContactMail);
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const transport = useDraft<SmtpDraft>(
    settings.data
      ? {
          enabled: settings.data.smtp.enabled,
          host: settings.data.smtp.host,
          port: settings.data.smtp.port,
          username: settings.data.smtp.username,
          password: "",
        }
      : undefined,
  );
  const saveSmtp = useServerFn(saveSmtpSettings);
  const [smtpBusy, setSmtpBusy] = useState(false);
  const [smtpResult, setSmtpResult] = useState("");
  const setTransport = (patch: Partial<SmtpDraft>) =>
    transport.setValue((current) => ({ ...current, ...patch }));
  const saveTransport = async () => {
    const draft = smtpSettingsSchema.safeParse(transport.value);
    if (!draft.success) {
      setSmtpResult(
        ar
          ? "تحقق من اسم الخادم والبريد والمنفذ."
          : "Check the server name, mailbox, and port.",
      );
      return;
    }
    setSmtpBusy(true);
    setSmtpResult("");
    setTestResult("");
    try {
      const result = await saveSmtp({ data: draft.data });
      if (!result.ok) {
        const messages = {
          password: ar
            ? "أدخل كلمة المرور لهذا الخادم والحساب."
            : "Enter the password for this server and mailbox.",
          host: ar
            ? "تعذّر التحقق من عنوان خادم البريد."
            : "Could not verify the mail server address.",
          conflict: ar
            ? "تغيّرت الإعدادات أثناء الحفظ. أعد تحميلها ثم حاول مجددًا."
            : "Settings changed while saving. Reload and try again.",
          save: ar
            ? "تعذّر حفظ إعدادات SMTP."
            : "Could not save SMTP settings.",
        };
        setSmtpResult(messages[result.reason]);
        return;
      }
      transport.reset({ ...draft.data, password: "" });
      await queryClient.invalidateQueries({
        queryKey: ["admin", "contact-settings"],
      });
      setSmtpResult(ar ? "حُفظت إعدادات SMTP." : "SMTP settings saved.");
    } catch {
      setSmtpResult(
        ar ? "تعذّر حفظ إعدادات SMTP." : "Could not save SMTP settings.",
      );
    } finally {
      setSmtpBusy(false);
    }
  };

  const c = info.value!;
  const n = notify.value;
  const setInfo = (patch: Partial<ContactInfo>) =>
    info.setValue((current) => ({ ...current, ...patch }));
  const setNotify = (patch: Partial<Notify>) =>
    notify.setValue((current) => ({ ...current, ...patch }));

  const save = async () => {
    const found: Record<string, string> = {};
    if (info.dirty && c.email.trim() && !EMAIL.test(c.email.trim()))
      found["email"] = t("invalidEmail");
    if (
      info.dirty &&
      c.website.trim() &&
      !/^https:\/\/\S+$/i.test(c.website.trim())
    )
      found["website"] = t("invalidUrl");
    if (notify.dirty && n && !EMAIL.test(n.recipientEmail.trim()))
      found["recipient"] = t("invalidEmail");
    setErrors(found);
    if (Object.keys(found).length) return void toast.error(t("saveFailed"));
    setBusy(true);
    try {
      if (info.dirty) {
        const result = await saveInfo({ data: c });
        if (!result.ok) return void toast.error(t(result.message));
        info.reset(c);
        await queryClient.invalidateQueries({ queryKey: ["catalog"] });
      }
      if (notify.dirty && n) {
        const result = await saveNotify({ data: n });
        if (!result.ok) return void toast.error(t(result.message));
        notify.reset(n);
        await queryClient.invalidateQueries({
          queryKey: ["admin", "contact-settings"],
        });
      }
      toast.success(t("saved"));
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  const testDelivery = async () => {
    setTestBusy(true);
    setTestResult("");
    try {
      const result = await sendTest();
      setTestResult(
        result.ok
          ? ar
            ? "قبل خادم البريد رسالة الاختبار. تحقق من صندوق الوارد."
            : "The mail server accepted the test. Check the inbox."
          : result.reason === "limit"
            ? ar
              ? "بلغت حد اختبار البريد. حاول لاحقًا."
              : "The mail test limit was reached. Try again later."
            : ar
              ? "تعذّر إرسال الاختبار. راجع إعدادات SMTP."
              : "The test could not be sent. Check your SMTP settings.",
      );
    } catch {
      setTestResult(
        ar ? "تعذّر إرسال الاختبار." : "The test could not be sent.",
      );
    } finally {
      setTestBusy(false);
    }
  };

  return (
    <div className="grid gap-5">
      <Card title={t("publicContact")} description={t("publicContactDesc")}>
        <SettingRow
          label={t("email")}
          htmlFor="c-email"
          error={errors["email"]}
        >
          <Input
            id="c-email"
            type="email"
            dir="ltr"
            value={c.email}
            onChange={(e) => setInfo({ email: e.target.value })}
          />
        </SettingRow>
        <SettingRow label={t("phone")} htmlFor="c-phone">
          <Input
            id="c-phone"
            dir="ltr"
            value={c.phone}
            onChange={(e) => setInfo({ phone: e.target.value })}
          />
        </SettingRow>
        <SettingRow
          label={t("website")}
          htmlFor="c-web"
          error={errors["website"]}
        >
          <Input
            id="c-web"
            dir="ltr"
            placeholder="https://hub.e20e.tools"
            value={c.website}
            onChange={(e) => setInfo({ website: e.target.value })}
          />
        </SettingRow>
        <div className="pt-4">
          <BilingualField
            label={t("address")}
            ar={c.addressAr}
            en={c.addressEn}
            multiline
            rows={2}
            onChange={(v) => setInfo({ addressAr: v.ar, addressEn: v.en })}
          />
        </div>
      </Card>

      <section
        id="settings-notifications"
        aria-label={t("notifications")}
        tabIndex={-1}
      >
        <Card title={t("notifications")} description={t("notificationsDesc")}>
          {settings.isPending ? <LoadingBlock rows={2} /> : null}
          {settings.isError ? (
            <ErrorBlock onRetry={() => void settings.refetch()} />
          ) : null}
          {settings.data && n ? (
            <>
              {!settings.data.emailSendingActive ? (
                <p className="mb-4 flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {t("emailInactive")}
                </p>
              ) : null}
              <SettingRow
                label={t("recipientEmail")}
                hint={t("recipientEmailHint")}
                htmlFor="n-email"
                error={errors["recipient"]}
              >
                <Input
                  id="n-email"
                  type="email"
                  dir="ltr"
                  value={n.recipientEmail}
                  onChange={(e) =>
                    setNotify({ recipientEmail: e.target.value })
                  }
                />
              </SettingRow>
              <SettingRow label={t("notifyEnabled")} htmlFor="n-notify">
                <Switch
                  id="n-notify"
                  checked={n.notifyEnabled}
                  onCheckedChange={(v) => setNotify({ notifyEnabled: v })}
                />
              </SettingRow>
              <SettingRow label={t("autoReplyEnabled")} htmlFor="n-auto">
                <Switch
                  id="n-auto"
                  checked={n.autoReplyEnabled}
                  onCheckedChange={(v) => setNotify({ autoReplyEnabled: v })}
                />
              </SettingRow>
              {n.autoReplyEnabled ? (
                <SettingRow label={t("autoReplyText")} htmlFor="n-text">
                  <Textarea
                    id="n-text"
                    dir="auto"
                    rows={4}
                    maxLength={1000}
                    value={n.autoReplyText}
                    onChange={(e) =>
                      setNotify({ autoReplyText: e.target.value })
                    }
                  />
                </SettingRow>
              ) : null}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    testBusy ||
                    notify.dirty ||
                    transport.dirty ||
                    smtpBusy ||
                    !settings.data.emailSendingActive
                  }
                  onClick={() => void testDelivery()}
                >
                  {ar ? "أرسل رسالة اختبار" : "Send test email"}
                </Button>
                {testResult && (
                  <p className="text-sm" role="status">
                    {testResult}
                  </p>
                )}
              </div>
              {settings.data.updatedAt ? (
                <p className="pt-3 text-xs text-muted-foreground">
                  {t("lastUpdated", { date: date(settings.data.updatedAt) })}
                  {settings.data.updatedBy
                    ? ` · ${settings.data.updatedBy}`
                    : ""}
                </p>
              ) : null}
            </>
          ) : null}
        </Card>
      </section>
      {transport.value && settings.data && (
        <Card
          title={
            ar ? "خادم البريد الصادر (SMTP)" : "Outgoing mail server (SMTP)"
          }
          description={
            ar
              ? "احفظ إعدادات حساب cPanel لتستخدمها إشعارات الطلبات ورسائل العملاء. تُشفّر كلمة المرور عند الحفظ."
              : "Save the cPanel mailbox settings for request notices and customer emails. The password is encrypted when saved."
          }
        >
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void saveTransport();
            }}
          >
            <SettingRow
              label={ar ? "استخدام SMTP المحفوظ" : "Use saved SMTP"}
              htmlFor="smtp-enabled"
            >
              <Switch
                id="smtp-enabled"
                checked={transport.value.enabled}
                onCheckedChange={(enabled) => setTransport({ enabled })}
              />
            </SettingRow>
            <SettingRow
              label={ar ? "خادم البريد الصادر" : "Outgoing server"}
              htmlFor="smtp-host"
            >
              <Input
                id="smtp-host"
                value={transport.value.host}
                dir="ltr"
                required
                autoComplete="off"
                maxLength={253}
                onChange={(event) => setTransport({ host: event.target.value })}
              />
            </SettingRow>
            <SettingRow
              label={ar ? "المنفذ والتشفير" : "Port and encryption"}
              htmlFor="smtp-port"
            >
              <select
                id="smtp-port"
                dir="ltr"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={transport.value.port}
                onChange={(event) =>
                  setTransport({
                    port: event.target.value === "587" ? 587 : 465,
                  })
                }
              >
                <option value="465">465 · TLS</option>
                <option value="587">587 · STARTTLS</option>
              </select>
            </SettingRow>
            <SettingRow
              label={ar ? "حساب البريد المرسِل" : "Sender mailbox"}
              htmlFor="smtp-user"
            >
              <Input
                id="smtp-user"
                type="email"
                dir="ltr"
                required
                maxLength={255}
                autoComplete="off"
                value={transport.value.username}
                onChange={(event) =>
                  setTransport({ username: event.target.value })
                }
              />
            </SettingRow>
            <SettingRow
              label={ar ? "كلمة مرور البريد" : "Mailbox password"}
              htmlFor="smtp-password"
              hint={
                settings.data.smtp.hasPassword
                  ? ar
                    ? "كلمة المرور محفوظة. اترك الحقل فارغًا للاحتفاظ بها، أو اكتبها مجددًا عند تغيير الخادم أو الحساب."
                    : "A password is saved. Leave blank to keep it, or re-enter it when changing the server or account."
                  : ar
                    ? "كلمة مرور حساب البريد في cPanel."
                    : "The password for the cPanel mailbox."
              }
            >
              <Input
                id="smtp-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                maxLength={512}
                value={transport.value.password}
                onChange={(event) =>
                  setTransport({ password: event.target.value })
                }
              />
            </SettingRow>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                disabled={!transport.dirty || smtpBusy || busy}
              >
                {ar ? "حفظ إعدادات SMTP" : "Save SMTP settings"}
              </Button>
              {smtpResult && (
                <p role="status" className="text-sm">
                  {smtpResult}
                </p>
              )}
            </div>
          </form>
        </Card>
      )}
      <SaveBar
        dirty={info.dirty || notify.dirty}
        busy={busy}
        onSave={() => void save()}
        onDiscard={() => {
          info.discard();
          notify.discard();
        }}
      />
    </div>
  );
}
