import { useEffect, useState } from "react";
import {
  CircleCheck,
  CircleMinus,
  CircleX,
  Download,
  Server,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ContentTransfer } from "./content-transfer";
import { DbPassword } from "./db-password";
import { HelpLinks } from "./docs-help";
import { Integrations } from "./integrations";
import { SetupChecklist, type SetupStep } from "./setup-checklist";
import { SiteAddress } from "./site-address";
import {
  AddressCheck,
  Backups,
  PlatformNote,
  type Capabilities,
  VersionNotice,
  type Backup,
  type Release,
} from "./operations";

/**
 * Self-hosted server status for administrators (version, database, migrations, storage,
 * mail, single sign-on, jobs, metrics, search). Shown under Settings → Application health.
 */
type Check = { ok: boolean | null; detail: string };
type Report = {
  version: string;
  node: string;
  uptimeSeconds: number;
  appUrl: string;
  latest?: Release | null;
  backups?: Backup[] | null;
  backupsHere?: boolean;
  platform?: string;
  capabilities?: Capabilities;
  setup?: SetupStep[];
  checks: Record<string, Check>;
};

const LABELS: Record<string, { en: string; ar: string }> = {
  database: { en: "Database", ar: "قاعدة البيانات" },
  migrations: { en: "Database updates", ar: "تحديثات القاعدة" },
  storage: { en: "Uploaded files", ar: "الملفات المرفوعة" },
  mail: { en: "E-mail", ar: "البريد" },
  sso: { en: "Single sign-on", ar: "الدخول الموحد" },
  scheduledJobs: { en: "Scheduled jobs", ar: "المهام المجدولة" },
  metrics: { en: "Prometheus metrics", ar: "مقاييس Prometheus" },
  semanticSearch: { en: "Search by meaning", ar: "البحث بالمعنى" },
  backups: { en: "Backups", ar: "النسخ الاحتياطية" },
  restoreTest: { en: "Restore test", ar: "اختبار الاستعادة" },
  diskStorage: { en: "Disk (uploads)", ar: "القرص (الملفات)" },
  diskBackups: { en: "Disk (backups)", ar: "القرص (النسخ)" },
};

function duration(s: number): string {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

/** Downloads the diagnostics file (server: status.ts), with the admin's session. */
async function downloadDiagnostics(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return false;
  const res = await fetch("/api/selfhost/diagnostics", {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) return false;
  const name =
    /filename="([^"]+)"/.exec(
      res.headers.get("content-disposition") ?? "",
    )?.[1] ?? "ea-hub-diagnostics.json";
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

export function SelfhostStatus() {
  const [report, setReport] = useState<Report | null>(null);
  const [failed, setFailed] = useState(false);
  const [diag, setDiag] = useState<"idle" | "busy" | "failed">("idle");
  const ar =
    typeof document !== "undefined" && document.documentElement.dir === "rtl";

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) return;
        const res = await fetch("/api/selfhost/status", {
          headers: { authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as Report;
        if (alive) setReport(body);
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (failed || !report) return null;
  return (
    <section
      className="mt-6 rounded-lg border bg-card p-4"
      aria-labelledby="selfhost-status-title"
    >
      <h2
        id="selfhost-status-title"
        className="flex items-center gap-2 text-base font-semibold"
      >
        <Server className="size-4" aria-hidden="true" />
        {ar ? "حالة الخادم (استضافة ذاتية)" : "Server status (self-hosted)"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground" dir="ltr">
        E20E-Hub {report.version} · Node {report.node} · {ar ? "يعمل منذ" : "up"}{" "}
        {duration(report.uptimeSeconds)}
      </p>
      <p className="mt-1 text-sm">
        <button
          type="button"
          className="inline-flex items-center gap-1 underline disabled:opacity-50"
          disabled={diag === "busy"}
          onClick={() => {
            setDiag("busy");
            void downloadDiagnostics()
              .then((ok) => setDiag(ok ? "idle" : "failed"))
              .catch(() => setDiag("failed"));
          }}
        >
          <Download className="size-4" aria-hidden="true" />
          {ar
            ? "نزّل ملف التشخيص (للدعم الفني)"
            : "Download diagnostics (for support)"}
        </button>
        <span className="ms-2 text-muted-foreground">
          {diag === "failed"
            ? ar
              ? "تعذّر التنزيل."
              : "The download failed."
            : ar
              ? "بلا كلمات مرور أو مفاتيح؛ فيه عنوان الموقع وبريد المسؤولين."
              : "No passwords or keys; it holds the site address and admins' e-mail."}
        </span>
      </p>
      <HelpLinks ar={ar} platform={report.platform} />
      <SetupChecklist steps={report.setup} ar={ar} />
      <AddressCheck appUrl={report.appUrl} ar={ar} />
      <PlatformNote platform={report.platform} ar={ar} />
      <SiteAddress ar={ar} />
      <VersionNotice latest={report.latest} current={report.version} ar={ar} />
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {Object.entries(report.checks).map(([key, check]) => {
          const Icon =
            check.ok === true
              ? CircleCheck
              : check.ok === false
                ? CircleX
                : CircleMinus;
          const color =
            check.ok === true
              ? "text-emerald-600"
              : check.ok === false
                ? "text-destructive"
                : "text-muted-foreground";
          const label = LABELS[key] ?? { en: key, ar: key };
          return (
            <li key={key} className="flex items-start gap-2 text-sm">
              <Icon
                className={`mt-0.5 size-4 shrink-0 ${color}`}
                aria-hidden="true"
              />
              <span>
                <span className="font-medium">{ar ? label.ar : label.en}</span>
                <span className="block text-muted-foreground" dir="ltr">
                  {check.detail}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <Backups
        backups={report.backups}
        here={report.backupsHere ?? true}
        tasks={report.capabilities?.backupTasks ?? false}
        ar={ar}
      />
      <Integrations ar={ar} backupsHere={report.backupsHere ?? true} />
      <ContentTransfer ar={ar} />
      <DbPassword ar={ar} />
    </section>
  );
}
