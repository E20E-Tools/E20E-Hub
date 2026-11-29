/**
 * E-mail alerts to the administrators, once mail is set (admin panel → Mail and keys, or .env):
 *   backups  no finished backup in the last 26 hours        (again every day while it lasts)
 *   disk     less than 10% free on the uploads or backups volume   (again every day)
 *   version  a newer EA-Hub release is published             (once per version)
 * Checked one minute after start and then every hour. With several replicas only one sends:
 * selfhost.alerts records each alert, and the row is claimed in one atomic statement.
 * ALERTS=false turns them off.
 */
import { db } from "./db";
import { sendMail, SMTP_PLACEHOLDER, smtpConfigured } from "./mail";
import {
  BACKUP_MAX_AGE_HOURS,
  diskSpace,
  isNewer,
  latestRelease,
  latestRestoreTest,
  listBackups,
  LOW_DISK,
} from "./ops";
import { selfhostConfig } from "./config";
import { offsiteSettings } from "./offsite";

export type Alert = {
  kind:
    | "backups"
    | "restore"
    | "offsite"
    | "disk:storage"
    | "disk:backups"
    | "version";
  /** What it is about; a new detail always sends, the same one repeats after `repeatHours`. */
  detail: string;
  repeatHours: number | null;
  subject: string;
  text: string;
};

function mailOn(): boolean {
  const resend = process.env["RESEND_API_KEY"]?.trim();
  return smtpConfigured() || Boolean(resend && resend !== SMTP_PLACEHOLDER);
}

const started = Date.now();

/** The alerts that apply right now (no side effects). */
export async function currentAlerts(now = Date.now()): Promise<Alert[]> {
  const alerts: Alert[] = [];
  const link = `${selfhostConfig().appUrl}/admin?section=settings&tab=health`;

  const backups = await listBackups();
  if (backups) {
    const last = backups[0];
    const age = last ? (now - Date.parse(last.takenAt)) / 3600_000 : Infinity;
    // A new installation makes its first backup within a day: do not alert before that.
    const upHours = (now - started) / 3600_000;
    if (age > BACKUP_MAX_AGE_HOURS && (last || upHours > BACKUP_MAX_AGE_HOURS))
      alerts.push({
        kind: "backups",
        detail: last ? `last ${last.name}` : "none",
        repeatHours: 24,
        subject: "EA-Hub: no recent backup / لا توجد نسخة احتياطية حديثة",
        text:
          (last
            ? `The latest backup is from ${last.name.replace("_", " ")} UTC, more than ${BACKUP_MAX_AGE_HOURS} hours ago.`
            : "No backup has been made yet.") +
          `\nCheck the backup service: docker compose logs backup\n${link}\n\n` +
          (last
            ? `آخر نسخة احتياطية بتاريخ ${last.name.replace("_", " ")} UTC، أي قبل أكثر من ${BACKUP_MAX_AGE_HOURS} ساعة.`
            : "لم تُؤخذ أي نسخة احتياطية بعد.") +
          "\nتحقّق من خدمة النسخ الاحتياطي: docker compose logs backup",
      });
  }

  const test = latestRestoreTest(backups);
  if (test?.verifyOk === false)
    alerts.push({
      kind: "restore",
      detail: test.name,
      repeatHours: 24,
      subject:
        "EA-Hub: a backup could not be restored / تعذّرت استعادة نسخة احتياطية",
      text:
        `The weekly restore test of backup ${test.name} failed: ${test.verifyDetail ?? ""}
` +
        `Check it now: docker compose exec backup sh /backup/backup.sh verify ${test.name}
${link}

` +
        `فشل الاختبار الأسبوعي لاستعادة النسخة ${test.name}. افحصها بالأمر أعلاه.`,
    });
  // Only while copies are set: clearing the settings after a failure ends the alerts.
  const failedCopy = offsiteSettings()
    ? backups?.find((b) => !b.offsiteAt && b.offsiteDetail)
    : undefined;
  if (failedCopy)
    alerts.push({
      kind: "offsite",
      // The backup, not the error text: changing errors must not re-send every hour.
      detail: failedCopy.name,
      repeatHours: 24,
      subject:
        "EA-Hub: off-server backup copy failed / فشل نسخ الاحتياطي خارج الخادم",
      text:
        `Copying backup ${failedCopy.name} off the server failed: ${failedCopy.offsiteDetail}
` +
        `Check Settings → Application health → Mail and keys (off-server copies).
${link}

` +
        "فشل نسخ النسخ الاحتياطية خارج الخادم. راجع الإعدادات ← صحة التطبيق.",
    });

  for (const d of await diskSpace()) {
    const share = d.total ? d.free / d.total : 1;
    if (share < LOW_DISK) {
      const pct = Math.round(share * 100);
      alerts.push({
        // One row per volume: on a single-disk server both warn, each once a day.
        kind: d.label === "storage" ? "disk:storage" : "disk:backups",
        detail: "low",
        repeatHours: 24,
        subject: "EA-Hub: disk almost full / المساحة على وشك النفاد",
        text:
          `Only ${pct}% is free on the ${d.label === "storage" ? "uploaded files" : "backups"} volume ` +
          `(${(d.free / 1e9).toFixed(1)} GB of ${(d.total / 1e9).toFixed(1)} GB).\n${link}\n\n` +
          `المساحة الحرة ${pct}% فقط على قرص ${d.label === "storage" ? "الملفات المرفوعة" : "النسخ الاحتياطية"}.`,
      });
    }
  }

  const version = process.env["EA_HUB_VERSION"] ?? "dev";
  const latest = await latestRelease(now);
  if (latest && isNewer(latest.version, version))
    alerts.push({
      kind: "version",
      detail: latest.version,
      repeatHours: null,
      subject: `EA-Hub ${latest.version} is available / إصدار جديد متاح`,
      text:
        `EA-Hub ${latest.version} is published (this server runs ${version}).\n` +
        `Update on the server: cd /opt/ea-hub && sudo ./update.sh\n${latest.url}\n\n` +
        `صدر EA-Hub ${latest.version} (هذا الخادم يعمل بالإصدار ${version}).\n` +
        "للتحديث على الخادم: cd /opt/ea-hub && sudo ./update.sh",
    });
  return alerts;
}

