import { useEffect, useState } from "react";
import { CloudUpload, Mail, Save, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BackupEncryption } from "./backup-encryption";
import { DocLink } from "./docs-help";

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
  SMTP_FROM: ["المرسل", "From", "E20E-Hub <no-reply@example.com>"],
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
Object.assign(LABELS, {
  OFFSITE_REMOTE_HOST: ["الخادم", "Server", "nas.example.com"],
  OFFSITE_REMOTE_USER: ["اسم المستخدم", "User", "backup"],
  OFFSITE_REMOTE_PASSWORD: ["كلمة المرور", "Password", ""],
  OFFSITE_REMOTE_SSH_KEY: [
    "مفتاح SSH الخاص (بدلاً من كلمة المرور)",
    "SSH private key (instead of a password)",
    "-----BEGIN OPENSSH PRIVATE KEY-----",
  ],
  OFFSITE_REMOTE_DOMAIN: [
    "النطاق (Domain)، اختياري",
    "Domain (optional)",
    "WORKGROUP",
  ],
  OFFSITE_REMOTE_URL: [
    "عنوان WebDAV",
    "WebDAV URL",
    "https://cloud.example.com/remote.php/dav/files/backup",
  ],
  OFFSITE_KEEP_DAYS: [
    "احذف النسخ هناك بعد (أيام، 7 على الأقل)",
    "Delete copies there after (days, at least 7)",
    "90",
  ],
  OFFSITE_REMOTE_VENDOR: [
    "نوع الخدمة",
    "Service",
    "other / nextcloud / owncloud / sharepoint",
  ],
} satisfies Record<string, [string, string, string]>);

