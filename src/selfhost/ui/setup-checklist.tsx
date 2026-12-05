import { CircleCheck, Circle, ListChecks } from "lucide-react";

/**
 * "Still to set up": the steps a new installation usually wants, from the status report
 * (server: setup-todo.ts). Hidden once every step is done.
 */
export type SetupStep = {
  key: "mail" | "address" | "offsite" | "encryption" | "updates";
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