/** Claims the alert for this process; false when another replica sent it recently. */
export async function claim(alert: Alert): Promise<boolean> {
  const rows = await db().unsafe(
    `insert into selfhost.alerts as a (kind, detail, sent_at) values ($1, $2, now())
     on conflict (kind) do update set detail = excluded.detail, sent_at = now()
     where a.detail is distinct from excluded.detail
        or ($3::int is not null and a.sent_at < now() - make_interval(hours => $3::int))
     returning kind`,
    [alert.kind, alert.detail, alert.repeatHours],
  );
  return rows.length > 0;
}

async function adminEmails(): Promise<string[]> {
  const rows = await db().unsafe<{ email: string }[]>(
    `select distinct u.email from auth.users u
       join public.user_roles r on r.user_id = u.id and r.role = 'admin'
      where u.email is not null and u.email <> ''`,
  );
  return rows.map((r) => r.email);
}

/** One round: sends each alert that applies and was not sent recently. Returns their kinds. */
export async function runAlerts(now = Date.now()): Promise<string[]> {
  if ((process.env["ALERTS"] ?? "").trim().toLowerCase() === "false") return [];
  if (!mailOn()) return [];
  const due = await currentAlerts(now);
  if (!due.length) return [];
  const to = await adminEmails();
  if (!to.length) return [];
  const sent: string[] = [];
  for (const alert of due) {
    if (!(await claim(alert))) continue;
    if (await sendMail({ to, subject: alert.subject, text: alert.text }))
      sent.push(alert.kind);
    // Not delivered: let the next round try again.
    else
      await db().unsafe("delete from selfhost.alerts where kind = $1", [
        alert.kind,
      ]);
  }
  return sent;
}

let timer: ReturnType<typeof setInterval> | undefined;
export function startAlerts(): void {
  if (timer) return;
  const round = () =>
    void runAlerts().catch((e) => {
      // 42P01: the table is not there yet (before the first migrate). Anything else is logged.
      if ((e as { code?: string })?.code !== "42P01")
        console.error(`[selfhost] alerts: ${(e as Error)?.message ?? e}`);
    });
  setTimeout(round, 60_000).unref?.();
  timer = setInterval(round, 3600_000);
  timer.unref?.();
}
