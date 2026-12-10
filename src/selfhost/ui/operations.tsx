import { useState } from "react";
import { ArchiveRestore, Download, TriangleAlert, Rocket } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BackupTasks } from "./backup-tasks";
import { UpdateNow } from "./update-now";
import { Button } from "@/components/ui/button";

/**
 * Operations notes for administrators (self-hosted), above the status list:
 * a wrong site address or no HTTPS, a newer release, and the backups with download links.
 * Data comes from GET /api/selfhost/status (server: status.ts, ops.ts).
 */
export type Release = {
  version: string;
  url: string;
  publishedAt: string;
  /** What changed (plain-text titles from the release notes). */
  changes?: string[];
  /** The update command for this platform (server: platform.ts). */
  update?: string;
  /** "Update now" works here (Docker Compose with ./update.sh --panel on). */
  selfUpdate?: boolean;
};
export type Backup = {
  name: string;
  takenAt: string;
  size: number;
  files: { name: string; size: number }[];
  verifyOk?: boolean | null;
  verifiedAt?: string | null;
  verifyDetail?: string | null;
  offsiteAt?: string | null;
  offsiteDetail?: string | null;
};

const isLocal = (host: string) =>
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) ||
  host.endsWith(".local");

function Note({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: "warn" | "info";
  icon: typeof TriangleAlert;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role={tone === "warn" ? "alert" : "status"}
      className={`mt-3 rounded-md border p-3 text-sm ${
        tone === "warn"
          ? "border-amber-500/50 bg-amber-500/10"
          : "border-sky-500/40 bg-sky-500/10"
      }`}
    >
      <p className="flex items-center gap-2 font-medium">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {title}
      </p>
      <div className="mt-1 text-muted-foreground">{children}</div>
    </div>
  );
}

const Cmd = ({ children }: { children: string }) => (
  <code
    dir="ltr"
    className="mt-1 block overflow-x-auto rounded bg-muted px-2 py-1 font-mono text-xs text-foreground"
  >
    {children}
  </code>
);

/** The address the site was set up with versus the one in the browser, and HTTPS. */
export function AddressCheck({ appUrl, ar }: { appUrl: string; ar: boolean }) {
  if (typeof window === "undefined" || !appUrl) return null;
  const t = (a: string, e: string) => (ar ? a : e);
  let configured: URL;
  try {
    configured = new URL(appUrl);
  } catch {
    return null;
  }
  const here = window.location;
  const notes: React.ReactNode[] = [];
  if (configured.origin !== here.origin)
    notes.push(
      <Note
        key="address"
        tone="warn"
        icon={TriangleAlert}
        title={t(
          `عنوان الموقع المضبوط هو ${configured.origin} وليس ${here.origin}`,
          `The site is set up as ${configured.origin}, not ${here.origin}`,
        )}
      >
        {t(
          "روابط استعادة كلمة المرور والدخول الموحد والرسائل تستخدم العنوان المضبوط. غيّره أدناه في قسم عنوان الموقع.",
          "Password reset, single sign-on and e-mail links use the configured address. Change it below, under Site address.",
        )}
      </Note>,
    );
  if (configured.protocol === "http:" && !isLocal(configured.hostname))
    notes.push(
      <Note
        key="https"
        tone="warn"
        icon={TriangleAlert}
        title={t("الموقع يعمل دون HTTPS", "The site runs without HTTPS")}
      >
        {t(
          "كلمات المرور تُرسل دون تشفير. فعّل HTTPS أدناه في قسم عنوان الموقع.",
          "Passwords travel unencrypted. Turn on HTTPS below, under Site address.",
        )}
        {t(
          "يُفعَّل HTTPS تلقائياً بشهادة مجانية.",
          "HTTPS turns on by itself with a free certificate.",
        )}
      </Note>,
    );
  return <>{notes}</>;
}

