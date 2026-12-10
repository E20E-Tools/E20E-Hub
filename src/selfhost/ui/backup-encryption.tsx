import { useState } from "react";
import { Copy, Download, KeyRound, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

/**
 * Backup encryption from the admin panel (Docker Compose; server: backup-key.ts).
 * 1. "Turn on" asks the server for a new key pair. The private key is shown here once: the
 *    server never stores it. 2. The admin saves it and pastes it back. 3. The server checks
 *    that it matches and stores only the public key; each finished backup is then encrypted
 *    within a minute, and off-server copies carry only encrypted files.
 */
type KeyState = {
  source: "env" | "panel" | null;
  value: string | null;
};

export function BackupEncryption({
  ar,
  state,
  call,
  reload,
}: {
  ar: boolean;
  state: KeyState | undefined;
  call: (path: string, init?: RequestInit) => Promise<Record<string, unknown>>;
  reload: () => Promise<void>;
}) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [pair, setPair] = useState<{
    publicKey: string;
    privateKey: string;
  } | null>(null);
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const on = Boolean(state?.source);

  async function start() {
    setBusy(true);
    setMessage(null);
    try {
      const body = await call("settings/integrations/backup-keygen", {
        method: "POST",
      });
      setPair({
        publicKey: String(body["publicKey"]),
        privateKey: String(body["privateKey"]),
      });
      setPasted("");
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!pair) return;
    setBusy(true);
    setMessage(null);
    try {
      await call("settings/integrations/backup-key", {
        method: "POST",
        body: JSON.stringify({
          publicKey: pair.publicKey,
          privateKey: pasted.trim(),
        }),
      });
      setPair(null);
      setPasted("");
      await reload();
      setMessage({
        ok: true,
        text: t(
          "تم التشغيل: تُشفَّر كل نسخة احتياطية خلال دقيقة من انتهائها، بما فيها الموجودة على الخادم. ما نُسخ سابقاً خارج الخادم يبقى هناك كما هو، فاحذفه إن شئت.",
          "On: every backup is encrypted within a minute, those on the server too. Copies already off the server stay as they are: delete them there if you wish.",
        ),
      });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setMessage(null);
    try {
      await call("settings/integrations", {
        method: "POST",
        body: JSON.stringify({ values: { BACKUP_PUBLIC_KEY: null } }),
      });
      setConfirmOff(false);
      await reload();
      setMessage({
        ok: true,
        text: t(
          "تم الإيقاف: النسخ الجديدة لن تُشفَّر. النسخ المشفّرة سابقاً تبقى مشفّرة، وتحتاج المفتاح الخاص لاستعادتها.",
          "Off: new backups are not encrypted. Backups encrypted before stay encrypted and need the private key to restore.",
        ),
      });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!pair) return;
    const blob = new Blob(
      [
        `# E20E-Hub backup encryption: the PRIVATE key. Keep it offline (password manager, safe).\n` +
          `# Needed to restore an encrypted backup:\n` +
          `#   BACKUP_PRIVATE_KEY=<this key> node selfhost/scripts/backup-crypt.mjs decrypt-dir <backup-folder>\n` +
          `BACKUP_PRIVATE_KEY=${pair.privateKey}\n` +
          `BACKUP_PUBLIC_KEY=${pair.publicKey}\n`,
      ],
      { type: "text/plain" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ea-hub-backup-private-key.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <div className="mt-4">
      <h4
        id="backup-encryption"
        className="flex items-center gap-1 text-xs font-semibold uppercase text-muted-foreground"
      >
        <LockKeyhole className="size-3.5" aria-hidden="true" />
        {t("تشفير النسخ الاحتياطية", "Backup encryption")}
      </h4>
      {state?.source === "env" ? (
        <p className="mt-1 text-sm">
          {t(
            "مفعّل من ملف إعدادات الخادم (.env: BACKUP_PUBLIC_KEY). يُغيَّر هناك.",
            "On, from the server settings file (.env: BACKUP_PUBLIC_KEY). Change it there.",
          )}
        </p>
      ) : on ? (
        <div className="mt-1 space-y-2 text-sm">
          <p>
            {t(
              "مفعّل: كل نسخة احتياطية تُشفَّر على الخادم، ولا تخرج من الخادم إلا مشفّرة.",
              "On: every backup is encrypted on the server, and only encrypted files leave it.",
            )}
          </p>
          {!confirmOff ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => setConfirmOff(true)}
            >
              {t("أوقف التشفير", "Turn encryption off")}
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span>
                {t(
                  "النسخ الجديدة لن تُشفَّر. متأكد؟",
                  "New backups will not be encrypted. Sure?",
                )}
              </span>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => void turnOff()}
              >
                {t("نعم، أوقفه", "Yes, turn it off")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmOff(false)}
              >
                {t("إلغاء", "Cancel")}
              </Button>
            </div>
          )}
        </div>
      ) : !pair ? (
        <div className="mt-1 space-y-2 text-sm">
          <p className="text-muted-foreground">
            {t(
              "النسخ الاحتياطية فيها قاعدة البيانات كاملة. التشفير يحميها إن وصل إليها أحد، على الخادم أو في مكان النسخ الخارجي.",
              "Backups hold the whole database. Encryption protects them if someone gets them, on the server or where they are copied.",
            )}
          </p>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => void start()}
          >
            <KeyRound className="me-1 size-4" aria-hidden="true" />
            {t("شغّل تشفير النسخ الاحتياطية", "Turn on backup encryption")}
          </Button>
        </div>
      ) : (
        <div className="mt-2 space-y-3 rounded-md border border-amber-500/50 bg-amber-500/5 p-3 text-sm">
          <p className="font-semibold">
            {t(
              "١. احفظ المفتاح الخاص الآن. لن يُعرض مرة أخرى، ولا يُحفظ على الخادم.",
              "1. Save the private key now. It is not shown again and not kept on the server.",
            )}
          </p>
          <code
            dir="ltr"
            className="block break-all rounded bg-muted p-2 font-mono text-xs"
          >
            {pair.privateKey}
          </code>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                void navigator.clipboard?.writeText(pair.privateKey)
              }
            >
              <Copy className="me-1 size-4" aria-hidden="true" />
              {t("انسخ", "Copy")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={download}
            >
              <Download className="me-1 size-4" aria-hidden="true" />
              {t("نزّله ملفاً", "Download as a file")}
            </Button>
          </div>
          <ul className="list-disc space-y-1 ps-5 text-muted-foreground">
            <li>
              {t(
                "احفظه في مدير كلمات المرور أو مكان آمن خارج هذا الخادم. من دونه لا يمكن استعادة أي نسخة مشفّرة، ولا أحد يستطيع استرجاعه.",
                "Keep it in a password manager or a safe place off this server. Without it no encrypted backup can be restored, and nobody can recover it.",
              )}
            </li>
            <li>
              {t(
                "الاستعادة من اللوحة تطلب هذا المفتاح وقتها فقط (ومن سطر الأوامر تُفكّ النسخة به أولاً: backup.md). اختبار الاستعادة الأسبوعي يختبر نسخة ذلك اليوم قبل تشفيرها.",
                "Restoring from the panel asks for this key at that moment (from the command line, decrypt the backup with it first: backup.md). The weekly restore test checks that day's backup before it is encrypted.",
              )}
            </li>
          </ul>
          <div>
            <Label htmlFor="backup-private-key-check">
              {t(
                "٢. للتأكد أنك حفظته: الصق المفتاح الخاص هنا",
                "2. To confirm you saved it: paste the private key here",
              )}
            </Label>
            <textarea
              id="backup-private-key-check"
              dir="ltr"
              rows={2}
              autoComplete="off"
              spellCheck={false}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="ea-hub-backup-key:…"
              className="mt-1 w-full rounded-md border bg-background p-2 font-mono text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy || pasted.trim() !== pair.privateKey}
              onClick={() => void confirm()}
            >
              {t("٣. شغّل التشفير", "3. Turn encryption on")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setPair(null);
                setPasted("");
              }}
            >
              {t("إلغاء", "Cancel")}
            </Button>
          </div>
          {pasted.trim() && pasted.trim() !== pair.privateKey && (
            <p className="text-destructive">
              {t(
                "لا يطابق المفتاح المعروض أعلاه.",
                "It does not match the key shown above.",
              )}
            </p>
          )}
        </div>
      )}
      {message && (
        <p
          role="status"
          className={`mt-2 text-sm ${message.ok ? "text-emerald-600" : "text-destructive"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
