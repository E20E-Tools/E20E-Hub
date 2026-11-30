import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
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
 * "Update now" (Docker Compose, with ./update.sh --panel on). The button records a request
 * (POST backups/jobs { kind: "update" }); the server's update agent picks it up within a minute
 * and runs ./update.sh --yes: backup, new release, restart, rollback if it does not start.
 * While the site restarts the requests here fail: they are retried until the task has a result.
 */
type Job = {
  id: string;
  kind: string;
  status: "pending" | "running" | "done" | "failed";
  detail: string | null;
};

async function call(path: string, init?: RequestInit) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("no session");
  const res = await fetch(`/api/selfhost/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      ...(init?.body ? { "content-type": "application/json" } : {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(body["message"] ?? res.status));
  return body;
}

export function UpdateNow({ version, ar }: { version: string; ar: boolean }) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [confirm, setConfirm] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const jobId = useRef<string | null>(null);

  async function refresh() {
    try {
      const body = await call("backups/jobs");
      setOffline(false);
      const list = (body["jobs"] as Job[]) ?? [];
      const mine = jobId.current
        ? list.find((j) => j.id === jobId.current)
        : list.find(
            (j) =>
              j.kind === "update" &&
              (j.status === "pending" || j.status === "running"),
          );
      if (!mine) return;
      jobId.current = mine.id;
      setJob(mine);
      // The new version runs: load it.
      if (mine.status === "done")
        window.setTimeout(() => window.location.reload(), 3000);
    } catch {
      setOffline(true); // the site restarts during the update
    }
  }

  useEffect(() => {
    void refresh(); // an update already on its way (another tab, another admin)
  }, []);
  const waiting =
    job !== null && (job.status === "pending" || job.status === "running");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => void refresh(), 5000);
    return () => clearInterval(timer);
  }, [waiting]);

  async function start() {
    setConfirm(false);
    setError(null);
    try {
      const body = await call("backups/jobs", {
        method: "POST",
        body: JSON.stringify({ kind: "update" }),
      });
      const created = body["job"] as Job;
      jobId.current = created.id;
      setJob(created);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="mt-2">
      {!waiting && job?.status !== "done" && (
        <Button type="button" size="sm" onClick={() => setConfirm(true)}>
          <RefreshCw className="size-4" aria-hidden="true" />
          {t("حدّث الآن", "Update now")}
        </Button>
      )}
      {job && (
        <p className="mt-2 text-sm" role="status" aria-live="polite">
          {job.status === "pending" &&
            t(
              "في الانتظار: يبدأ الخادم التحديث خلال دقيقة.",
              "Waiting: the server starts the update within a minute.",
            )}
          {job.status === "running" &&
            (offline
              ? t(
                  "الموقع يُعاد تشغيله على الإصدار الجديد…",
                  "The site restarts on the new version…",
                )
              : t(
                  "يجري التحديث: نسخة احتياطية، ثم الإصدار الجديد، ثم إعادة التشغيل (بضع دقائق).",
                  "Updating: backup, then the new release, then a restart (a few minutes).",
                ))}
          {job.status === "done" &&
            t(
              "تم التحديث. تُحمَّل الصفحة من جديد…",
              "Updated. Reloading the page…",
            )}
          {job.status === "failed" && (
            <span className="text-destructive">
              {t("فشل التحديث: ", "The update failed: ")}
              <span dir="ltr">{job.detail}</span>
            </span>
          )}
        </p>
      )}
      {error && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t(`التحديث إلى ${version}؟`, `Update to ${version}?`)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "يأخذ الخادم نسخة احتياطية أولاً، ثم يثبّت الإصدار الجديد ويعيد التشغيل. يتوقف الموقع دقيقة أو دقيقتين، ويعود الإصدار الحالي تلقائياً إذا لم يعمل الجديد.",
                "The server takes a backup first, then installs the new release and restarts. The site is down for a minute or two; the current version comes back by itself if the new one does not start.",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void start()}>
              {t("حدّث الآن", "Update now")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
