import { useEffect, useRef, useState } from "react";
import { DatabaseBackup, FlaskConical, History, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * Backup tasks for administrators (Docker Compose; server: backup-jobs.ts): back up now, restore
 * test, restore a backup (a backup of the current data is taken first; the site shows a
 * maintenance page meanwhile), and upload a backup made elsewhere. The backup service runs them.
 */
type Job = {
  id: string;
  kind: "backup" | "verify" | "restore" | "import" | "update";
  arg: string | null;
  status: "pending" | "running" | "done" | "failed";
  detail: string | null;
  requestedBy: string | null;
  createdAt: string;
  finishedAt: string | null;
};

async function bearer(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const t = data.session?.access_token;
  if (!t) throw new Error("no session");
  return t;
}

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`/api/selfhost/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${await bearer()}`,
      ...(init?.body ? { "content-type": "application/json" } : {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(body["message"] ?? res.status));
  return body;
}

/** Upload one file with progress (fetch has none for uploads). */
function uploadFile(
  file: File,
  name: "database.dump" | "storage.tar.gz",
  id: string | null,
  token: string,
  onProgress: (fraction: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ file: name, ...(id ? { id } : {}) });
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/selfhost/backups/upload?${q.toString()}`);
    xhr.setRequestHeader("authorization", `Bearer ${token}`);
    xhr.setRequestHeader("content-type", "application/octet-stream");
    xhr.upload.onprogress = (e) =>
      e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      const body = (() => {
        try {
          return JSON.parse(xhr.responseText) as {
            id?: string;
            message?: string;
          };
        } catch {
          return {};
        }
      })();
      if (xhr.status === 200 && body.id) resolve(body.id);
      else reject(new Error(body.message ?? String(xhr.status)));
    };
    xhr.onerror = () => reject(new Error("network error"));
    xhr.send(file);
  });
}

const LABEL: Record<Job["kind"], [string, string]> = {
  backup: ["نسخة احتياطية الآن", "Back up now"],
  verify: ["اختبار الاستعادة", "Restore test"],
  restore: ["استعادة", "Restore"],
  import: ["استيراد نسخة مرفوعة", "Import an upload"],
  update: ["تحديث الإصدار", "Update"],
};
const STATUS: Record<Job["status"], [string, string, string]> = {
  pending: ["في الانتظار", "waiting", "text-muted-foreground"],
  running: ["قيد التنفيذ", "running", "text-sky-600"],
  done: ["تم", "done", "text-emerald-600"],
  failed: ["فشل", "failed", "text-destructive"],
};

export function BackupTasks({
  ar,
  backups,
  encrypted,
}: {
  ar: boolean;
  /** Names of the backups listed above, newest first. */
  backups: string[];
  /** Those whose files are encrypted: restoring one needs the private key. */
  encrypted: string[];
}) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [restore, setRestore] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [preparing, setPreparing] = useState(false);
  const needsKey = restore !== null && encrypted.includes(restore);
  const [uploadPassword, setUploadPassword] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const dump = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const wasRestoring = useRef(false);

  async function refresh() {
    try {
      const body = await call("backups/jobs");
      const list = (body["jobs"] as Job[]) ?? [];
      setJobs(list);
      const restoring = list.some(
        (j) =>
          j.kind === "restore" &&
          (j.status === "pending" || j.status === "running"),
      );
      // A restore just finished: reload so every section shows the restored data.
      if (wasRestoring.current && !restoring) window.location.reload();
      wasRestoring.current = restoring;
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const busy =
    preparing ||
    jobs.some((j) => j.status === "pending" || j.status === "running");
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => void refresh(), 4000);
    return () => clearInterval(timer);
  }, [busy]);

  async function run(kind: Job["kind"], extra: Record<string, string> = {}) {
    setError(null);
    try {
      await call("backups/jobs", {
        method: "POST",
        body: JSON.stringify({ kind, ...extra }),
      });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function upload() {
    const db = dump.current?.files?.[0];
    if (!db)
      return setError(
        t("اختر ملف database.dump", "Choose a database.dump file"),
      );
    const storage = files.current?.files?.[0];
    setError(null);
    try {
      const token = await bearer();
      const total = db.size + (storage?.size ?? 0);
      setProgress(0);
      const id = await uploadFile(db, "database.dump", null, token, (f) =>
        setProgress((f * db.size) / total),
      );
      if (storage)
        await uploadFile(storage, "storage.tar.gz", id, token, (f) =>
          setProgress((db.size + f * storage.size) / total),
        );
      setProgress(null);
      if (dump.current) dump.current.value = "";
      if (files.current) files.current.value = "";
      await run("import", { id, password: uploadPassword });
      setUploadPassword("");
    } catch (e) {
      setProgress(null);
      setError(t("تعذّر الرفع: ", "Upload failed: ") + (e as Error).message);
    }
  }

  const latest = backups[0];
  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={() => void run("backup")}
        >
          <DatabaseBackup className="me-1 size-4" aria-hidden="true" />
          {t("نسخة احتياطية الآن", "Back up now")}
        </Button>
        {latest && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void run("verify", { name: latest })}
          >
            <FlaskConical className="me-1 size-4" aria-hidden="true" />
            {t("اختبار استعادة أحدث نسخة", "Test restoring the newest backup")}
          </Button>
        )}
      </div>

      {backups.length > 0 && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="restore-choice" className="text-xs">
              {t("استعادة نسخة", "Restore a backup")}
            </Label>
            <select
              id="restore-choice"
              dir="ltr"
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={restore ?? ""}
              disabled={busy}
              onChange={(e) => {
                setRestore(e.target.value || null);
                setTyped("");
                setPrivateKey("");
              }}
            >
              <option value="">{t("اختر نسخة…", "Choose…")}</option>
              {backups.map((b) => (
                <option key={b} value={b}>
                  {b.replace("_", " ")} UTC
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="space-y-1 rounded-md border p-3">
        <p className="flex items-center gap-1 text-xs font-semibold">
          <Upload className="size-3" aria-hidden="true" />
          {t(
            "رفع نسخة احتياطية من خادم آخر",
            "Upload a backup from another server",
          )}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="upload-dump" className="text-xs">
              database.dump
            </Label>
            <Input
              id="upload-dump"
              ref={dump}
              type="file"
              accept=".dump"
              disabled={busy || progress !== null}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="upload-files" className="text-xs">
              storage.tar.gz {t("(اختياري)", "(optional)")}
            </Label>
            <Input
              id="upload-files"
              ref={files}
              type="file"
              accept=".gz"
              disabled={busy || progress !== null}
            />
          </div>
        </div>
        <div className="max-w-xs space-y-1">
          <Label htmlFor="upload-password" className="text-xs">
            {t("كلمة مرورك (للتأكيد)", "Your password (to confirm)")}
          </Label>
          <Input
            id="upload-password"
            type="password"
            autoComplete="current-password"
            value={uploadPassword}
            disabled={busy || progress !== null}
            onChange={(e) => setUploadPassword(e.target.value)}
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy || progress !== null}
          onClick={() => void upload()}
        >
          {progress !== null
            ? `${t("جارٍ الرفع", "Uploading")} ${Math.round(progress * 100)}%`
            : t("رفع وإضافة إلى القائمة", "Upload and add to the list")}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t(
            "تُفحص الملفات ثم تظهر نسخةً جديدة في القائمة، ويمكنك استعادتها.",
            "The files are checked, then appear as a new backup in the list, ready to restore.",
          )}
        </p>
      </div>

      {preparing && (
        <p role="status" className="text-sm text-muted-foreground">
          {t(
            "جارٍ فك تشفير النسخة… قد يستغرق دقائق للنسخ الكبيرة، فلا تغلق الصفحة.",
            "Decrypting the backup… large ones can take minutes; keep this page open.",
          )}
        </p>
      )}

      {jobs.length > 0 && (
        <div>
          <p className="flex items-center gap-1 text-xs font-semibold">
            <History className="size-3" aria-hidden="true" />
            {t("المهام الأخيرة", "Recent tasks")}
          </p>
          <ul className="mt-1 divide-y rounded-md border text-xs">
            {jobs.slice(0, 8).map((j) => (
              <li
                key={j.id}
                className="flex flex-wrap justify-between gap-2 p-2"
              >
                <span>
                  {t(...LABEL[j.kind])}
                  {j.arg && j.kind !== "import" && (
                    <span dir="ltr" className="ms-1">
                      {j.arg.replace("_", " ")}
                    </span>
                  )}
                  {j.detail && (
                    <span className="ms-2 text-muted-foreground">
                      · {j.detail}
                    </span>
                  )}
                </span>
                <span className={STATUS[j.status][2]}>
                  {t(STATUS[j.status][0], STATUS[j.status][1])}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}

      <AlertDialog
        open={restore !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRestore(null);
            setTyped("");
            setPrivateKey("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("استعادة النسخة ", "Restore backup ")}
              <span dir="ltr">{restore?.replace("_", " ")} UTC</span>?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "تصبح بيانات الموقع كلها (المحتوى والحسابات وكلمات مرورها والطلبات والملفات) بيانات هذه النسخة، ويضيع ما أُضيف بعدها. تبقى إعدادات لوحة الإدارة (العنوان والبريد والمفاتيح) كما هي. تُؤخذ نسخة من البيانات الحالية أولاً، فيمكنك الرجوع إليها. يعرض الموقع صفحة صيانة لدقائق. اكتب اسم النسخة وكلمة مرورك للتأكيد:",
                "All of the site's data (content, accounts and their passwords, requests, files) becomes this backup's; anything added after it is lost. The admin panel's settings (address, mail, keys) stay as they are. A backup of the current data is taken first, so you can go back. The site shows a maintenance page for a few minutes. Type the backup's name and your password to confirm:",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            dir="ltr"
            placeholder={restore ?? ""}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            aria-label={t("اسم النسخة", "Backup name")}
          />
          <Input
            type="password"
            autoComplete="current-password"
            placeholder={t("كلمة مرورك", "Your password")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-label={t("كلمة مرورك", "Your password")}
          />
          {needsKey && (
            <div className="space-y-1">
              <Label htmlFor="restore-private-key" className="text-xs">
                {t(
                  "هذه النسخة مشفّرة: الصق مفتاحها الخاص. يُستخدم لهذه الاستعادة فقط ولا يُحفظ.",
                  "This backup is encrypted: paste its private key. It is used for this restore only and not kept.",
                )}
              </Label>
              <textarea
                id="restore-private-key"
                dir="ltr"
                rows={2}
                autoComplete="off"
                spellCheck={false}
                value={privateKey}
                onChange={(e) => setPrivateKey(e.target.value)}
                placeholder="ea-hub-backup-key:…"
                className="w-full rounded-md border bg-background p-2 font-mono text-xs"
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={
                typed.trim() !== restore ||
                !password ||
                (needsKey && !privateKey.trim())
              }
              onClick={() => {
                const name = restore!;
                const extra = {
                  name,
                  password,
                  ...(needsKey ? { privateKey: privateKey.trim() } : {}),
                };
                setRestore(null);
                setTyped("");
                setPassword("");
                setPrivateKey("");
                setPreparing(needsKey);
                void run("restore", extra).finally(() => setPreparing(false));
              }}
            >
              {t("استعادة", "Restore")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
