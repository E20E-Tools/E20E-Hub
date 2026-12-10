/**
 * E-mail alerts to the administrators, once mail is set (admin panel → Mail and keys, or .env):
 *   backups  no finished backup in the last 26 hours        (again every day while it lasts)
 *   disk     less than 10% free on the uploads or backups volume   (again every day)
 *   version  a newer E20E-Hub release is published             (once per version)
 *   update   an update started with "Update now" finished or failed   (once per update)
 *   certificate  the site's HTTPS certificate ends within 14 days, not renewed (every day)
 * Checked one minute after start and then every hour. With several replicas only one sends:
 * selfhost.alerts records each alert, and the row is claimed in one atomic statement.
 * ALERTS=false turns them off.
 */
import { db } from "./db";
import { mailConfigured, sendMail } from "./mail";
import {
  BACKUP_MAX_AGE_HOURS,
  diskSpace,
  isNewer,
  latestRelease,
  latestRestoreTest,
  listBackups,
  LOW_DISK,
  type Release,
} from "./ops";
import { selfhostConfig } from "./config";
import { helmUpdater, updateHint } from "./platform";
import { offsiteTarget } from "./offsite";
import { siteCertificate } from "./site";

export type Alert = {
  kind:
    | "backups"
    | "restore"
    | "offsite"
    | "disk:storage"
    | "disk:backups"
    | "version"
    | "update"
    | "certificate";
  /** What it is about; a new detail always sends, the same one repeats after `repeatHours`. */
  detail: string;
  repeatHours: number | null;
  subject: string;
  text: string;
};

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
        subject: "E20E-Hub: no recent backup / لا توجد نسخة احتياطية حديثة",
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
        "E20E-Hub: a backup could not be restored / تعذّرت استعادة نسخة احتياطية",
      text:
        `The weekly restore test of backup ${test.name} failed: ${test.verifyDetail ?? ""}
` +
        `Check it now: docker compose exec backup sh /backup/backup.sh verify ${test.name}
${link}

` +
        `فشل الاختبار الأسبوعي لاستعادة النسخة ${test.name}. افحصها بالأمر أعلاه.`,
    });
  // Only while copies are set: clearing the settings after a failure ends the alerts.
  const failedCopy = offsiteTarget()
    ? backups?.find((b) => !b.offsiteAt && b.offsiteDetail)
    : undefined;
  if (failedCopy)
    alerts.push({
      kind: "offsite",
      // The backup, not the error text: changing errors must not re-send every hour.
      detail: failedCopy.name,
      repeatHours: 24,
      subject:
        "E20E-Hub: off-server backup copy failed / فشل نسخ الاحتياطي خارج الخادم",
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
        subject: "E20E-Hub: disk almost full / المساحة على وشك النفاد",
        text:
          `Only ${pct}% is free on the ${d.label === "storage" ? "uploaded files" : "backups"} volume ` +
          `(${(d.free / 1e9).toFixed(1)} GB of ${(d.total / 1e9).toFixed(1)} GB).\n${link}\n\n` +
          `المساحة الحرة ${pct}% فقط على قرص ${d.label === "storage" ? "الملفات المرفوعة" : "النسخ الاحتياطية"}.`,
      });
    }
  }

  const cert = await certificateAlert(now, link);
  if (cert) alerts.push(cert);

  const version = process.env["EA_HUB_VERSION"] ?? "dev";
  const latest = await latestRelease(now);
  if (latest && isNewer(latest.version, version))
    alerts.push({
      kind: "version",
      detail: latest.version,
      repeatHours: null,
      ...releaseMail(latest, version),
    });
  const update = await finishedUpdate();
  if (update) {
    const ok = update.status === "done";
    alerts.push({
      kind: "update",
      detail: `task ${update.id}`,
      repeatHours: null,
      subject: ok
        ? `E20E-Hub updated to ${version} / تم التحديث`
        : "E20E-Hub: the update failed / فشل التحديث",
      text: ok
        ? `The update started in the admin panel by ${update.requestedBy ?? "an admin"} is done: this server runs ${version}.
` +
          `${update.detail ?? ""}
${link}

` +
          `اكتمل التحديث الذي بدأه ${update.requestedBy ?? "أحد المسؤولين"} من لوحة الإدارة، والخادم يعمل الآن بالإصدار ${version}.`
        : `The update started in the admin panel by ${update.requestedBy ?? "an admin"} failed; the previous version runs again ` +
          `(the backup taken before it is kept).
${update.detail ?? ""}
` +
          (helmUpdater()
            ? "Log: kubectl logs of the newest <release>-updater job, and helm history <release>"
            : "Log on the server: /var/log/ea-hub-update.log (a site of several: ea-hub-update-<name>.log)") +
          `
${link}

` +
          `فشل التحديث الذي بدأه ${update.requestedBy ?? "أحد المسؤولين"} من لوحة الإدارة، وعاد الخادم إلى الإصدار السابق ` +
          "(النسخة الاحتياطية المأخوذة قبله محفوظة). " +
          (helmUpdater()
            ? "السجل: kubectl logs لأحدث job باسم <release>-updater، و helm history <release>"
            : "السجل على الخادم: /var/log/ea-hub-update.log"),
    });
  }
  return alerts;
}

/** At most this many days before the end of the HTTPS certificate, the expiry alert is sent. */
export const CERT_WARN_DAYS = 14;

