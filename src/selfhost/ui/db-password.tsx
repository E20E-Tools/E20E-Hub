import { useEffect, useRef, useState } from "react";
import { KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
 * "Change database passwords": new random passwords for the PostgreSQL superuser and the app's
 * login, set by the server's agent (db-password.ts) and never shown. The button records a
 * request (POST settings/db-password, with the admin's password); the agent picks it up within
 * a minute and the site restarts with the new passwords. While it restarts the requests here
 * fail: they are retried until the task has a result.
 */
type Job = {
  id: string;
  status: "pending" | "running" | "done" | "failed";
  detail: string | null;
  finishedAt: string | null;
};
type Info = {
  available: boolean;
  hint: string | null;
  last: Job | null;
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

export function DbPassword({ ar }: { ar: boolean }) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [info, setInfo] = useState<Info | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [password, setPassword] = useState("");
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  async function refresh() {
    try {
      const body = (await call("settings/db-password")) as unknown as Info;
      if (!mounted.current) return;
      setOffline(false);
      setInfo(body);
    } catch {
      if (mounted.current) setOffline(true); // the site restarts with the new passwords
    }
  }

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => {
      mounted.current = false;
    };
  }, []);
  const job = info?.last ?? null;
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
      const body = await call("settings/db-password", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      setInfo((i) => ({
        available: true,
        hint: null,
        ...i,
        last: body["job"] as Job,
      }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPassword("");
    }
  }

  if (!info) return null;
  return (
    <div className="mt-4 border-t pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="size-4" aria-hidden="true" />
        {t("كلمات مرور قاعدة البيانات", "Database passwords")}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {t(
          "كلمة مرور مدير PostgreSQL وكلمة مرور حساب التطبيق: يولّدها الخادم عشوائياً ويحفظها حيث يقرؤها، ولا تُعرض على أحد.",
          "The PostgreSQL superuser's password and the app's own: the server makes them up at random and keeps them where it reads them. Nobody sees them.",
        )}
      </p>
      {info.available ? (
        !waiting && (
          <Button
            type="button"
            size="sm"
            className="mt-2"
            onClick={() => setConfirm(true)}
          >
            <KeyRound className="size-4" aria-hidden="true" />
            {t("غيّر كلمات المرور", "Change the passwords")}
          </Button>
        )
      ) : (
        <p className="mt-2 text-xs text-muted-foreground" dir="ltr">
          {info.hint}
        </p>
      )}
      {job && (
        <p className="mt-2 text-sm" role="status" aria-live="polite">
          {job.status === "pending" &&
            t(
              "في الانتظار: يبدأ الخادم خلال دقيقة.",
              "Waiting: the server starts within a minute.",
            )}
          {job.status === "running" &&
            (offline
              ? t(
                  "الموقع يُعاد تشغيله بكلمات المرور الجديدة…",
                  "The site restarts with the new passwords…",
                )
              : t("يجري تغيير كلمات المرور…", "Changing the passwords…"))}
          {job.status === "done" && (
            <span>
              {t("تم: ", "Done: ")}
              <span dir="ltr">{job.detail}</span>
            </span>
          )}
          {job.status === "failed" && (
            <span className="text-destructive">
              {t("لم يتم التغيير: ", "Not changed: ")}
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
              {t(
                "تغيير كلمات مرور قاعدة البيانات؟",
                "Change the database passwords?",
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "يضع الخادم كلمتي مرور جديدتين عشوائيتين في قاعدة البيانات وفي إعدادات التشغيل، ثم يعيد تشغيل الموقع (يتوقف دقيقة تقريباً). لن تظهر كلمات المرور لأحد. اكتب كلمة مرورك للتأكيد.",
                "The server sets two new random passwords in the database and in the deployment's settings, then restarts the site (down for about a minute). Nobody will see the passwords. Type your password to confirm.",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-label={t("كلمة مرورك", "Your password")}
            placeholder={t("كلمة مرورك", "Your password")}
          />
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPassword("")}>
              {t("إلغاء", "Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={!password}
              onClick={() => void start()}
            >
              {t("غيّر كلمات المرور", "Change the passwords")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