type Kind = "s3" | "sftp" | "smb" | "webdav" | "folder";
const KINDS: [Kind, string, string][] = [
  ["s3", "تخزين S3", "S3 storage"],
  ["sftp", "SFTP (خادم SSH)", "SFTP (SSH server)"],
  ["smb", "SMB (مشاركة Windows أو NAS)", "SMB (Windows share or NAS)"],
  ["webdav", "WebDAV (Nextcloud وownCloud)", "WebDAV (Nextcloud, ownCloud)"],
  [
    "folder",
    "مجلد على الخادم (NFS أو قرص ثانٍ)",
    "Folder on the server (NFS or a second disk)",
  ],
];
/** The settings of each kind, in the order shown. */
const FIELDS: Record<Kind, string[]> = {
  s3: [
    "OFFSITE_S3_BUCKET",
    "OFFSITE_S3_REGION",
    "OFFSITE_S3_ENDPOINT",
    "OFFSITE_S3_ACCESS_KEY_ID",
    "OFFSITE_S3_SECRET_ACCESS_KEY",
    "OFFSITE_S3_PREFIX",
  ],
  sftp: [
    "OFFSITE_REMOTE_HOST",
    "OFFSITE_REMOTE_PORT",
    "OFFSITE_REMOTE_USER",
    "OFFSITE_REMOTE_PASSWORD",
    "OFFSITE_REMOTE_PATH",
    "OFFSITE_REMOTE_SSH_KEY",
  ],
  smb: [
    "OFFSITE_REMOTE_HOST",
    "OFFSITE_REMOTE_PORT",
    "OFFSITE_REMOTE_USER",
    "OFFSITE_REMOTE_PASSWORD",
    "OFFSITE_REMOTE_DOMAIN",
    "OFFSITE_REMOTE_PATH",
  ],
  webdav: [
    "OFFSITE_REMOTE_URL",
    "OFFSITE_REMOTE_VENDOR",
    "OFFSITE_REMOTE_USER",
    "OFFSITE_REMOTE_PASSWORD",
    "OFFSITE_REMOTE_PATH",
  ],
  folder: ["OFFSITE_REMOTE_PATH"],
};
/** The path field's label and example per kind. */
const PATH_LABEL: Record<Kind, [string, string, string]> = {
  s3: ["", "", ""],
  sftp: ["المجلد على الخادم", "Folder on the server", "ea-hub-backups"],
  smb: ["المشاركة/المجلد", "Share/folder", "backups/ea-hub"],
  webdav: ["المجلد", "Folder", "ea-hub-backups"],
  folder: [
    "مجلد داخل المجلد المركّب",
    "Folder inside the mounted folder",
    "ea-hub-backups",
  ],
};
/** A destination is set once its main setting is there. */
const MAIN: Record<Kind, string> = {
  s3: "OFFSITE_S3_BUCKET",
  sftp: "OFFSITE_REMOTE_HOST",
  smb: "OFFSITE_REMOTE_HOST",
  webdav: "OFFSITE_REMOTE_URL",
  folder: "OFFSITE_KIND",
};
type HostKey = { type: string; line: string; fingerprint: string };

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
  const [busy, setBusy] = useState<
    "save" | "test" | "release" | "offsite" | null
  >(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  /** SFTP: the server's key from the last test, waiting to be trusted. */
  const [hostKey, setHostKey] = useState<
    (HostKey & { changed: boolean }) | null
  >(null);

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

  async function testRelease() {
    setBusy("release");
    setMessage(null);
    try {
      const body = await call("settings/integrations/test-release", {
        method: "POST",
      });
      setMessage({
        ok: true,
        text:
          t("أُرسل بريد الإصدار ", "Release e-mail for ") +
          String(body["version"]) +
          t(" كتجربة إلى ", " sent as a test to ") +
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
    setHostKey(null);
    try {
      const body = await call("settings/integrations/test-offsite", {
        method: "POST",
      });
      if (body["hostKey"]) {
        const k = body["hostKey"] as HostKey;
        setHostKey({ ...k, changed: Boolean(body["changed"]) });
        setMessage({
          ok: false,
          text: body["changed"]
            ? t(
                "تغيّر مفتاح الخادم عن المفتاح الموثوق! لا تثق به إلا إذا كنت تعرف السبب (مثل إعادة تثبيت الخادم).",
                "The server's key changed from the trusted one! Trust it only if you know why (for example, the server was reinstalled).",
              )
            : t(
                "قارن بصمة مفتاح الخادم مع مسؤول الخادم، ثم اضغط «ثق بهذا المفتاح».",
                "Compare the server's key fingerprint with its administrator, then press Trust this key.",
              ),
        });
        return;
      }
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

  async function trustKey() {
    if (!hostKey) return;
    setBusy("save");
    try {
      await call("settings/integrations", {
        method: "POST",
        body: JSON.stringify({
          values: { OFFSITE_REMOTE_HOST_KEY: hostKey.line },
        }),
      });
      setHostKey(null);
      await load();
    } catch (e) {
      setMessage({
        ok: false,
        text: t("تعذّر الحفظ: ", "Could not save: ") + (e as Error).message,
      });
      return;
    } finally {
      setBusy(null);
    }
    await testStorage();
  }

  async function copyNow() {
    setBusy("offsite");
    setMessage(null);
    try {
      const body = await call("backups/offsite", { method: "POST" });
      const copied = (body["copied"] as string[] | undefined) ?? [];
      const removed = (body["removed"] as string[] | undefined) ?? [];
      const gone = removed.length
        ? t(" · حُذفت من هناك (قديمة): ", " · Deleted there (old): ") +
          removed.join(" · ")
        : "";
      setMessage({
        ok: true,
        text: body["busy"]
          ? t(
              "النسخ جارٍ بالفعل، وستظهر النتيجة بجانب كل نسخة عند انتهائه.",
              "A copy is already running; the result shows next to each backup when it ends.",
            )
          : copied.length
            ? t("نُسخت: ", "Copied: ") + copied.join(" · ") + gone
            : t(
                "لا جديد للنسخ (كل النسخ موجودة خارج الخادم، أو أحدثها عمره أقل من 10 دقائق).",
                "Nothing new to copy (all backups are already there, or the newest is under 10 minutes old).",
              ) + gone,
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
  const savedKind = (byKey.get("OFFSITE_KIND")?.value ||
    (byKey.get("OFFSITE_S3_BUCKET")?.source ? "s3" : "")) as Kind | "";
  const kind = ((draft["OFFSITE_KIND"] ?? savedKind) || "s3") as Kind;
  const offsiteSet =
    savedKind !== "" && byKey.get(MAIN[savedKind])?.source != null;

  function field(key: string) {
    const s = byKey.get(key);
    if (!s) return null;
    const [la, le, ph] =
      key === "OFFSITE_REMOTE_PATH"
        ? PATH_LABEL[kind]
        : key === "OFFSITE_REMOTE_PORT"
          ? ["المنفذ", "Port", kind === "smb" ? "445" : "22"]
          : (LABELS[key] ?? [key, key, ""]);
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
          {key === "OFFSITE_REMOTE_SSH_KEY" ? (
            <textarea
              id={id}
              dir="ltr"
              rows={3}
              spellCheck={false}
              className="min-h-[4.5rem] w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs"
              disabled={locked || busy !== null}
              placeholder={s.source ? "••••••••" : ph}
              value={value}
              onChange={(e) =>
                setDraft((d) => ({ ...d, [key]: e.target.value }))
              }
            />
          ) : (
            <Input
              id={id}
              dir="ltr"
              type={s.secret ? "password" : "text"}
              autoComplete={s.secret ? "new-password" : "off"}
              disabled={locked || busy !== null}
              placeholder={s.secret && s.source ? "••••••••" : ph}
              value={value}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  [key]: e.target.value,
                  // Another server: its key must be trusted again.
                  ...((key === "OFFSITE_REMOTE_HOST" ||
                    key === "OFFSITE_REMOTE_PORT") &&
                  byKey.get("OFFSITE_REMOTE_HOST_KEY")?.source === "panel"
                    ? { OFFSITE_REMOTE_HOST_KEY: null }
                    : {}),
                }))
              }
            />
          )}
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
      <div className="flex items-center gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Mail className="h-4 w-4" />
          {t("البريد والمفاتيح", "Mail and keys")}
        </h3>
        <DocLink page="deploy-docker" ar={ar} />
      </div>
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
              <div className="mt-4 flex items-center gap-2">
                <h4 className="flex items-center text-xs font-semibold uppercase text-muted-foreground">
                  {t("نسخ احتياطية خارج الخادم", "Off-server backup copies")}
                </h4>
                <DocLink page="backup" ar={ar} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {t(
                  "تُنسخ كل نسخة احتياطية تلقائياً كل ساعة إلى مكان خارج الخادم، فتبقى إذا فُقد الخادم. عند تغيير المكان تُنسخ النسخ كلها إليه من جديد.",
                  "Every backup is copied each hour to a place outside this server, so it survives losing the server. When you change the place, all backups are copied there again.",
                )}
              </p>
              <div className="mt-2 space-y-1">
                <Label htmlFor="integration-OFFSITE_KIND" className="text-xs">
                  {t("المكان", "Destination")}
                </Label>
                <select
                  id="integration-OFFSITE_KIND"
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm sm:w-80"
                  disabled={
                    byKey.get("OFFSITE_KIND")?.source === "env" || busy !== null
                  }
                  value={kind}
                  onChange={(e) => {
                    setHostKey(null);
                    setDraft((d) => ({ ...d, OFFSITE_KIND: e.target.value }));
                  }}
                >
                  {KINDS.map(([k, a, e]) => (
                    <option key={k} value={k}>
                      {t(a, e)}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {kind === "s3"
                  ? t(
                      "AWS أو Backblaze أو Cloudflare R2 أو Wasabi أو MinIO. اترك العنوان فارغاً لـ AWS.",
                      "AWS, Backblaze, Cloudflare R2, Wasabi, MinIO. Leave the endpoint empty for AWS.",
                    )
                  : kind === "sftp"
                    ? t(
                        "أي خادم SSH، بكلمة مرور أو مفتاح SSH. عند أول اختبار يظهر مفتاح الخادم لتثق به، فلا تُرسل النسخ إلى خادم منتحل.",
                        "Any SSH server, with a password or an SSH key. The first test shows the server's key for you to trust, so backups never go to an impostor.",
                      )
                    : kind === "smb"
                      ? t(
                          "مشاركة Windows أو جهاز NAS (Synology وQNAP…). المسار يبدأ باسم المشاركة.",
                          "A Windows share or a NAS (Synology, QNAP…). The path starts with the share name.",
                        )
                      : kind === "webdav"
                        ? t(
                            "Nextcloud أو ownCloud أو أي خادم WebDAV. استخدم كلمة مرور تطبيق إن وُجدت.",
                            "Nextcloud, ownCloud or any WebDAV server. Use an app password where offered.",
                          )
                        : t(
                            "ركّب مشاركة NFS أو قرصاً ثانياً على الخادم مرة واحدة: sudo ./selfhost/scripts/mount-offsite.sh nfs <server>:/export ثم اختبر هنا. يُرفض المجلد إن كان على قرص النسخ نفسه.",
                            "Mount an NFS share or a second disk on the server once: sudo ./selfhost/scripts/mount-offsite.sh nfs <server>:/export, then test here. A folder on the backups' own disk is refused.",
                          )}
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {[...FIELDS[kind], "OFFSITE_KEEP_DAYS"].map(field)}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {t(
                  "عند تحديد عدد الأيام تُحذف من هناك كل ساعة النسخ الأقدم منه. تبقى دائماً أحدث 3 نسخ، ولا يُحذف شيء إن توقفت النسخ الجديدة عن الوصول.",
                  "With a number of days set, copies older than that are deleted there every hour. The newest 3 always stay, and nothing is deleted while new copies stop arriving.",
                )}
              </p>
              {kind === "sftp" &&
                byKey.get("OFFSITE_REMOTE_HOST_KEY")?.value &&
                !hostKey && (
                  <p
                    className="mt-2 break-all text-xs text-muted-foreground"
                    dir="ltr"
                  >
                    {t("مفتاح الخادم الموثوق: ", "Trusted server key: ")}
                    {byKey.get("OFFSITE_REMOTE_HOST_KEY")!.value!.split(" ")[1]}
                  </p>
                )}
              {hostKey && (
                <div className="mt-3 rounded-md border p-3 text-sm">
                  <p className="font-medium">
                    {t("مفتاح الخادم", "The server's key")}
                  </p>
                  <p className="mt-1 break-all font-mono text-xs" dir="ltr">
                    {hostKey.type} {hostKey.fingerprint}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    className="mt-2"
                    variant={hostKey.changed ? "destructive" : "default"}
                    disabled={busy !== null}
                    onClick={() => void trustKey()}
                  >
                    {t("ثق بهذا المفتاح", "Trust this key")}
                  </Button>
                </div>
              )}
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
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!smtpOn || changed || busy !== null}
              title={t(
                "يرسل إليك الآن بريد «إصدار جديد متاح» لأحدث إصدار، بما تغيّر فيه.",
                "Sends you the new-release e-mail of the latest release now, with what changed.",
              )}
              onClick={() => void testRelease()}
            >
              <Send className="me-1 h-4 w-4" />
              {busy === "release"
                ? t("جارٍ الإرسال…", "Sending…")
                : t("جرّب بريد الإصدار الجديد", "Test the new-release e-mail")}
            </Button>
            {backupsHere && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!offsiteSet || changed || busy !== null}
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
                disabled={!offsiteSet || changed || busy !== null}
                onClick={() => void copyNow()}
              >
                {t("انسخ الآن", "Copy now")}
              </Button>
            )}
          </div>
          {backupsHere && (
            <BackupEncryption
              ar={ar}
              state={states.find((s) => s.key === "BACKUP_PUBLIC_KEY")}
              call={call}
              reload={load}
            />
          )}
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
