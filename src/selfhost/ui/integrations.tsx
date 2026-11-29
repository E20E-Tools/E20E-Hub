import { useEffect, useState } from "react";
import { CloudUpload, Mail, Save, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Mail (SMTP) and optional keys, entered after the site runs (self-hosted). Stored encrypted
 * on the server (server: integrations.ts); secret values are never sent back, only whether
 * they are set. A value set in the server's .env is shown as such and cannot be changed here.
 */
type State = {
  key: string;
  secret: boolean;
  source: "env" | "panel" | null;
  value: string | null;
};

const LABELS: Record<string, [string, string, string]> = {
  // key: [Arabic, English, placeholder]
  SMTP_HOST: ["خادم SMTP", "SMTP host", "smtp.example.com"],
  SMTP_PORT: ["المنفذ", "Port", "587"],
  SMTP_USER: ["اسم المستخدم", "User", "user@example.com"],
  SMTP_PASSWORD: ["كلمة المرور", "Password", ""],
  SMTP_FROM: ["المرسل", "From", "EA-Hub <no-reply@example.com>"],
  OPENAI_API_KEY: [
    "مفتاح OpenAI (البحث الدلالي)",
    "OpenAI key (semantic search)",
    "sk-…",
  ],
  TURNSTILE_SITE_KEY: ["Turnstile: مفتاح الموقع", "Turnstile site key", ""],
  TURNSTILE_SECRET_KEY: [
    "Turnstile: المفتاح السري",
    "Turnstile secret key",
    "",
  ],
};
const MAIL = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASSWORD",
  "SMTP_FROM",
];
const KEYS = ["OPENAI_API_KEY", "TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"];
Object.assign(LABELS, {
  OFFSITE_S3_BUCKET: ["الحاوية (Bucket)", "Bucket", "my-backups"],
  OFFSITE_S3_REGION: ["المنطقة", "Region", "eu-central-1 / auto"],
  OFFSITE_S3_ENDPOINT: [
    "عنوان الخدمة (لغير AWS)",
    "Endpoint (not for AWS)",
    "https://<account>.r2.cloudflarestorage.com",
  ],
  OFFSITE_S3_ACCESS_KEY_ID: ["مفتاح الوصول", "Access key ID", ""],
  OFFSITE_S3_SECRET_ACCESS_KEY: ["المفتاح السري", "Secret access key", ""],
  OFFSITE_S3_PREFIX: [
    "المجلد داخل الحاوية",
    "Folder in the bucket",
    "ea-hub-backups",
  ],
} satisfies Record<string, [string, string, string]>);
const OFFSITE = [
  "OFFSITE_S3_BUCKET",
  "OFFSITE_S3_REGION",
  "OFFSITE_S3_ENDPOINT",
  "OFFSITE_S3_ACCESS_KEY_ID",
  "OFFSITE_S3_SECRET_ACCESS_KEY",
  "OFFSITE_S3_PREFIX",
];

