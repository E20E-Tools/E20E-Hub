import { CircleCheck, Circle, ListChecks } from "lucide-react";

/**
 * "Still to set up": the steps a new installation usually wants, from the status report
 * (server: setup-todo.ts). Hidden once every step is done.
 */
export type SetupStep = {
  key:
    | "mail"
    | "address"
    | "offsite"
    | "encryption"
    | "updates"
    | "k8sBackups"
    | "k8sOffsite"
    | "k8sEncryption"
    | "k8sUpdates";
  done: boolean;
};

type Text = { title: [string, string]; how: [string, string]; href?: string };

const STEPS: Record<SetupStep["key"], Text> = {
  mail: {
    title: ["البريد الإلكتروني", "E-mail"],
    how: [
      "لاستعادة كلمات المرور وتنبيهات النسخ الاحتياطي: أدخل خادم SMTP أدناه في «البريد والمفاتيح» ثم «أرسل رسالة تجريبية».",
      "For password resets and backup alerts: enter an SMTP server below under Mail and keys, then Send a test e-mail.",
    ],
    href: "#integration-SMTP_HOST",
  },
  address: {
    title: ["عنوان الموقع", "Site address"],
    how: [
      "الموقع يعمل على اسم مؤقت (sslip.io). وجّه نطاقك إلى هذا الخادم ثم اكتبه في «عنوان الموقع» أعلاه: تصدر شهادة HTTPS تلقائياً.",
      "The site runs on a temporary name (sslip.io). Point your domain at this server, then enter it under Site address above: the HTTPS certificate follows by itself.",
    ],
    href: "#selfhost-status-title",
  },
  offsite: {
    title: ["نسخ احتياطية خارج الخادم", "Off-server backup copies"],
    how: [
      "النسخ على هذا الخادم تضيع معه. اختر وجهة في «نسخ احتياطية خارج الخادم» أدناه (S3 أو SFTP أو SMB أو WebDAV أو قرص آخر) ثم «اختبر».",
      "Backups on this server are lost with it. Choose a destination under Off-server backup copies below (S3, SFTP, SMB, WebDAV or another disk), then Test.",
    ],
    href: "#integration-OFFSITE_KIND",
  },
  encryption: {
    title: ["تشفير النسخ الاحتياطية", "Encrypted backups"],
    how: [
      "على الخادم: docker compose run --rm --no-deps migrate node selfhost/scripts/backup-crypt.mjs keygen، ثم BACKUP_PUBLIC_KEY في .env وأضف encrypt إلى COMPOSE_PROFILES (التفاصيل في docs/en/backup.md).",
      "On the server: docker compose run --rm --no-deps migrate node selfhost/scripts/backup-crypt.mjs keygen, then BACKUP_PUBLIC_KEY in .env and encrypt in COMPOSE_PROFILES (see docs/en/backup.md).",
    ],
  },
  updates: {
    title: ["التحديث من اللوحة", "Updates from this panel"],
    how: [
      "ليظهر زر «حدّث الآن» مع كل إصدار جديد، شغّل على الخادم مرة واحدة: cd /opt/ea-hub && sudo ./update.sh --panel on",
      "To get an Update now button with each new release, run once on the server: cd /opt/ea-hub && sudo ./update.sh --panel on",
    ],
  },
  // Kubernetes and OpenShift: Helm values (helm upgrade … --reset-then-reuse-values --set …).
  k8sBackups: {
    title: ["النسخ الاحتياطي اليومي", "Daily backups"],
    how: [
      "النسخ الاحتياطي متوقف في Helm. شغّله: helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version <installed version> -n ea-hub --reset-then-reuse-values --set backup.enabled=true",
      "Backups are off in Helm. Turn them on: helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version <installed version> -n ea-hub --reset-then-reuse-values --set backup.enabled=true",
    ],
  },
  k8sOffsite: {
    title: ["نسخ احتياطية خارج المجموعة", "Backup copies off the cluster"],
    how: [
      "النسخ على وحدة تخزين المجموعة تضيع معها. فعّل backup.offsite في Helm (rclone إلى S3 أو Azure Blob أو غيرهما): backup.offsite.enabled=true مع backup.offsite.path وبيانات الوصول (التفاصيل في docs/en/deploy-kubernetes.md#backup).",
      "Backups on the cluster's volume are lost with it. Turn on backup.offsite in Helm (rclone to S3, Azure Blob and others): backup.offsite.enabled=true with backup.offsite.path and the credentials (see docs/en/deploy-kubernetes.md#backup).",
    ],
  },
  k8sEncryption: {
    title: ["تشفير النسخ الاحتياطية", "Encrypted backups"],
    how: [
      "أنشئ زوج المفاتيح مرة واحدة: docker run --rm ghcr.io/e20e-tools/ea-hub-selfhost node selfhost/scripts/backup-crypt.mjs keygen، واحفظ المفتاح الخاص خارج المجموعة، ثم --set backup.encryption.publicKey=<المفتاح العام>.",
      "Make the key pair once: docker run --rm ghcr.io/e20e-tools/ea-hub-selfhost node selfhost/scripts/backup-crypt.mjs keygen, keep the private key off the cluster, then --set backup.encryption.publicKey=<public key>.",
    ],
  },
  k8sUpdates: {
    title: ["التحديث من اللوحة", "Updates from this panel"],
    how: [
      "ليظهر زر «حدّث الآن» مع كل إصدار جديد: helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version <installed version> -n ea-hub --reset-then-reuse-values --set selfUpdate.enabled=true",
      "To get an Update now button with each new release: helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version <installed version> -n ea-hub --reset-then-reuse-values --set selfUpdate.enabled=true",
    ],
  },
};

export function SetupChecklist({
  steps,
  ar,
}: {
  steps: SetupStep[] | undefined;
  ar: boolean;
}) {
  if (!steps?.length || steps.every((s) => s.done)) return null;
  const t = (p: [string, string]) => (ar ? p[0] : p[1]);
  const left = steps.filter((s) => !s.done).length;
  return (
    <div
      className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/40"
      aria-labelledby="selfhost-setup-title"
    >
      <h3
        id="selfhost-setup-title"
        className="flex items-center gap-2 font-medium"
      >
        <ListChecks className="size-4" aria-hidden="true" />
        {ar
          ? `ما بقي لإعداده (${left} من ${steps.length})`
          : `Still to set up (${left} of ${steps.length})`}
      </h3>
      <ul className="mt-2 space-y-2">
        {steps.map((s) => {
          const text = STEPS[s.key];
          const Icon = s.done ? CircleCheck : Circle;
          return (
            <li key={s.key} className="flex items-start gap-2">
              <Icon
                className={`mt-0.5 size-4 shrink-0 ${s.done ? "text-emerald-600" : "text-amber-600"}`}
                aria-hidden="true"
              />
              <span>
                <span
                  className={
                    s.done
                      ? "text-muted-foreground line-through"
                      : "font-medium"
                  }
                >
                  {t(text.title)}
                </span>
                <span className="sr-only">
                  {s.done
                    ? ar
                      ? " (تم)"
                      : " (done)"
                    : ar
                      ? " (لم يتم)"
                      : " (to do)"}
                </span>
                {!s.done && (
                  <span className="block text-muted-foreground">
                    {t(text.how)}{" "}
                    {text.href && (
                      <a className="underline" href={text.href}>
                        {ar ? "اذهب إليه" : "Go there"}
                      </a>
                    )}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