/**
 * The site's HTTPS certificate ends soon: Caddy renews it by itself when a third of its life is
 * left, so this means renewal has been failing (DNS, closed port 80/443, rate limits). Warned at
 * 14 days, or at a quarter of the life of short-lived certificates (6 days: 1.5 days), then daily.
 */
async function certificateAlert(
  now: number,
  link: string,
): Promise<Alert | null> {
  const site = await siteCertificate();
  if (!site) return null;
  const { host, certificate } = site;
  const end = Date.parse(certificate.validTo);
  const life = end - Date.parse(certificate.validFrom);
  if (!Number.isFinite(end) || !Number.isFinite(life)) return null;
  const warnMs = Math.min(CERT_WARN_DAYS * 86_400_000, life / 4);
  const left = end - now;
  if (left > warnMs) return null;
  const days = Math.max(0, Math.floor(left / 86_400_000));
  const date = certificate.validTo.slice(0, 10);
  const expired = left <= 0;
  return {
    kind: "certificate",
    // The certificate's end: a renewed one (another end date) that is again near its end warns anew.
    detail: `${host} ${certificate.validTo}`,
    repeatHours: 24,
    subject: expired
      ? "E20E-Hub: the HTTPS certificate has expired / انتهت شهادة HTTPS"
      : "E20E-Hub: the HTTPS certificate expires soon / شهادة HTTPS على وشك الانتهاء",
    text:
      (expired
        ? `The HTTPS certificate of ${host} expired on ${date} UTC: browsers now warn visitors.`
        : `The HTTPS certificate of ${host} ends on ${date} UTC (in ${days} day${days === 1 ? "" : "s"}), and it was not renewed automatically.`) +
      `\nCheck that ${host} still points to this server (DNS record A/AAAA) and that ports 80 and 443 are open,` +
      `\nthen Settings → Site address → "New SSL certificate". Log: docker compose logs caddy\n${link}\n\n` +
      (expired
        ? `انتهت شهادة HTTPS للموقع ${host} بتاريخ ${date} UTC، والمتصفحات تحذّر الزوار الآن.`
        : `تنتهي شهادة HTTPS للموقع ${host} بتاريخ ${date} UTC (بعد ${days} يوم)، ولم تتجدّد تلقائياً.`) +
      `\nتأكّد أن ${host} ما زال يشير إلى هذا الخادم (سجل DNS من نوع A)، وأن المنفذين 80 و443 مفتوحان،` +
      "\nثم: الإعدادات ← عنوان الموقع ← «شهادة SSL جديدة». السجل: docker compose logs caddy",
  };
}

/** The new-release e-mail: what changed and how to update on this platform. */
export function releaseMail(
  latest: Release,
  version: string,
): { subject: string; text: string } {
  return {
    subject: `E20E-Hub ${latest.version} is available / إصدار جديد متاح`,
    text:
      `E20E-Hub ${latest.version} is published (this server runs ${version}).\n` +
      (latest.changes?.length
        ? `What changed / ما الجديد:\n${latest.changes.map((c) => `- ${c}`).join("\n")}\n`
        : "") +
      // The command for this platform (Compose, Helm, OpenShift, cloud), as in the panel.
      `To update: ${updateHint(latest.version)}\n${latest.url}\n\n` +
      `صدر E20E-Hub ${latest.version} (هذا الخادم يعمل بالإصدار ${version}).\n` +
      `للتحديث: ${updateHint(latest.version)}`,
  };
}

/**
 * Sends the new-release e-mail of the latest published release to one admin now, marked as a
 * test, so it can be checked without waiting for the next release. Returns that version.
 */
export async function sendTestReleaseMail(to: string): Promise<string> {
  const latest = await latestRelease();
  if (!latest)
    throw new Error(
      "the latest release could not be read (no internet, or UPDATE_CHECK=false)",
    );
  const mail = releaseMail(latest, process.env["EA_HUB_VERSION"] ?? "dev");
  const sent = await sendMail({
    to: [to],
    subject: `[Test / تجربة] ${mail.subject}`,
    text:
      "A test of the e-mail sent when a new release is published.\n" +
      "تجربة للبريد الذي يصل عند صدور إصدار جديد.\n\n" +
      mail.text,
  });
  if (!sent)
    throw new Error("the e-mail could not be sent: check the mail settings");
  return latest.version;
}

/** The newest "Update now" task, when it finished in the last 24 hours (Docker Compose). */
async function finishedUpdate(): Promise<{
  id: string;
  status: string;
  detail: string | null;
  requestedBy: string | null;
} | null> {
  // The panel's tasks run on Docker Compose, and "Update now" with the Helm chart's updater.
  if (!process.env["BACKUP_DIR"] && !helmUpdater()) return null;
  const rows = await db().unsafe<
    {
      id: string;
      status: string;
      detail: string | null;
      requested_by: string | null;
    }[]
  >(
    `select id::text, status, detail, requested_by from selfhost_ops.jobs
      where kind = 'update' and status in ('done', 'failed')
        and finished_at > now() - interval '24 hours'
      order by id desc limit 1`,
  );
  const r = rows[0];
  return r
    ? {
        id: r.id,
        status: r.status,
        detail: r.detail,
        requestedBy: r.requested_by,
      }
    : null;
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
  if (!mailConfigured()) return [];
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
  // After "Update now" the app restarts before the server records the result: look again soon.
  setTimeout(round, 5 * 60_000).unref?.();
  timer = setInterval(round, 3600_000);
  timer.unref?.();
}