export function VersionNotice({
  latest,
  current,
  ar,
}: {
  latest: Release | null | undefined;
  current: string;
  ar: boolean;
}) {
  if (!latest) return null;
  const t = (a: string, e: string) => (ar ? a : e);
  return (
    <Note
      tone="info"
      icon={Rocket}
      title={t(
        `الإصدار ${latest.version} متاح (هذا الخادم ${current})`,
        `E20E-Hub ${latest.version} is available (this server runs ${current})`,
      )}
    >
      {t(
        "يأخذ التحديث نسخة احتياطية أولاً ويعود تلقائياً إذا فشل:",
        "The update takes a backup first and rolls back by itself if it fails:",
      )}
      {latest.changes && latest.changes.length > 0 && (
        <ul className="mt-1 list-disc ps-5" dir="ltr">
          {latest.changes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      <Cmd>{latest.update ?? "cd /opt/ea-hub && sudo ./update.sh"}</Cmd>
      {latest.selfUpdate && <UpdateNow version={latest.version} ar={ar} />}
      {latest.url && (
        <a
          className="mt-1 inline-block underline"
          href={latest.url}
          target="_blank"
          rel="noreferrer"
        >
          {t("ما الجديد", "What's new")}
        </a>
      )}
    </Note>
  );
}

const size = (n: number) =>
  n >= 1e9
    ? `${(n / 1e9).toFixed(1)} GB`
    : n >= 1e6
      ? `${(n / 1e6).toFixed(1)} MB`
      : `${Math.max(1, Math.round(n / 1e3))} KB`;

export function Backups({
  backups,
  here = true,
  tasks = false,
  ar,
}: {
  backups: Backup[] | null | undefined;
  /** The backups folder is mounted in the app, so files can be downloaded. */
  here?: boolean;
  /** Back up now, restore, upload from the panel (Docker Compose). */
  tasks?: boolean;
  ar: boolean;
}) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  if (backups === undefined) return null;

  async function download(name: string, file: string) {
    setError(null);
    setBusy(`${name}/${file}`);
    try {
      const { data } = await supabase.auth.getSession();
      const bearer = data.session?.access_token;
      if (!bearer) throw new Error("no session");
      const res = await fetch("/api/selfhost/backups/link", {
        method: "POST",
        headers: {
          authorization: `Bearer ${bearer}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ name, file }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        url?: string;
        message?: string;
      };
      if (!res.ok || !body.url)
        throw new Error(body.message ?? String(res.status));
      window.location.assign(body.url);
    } catch (e) {
      setError(
        t("تعذّر التنزيل: ", "Download failed: ") + (e as Error).message,
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-4 border-t pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <ArchiveRestore className="size-4" aria-hidden="true" />
        {t("النسخ الاحتياطية", "Backups")}
      </h3>
      {!here && backups?.length ? (
        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            "في هذا التثبيت (Kubernetes) تُحفظ النسخ في وحدة تخزين خاصة بها: القائمة للمتابعة، والتنزيل والاستعادة بأوامر kubectl في دليل النسخ الاحتياطي.",
            "On this installation (Kubernetes) backups live on their own volume: the list is for monitoring; download and restore with the kubectl commands in the backup guide.",
          )}
        </p>
      ) : null}
      {backups === null ? (
        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            "مجلد النسخ الاحتياطية غير متاح للتطبيق في هذا التثبيت (مثل Kubernetes). راجع دليل النسخ الاحتياطي.",
            "The backups folder is not visible to the app on this installation (Kubernetes, for example). See the backup guide.",
          )}
        </p>
      ) : backups.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            "لا توجد نسخ بعد. تُؤخذ نسخة كل يوم تلقائياً.",
            "No backups yet. One is taken every day automatically.",
          )}
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              "نسخة يومية تلقائية: قاعدة البيانات والملفات المرفوعة. نزّل نسخة واحفظها خارج الخادم.",
              "A daily automatic copy of the database and uploaded files. Download one and keep it off the server.",
            )}
          </p>
          <p className="mt-2 text-sm">
            {t("آخر اختبار استعادة ناجح", "Last successful restore test")}
            {" · "}
            {backups
              .filter((backup) => backup.verifyOk)
              .map((backup) => backup.verifiedAt ?? "")
              .filter(Boolean)
              .sort()
              .at(-1) ??
              t("لا توجد نتيجة ناجحة مسجلة", "No successful result recorded")}
          </p>
          <ul className="mt-2 divide-y rounded-md border text-sm">
            {backups.map((b) => (
              <li
                key={b.name}
                className="flex flex-wrap items-center justify-between gap-2 p-2"
              >
                <span>
                  <span dir="ltr">
                    {b.name.replace("_", " ")} UTC · {size(b.size)}
                  </span>
                  {b.verifiedAt && (
                    <span
                      className={`ms-2 text-xs ${b.verifyOk === false ? "text-destructive" : b.verifyOk ? "text-emerald-600" : "text-muted-foreground"}`}
                      title={b.verifyDetail ?? ""}
                    >
                      {b.verifyOk === false
                        ? t("· فشل اختبار الاستعادة", "· restore test failed")
                        : b.verifyOk
                          ? t(
                              "· اختبار الاستعادة ناجح",
                              "· restore test passed",
                            )
                          : t("· لم يُختبر", "· not tested")}
                    </span>
                  )}
                  {b.offsiteAt ? (
                    <span className="ms-2 text-xs text-emerald-600">
                      {t("· منسوخة خارج الخادم", "· copied off-server")}
                    </span>
                  ) : b.offsiteDetail ? (
                    <span
                      className="ms-2 text-xs text-destructive"
                      title={b.offsiteDetail}
                    >
                      {t("· فشل النسخ خارج الخادم", "· off-server copy failed")}
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-wrap gap-1">
                  {b.files.map((f) => (
                    <Button
                      key={f.name}
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy !== null}
                      onClick={() => void download(b.name, f.name)}
                      aria-label={`${t("تنزيل", "Download")} ${b.name} ${f.name}`}
                    >
                      <Download className="me-1 size-3" aria-hidden="true" />
                      <span dir="ltr">{f.name}</span>
                    </Button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {tasks && (
        <BackupTasks
          ar={ar}
          backups={(backups ?? []).map((b) => b.name)}
          encrypted={(backups ?? [])
            .filter(
              (b) =>
                b.files.some((f) => f.name === "database.dump.enc") &&
                !b.files.some((f) => f.name === "database.dump"),
            )
            .map((b) => b.name)}
        />
      )}
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}

export type Capabilities = {
  siteAddress: boolean;
  backupsList: boolean;
  backupTasks: boolean;
  offsitePanel: boolean;
};

const PLATFORM_NOTES: Record<string, [string, string]> = {
  kubernetes: [
    "يعمل الموقع على Kubernetes (Helm أو Rancher): العنوان وشهادة HTTPS يضبطهما الـ Ingress (مثل cert-manager)، والنسخ الاحتياطي مهمة CronJob. لتغيير العنوان: helm upgrade مع appUrl وingress.host. التفاصيل في دليل Kubernetes.",
    "Running on Kubernetes (Helm or Rancher): the address and HTTPS certificate come from the Ingress (e.g. cert-manager), backups from a CronJob. To change the address: helm upgrade with appUrl and ingress.host. See the Kubernetes guide.",
  ],
  openshift: [
    "يعمل الموقع على OpenShift: العنوان وشهادة HTTPS يضبطهما الـ Route، والنسخ الاحتياطي مهمة CronJob. لتغيير العنوان عدّل appUrl من OperatorHub أو helm upgrade.",
    "Running on OpenShift: the address and HTTPS certificate come from the Route, backups from a CronJob. To change the address, edit appUrl in OperatorHub or with helm upgrade.",
  ],
  cloudrun: [
    "يعمل الموقع على Google Cloud Run: النطاق وشهادته من Cloud Run، والنسخ الاحتياطي لقاعدة البيانات من Cloud SQL (نسخ تلقائية).",
    "Running on Google Cloud Run: the domain and its certificate come from Cloud Run; database backups from Cloud SQL (automatic backups).",
  ],
  ecs: [
    "يعمل الموقع على AWS ECS: النطاق وشهادته من موازن الأحمال وACM، والنسخ الاحتياطي لقاعدة البيانات من RDS (نسخ تلقائية).",
    "Running on AWS ECS: the domain and its certificate come from the load balancer and ACM; database backups from RDS (automatic backups).",
  ],
  aca: [
    "يعمل الموقع على Azure Container Apps: النطاق وشهادته من Container Apps، والنسخ الاحتياطي لقاعدة البيانات من Azure Database for PostgreSQL.",
    "Running on Azure Container Apps: the domain and its certificate come from Container Apps; database backups from Azure Database for PostgreSQL.",
  ],
};

/** What the platform manages itself, where the panel cannot (not on Docker Compose). */
export function PlatformNote({
  platform,
  ar,
}: {
  platform?: string | undefined;
  ar: boolean;
}) {
  const note = platform ? PLATFORM_NOTES[platform] : undefined;
  if (!note) return null;
  return (
    <Note
      tone="info"
      icon={TriangleAlert}
      title={ar ? "إدارة هذه المنصة" : "Managed by this platform"}
    >
      {ar ? note[0] : note[1]}
    </Note>
  );
}