async function call(path: string, init?: RequestInit) {
  const { data } = await supabase.auth.getSession();
  const bearer = data.session?.access_token;
  if (!bearer) throw new Error("no session");
  const res = await fetch(`/api/selfhost/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${bearer}`,
      ...(init?.body ? { "content-type": "application/json" } : {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(body["message"] ?? res.status));
  return body;
}

export function Integrations({
  ar,
  backupsHere = true,
}: {
  ar: boolean;
  /** Off-server copies from the panel need the backups folder (Docker Compose). */
  backupsHere?: boolean;
}) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [states, setStates] = useState<State[] | null>(null);
  const [draft, setDraft] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState<"save" | "test" | "offsite" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  async function load() {
    try {
      const body = await call("settings/integrations");
      setStates(body["settings"] as State[]);
      setDraft({});
    } catch (e) {
      setMessage({
        ok: false,
        text: t("تعذّر التحميل: ", "Could not load: ") + (e as Error).message,
      });
    }
  }
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save() {
    setBusy("save");
    setMessage(null);
    try {
      await call("settings/integrations", {
        method: "POST",
        body: JSON.stringify({ values: draft }),
      });
      await load();
      setMessage({
        ok: true,
        text: t("تم الحفظ، ويعمل فوراً.", "Saved; in use right away."),
      });
    } catch (e) {
      setMessage({
        ok: false,
        text: t("تعذّر الحفظ: ", "Could not save: ") + (e as Error).message,
      });
    } finally {
      setBusy(null);
    }
  }

  async function test() {
    setBusy("test");
    setMessage(null);
    try {
      const body = await call("settings/integrations/test", { method: "POST" });
      setMessage({
        ok: true,
        text:
          t("أُرسلت رسالة تجريبية إلى ", "Test e-mail sent to ") +
          String(body["sent"]),
      });
    } catch (e) {
      setMessage({
        ok: false,
        text: t("تعذّر الإرسال: ", "Could not send: ") + (e as Error).message,
      });
    } finally {
      setBusy(null);
    }
  }

  async function testStorage() {
    setBusy("offsite");
    setMessage(null);
    try {
      const body = await call("settings/integrations/test-offsite", {
        method: "POST",
      });
      setMessage({
        ok: true,
        text:
          t(
            "الاتصال يعمل، وستُنسخ النسخ الاحتياطية كل ساعة إلى ",
            "The connection works; backups are copied every hour to ",
          ) + String(body["ok"]),
      });
    } catch (e) {
      setMessage({
        ok: false,
        text:
          t("تعذّر الاتصال: ", "Connection failed: ") + (e as Error).message,
      });
    } finally {
      setBusy(null);
    }
  }

  async function copyNow() {
    setBusy("offsite");
    setMessage(null);
    try {
      const body = await call("backups/offsite", { method: "POST" });
      const copied = (body["copied"] as string[] | undefined) ?? [];
      setMessage({
        ok: true,
        text: body["busy"]
          ? t(
              "النسخ جارٍ بالفعل، وستظهر النتيجة بجانب كل نسخة عند انتهائه.",
              "A copy is already running; the result shows next to each backup when it ends.",
            )
          : copied.length
            ? t("نُسخت: ", "Copied: ") + copied.join(" · ")
            : t(
                "لا جديد للنسخ (كل النسخ موجودة خارج الخادم، أو أحدثها عمره أقل من 10 دقائق).",
                "Nothing new to copy (all backups are already there, or the newest is under 10 minutes old).",
              ),
      });
    } catch (e) {
      setMessage({
        ok: false,
        text: t("تعذّر النسخ: ", "Copy failed: ") + (e as Error).message,
      });
    } finally {
      setBusy(null);
    }
  }

  const byKey = new Map((states ?? []).map((s) => [s.key, s]));
  const changed = Object.keys(draft).length > 0;
  const smtpOn = byKey.get("SMTP_HOST")?.source != null;

  function field(key: string) {
    const s = byKey.get(key);
    if (!s) return null;
    const [la, le, ph] = LABELS[key] ?? [key, key, ""];
    const id = `integration-${key}`;
    const locked = s.source === "env";
    const pending = key in draft;
    const value = pending
      ? (draft[key] ?? "")
      : s.secret
        ? ""
        : (s.value ?? "");
    const hint = locked
      ? t(
          "محدّد في ملف إعدادات الخادم (.env)",
          "Set in the server settings file (.env)",
        )
      : s.secret && s.source === "panel" && !pending
        ? t(
            "محفوظ. اكتب قيمة جديدة لتغييره.",
            "Saved. Type a new value to change it.",
          )
        : "";
    return (
      <div key={key} className="space-y-1">
        <Label htmlFor={id} className="text-xs">
          {t(la, le)}
        </Label>
        <div className="flex gap-2">
          <Input
            id={id}
            dir="ltr"
            type={s.secret ? "password" : "text"}
            autoComplete={s.secret ? "new-password" : "off"}
            disabled={locked || busy !== null}
            placeholder={s.secret && s.source ? "••••••••" : ph}
            value={value}
            onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
          />
          {s.secret && s.source === "panel" && !locked && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() => setDraft((d) => ({ ...d, [key]: null }))}
            >
              {t("حذف", "Clear")}
            </Button>
          )}
        </div>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        {pending && draft[key] === null && (
          <p className="text-xs text-muted-foreground">
            {t("سيُحذف عند الحفظ.", "Will be cleared when you save.")}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-4 border-t pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Mail className="h-4 w-4" />
        {t("البريد والمفاتيح", "Mail and keys")}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {t(
          "اختيارية: الموقع يعمل دونها. البريد يلزم لاستعادة كلمة المرور والإشعارات، ومفتاح OpenAI للبحث الدلالي، وTurnstile للحماية من البوتات. تُحفظ مشفّرة.",
          "Optional: the site runs without them. Mail is needed for password reset and notifications, the OpenAI key for semantic search, Turnstile for bot protection. Stored encrypted.",
        )}
      </p>
      {states === null ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {t("جارٍ التحميل…", "Loading…")}
        </p>
      ) : (
        <>
          <h4 className="mt-4 text-xs font-semibold uppercase text-muted-foreground">
            {t("البريد (SMTP)", "E-mail (SMTP)")}
          </h4>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {MAIL.map(field)}
          </div>
          <h4 className="mt-4 text-xs font-semibold uppercase text-muted-foreground">
            {t("مفاتيح اختيارية", "Optional keys")}
          </h4>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {KEYS.map(field)}
          </div>
          {backupsHere && (
            <>
              <h4 className="mt-4 text-xs font-semibold uppercase text-muted-foreground">
                {t(
                  "نسخ احتياطية خارج الخادم (S3)",
                  "Off-server backup copies (S3)",
                )}
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                {t(
                  "تُنسخ كل نسخة احتياطية تلقائياً كل ساعة إلى تخزين S3 خارج الخادم (AWS أو Backblaze أو Cloudflare R2 أو Wasabi أو MinIO)، فتبقى إذا فُقد الخادم. اترك العنوان فارغاً لـ AWS.",
                  "Every backup is copied each hour to S3 storage outside this server (AWS, Backblaze, Cloudflare R2, Wasabi, MinIO), so it survives losing the server. Leave the endpoint empty for AWS.",
                )}
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {OFFSITE.map(field)}
              </div>
            </>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!changed || busy !== null}
              onClick={() => void save()}
            >
              <Save className="me-1 h-4 w-4" />
              {busy === "save" ? t("جارٍ الحفظ…", "Saving…") : t("حفظ", "Save")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!smtpOn || changed || busy !== null}
              onClick={() => void test()}
            >
              <Send className="me-1 h-4 w-4" />
              {busy === "test"
                ? t("جارٍ الإرسال…", "Sending…")
                : t("إرسال رسالة تجريبية", "Send a test e-mail")}
            </Button>
            {backupsHere && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={
                  byKey.get("OFFSITE_S3_BUCKET")?.source == null ||
                  changed ||
                  busy !== null
                }
                onClick={() => void testStorage()}
              >
                <CloudUpload className="me-1 h-4 w-4" />
                {busy === "offsite"
                  ? t("جارٍ الاختبار…", "Testing…")
                  : t("اختبار التخزين الخارجي", "Test off-server storage")}
              </Button>
            )}
            {backupsHere && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={
                  byKey.get("OFFSITE_S3_BUCKET")?.source == null ||
                  changed ||
                  busy !== null
                }
                onClick={() => void copyNow()}
              >
                {t("انسخ الآن", "Copy now")}
              </Button>
            )}
          </div>
        </>
      )}
      {message && (
        <p
          role="status"
          className={`mt-3 text-sm ${message.ok ? "text-emerald-600" : "text-destructive"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
