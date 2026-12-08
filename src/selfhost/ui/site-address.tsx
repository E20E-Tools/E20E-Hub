import { useEffect, useState } from "react";
import { Globe, LockKeyhole, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DocLink } from "./docs-help";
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
 * The site's address (FQDN) and its HTTPS certificate, for administrators (self-hosted with the
 * bundled Caddy; server: site.ts). Move the site to a domain, turn on HTTPS for an older
 * installation still on http://<ip>, and ask for a new certificate.
 */
type Certificate = {
  subject: string;
  issuer: string;
  validFrom: string;
  validTo: string;
  trusted: boolean;
};
type Site = {
  url: string;
  host: string;
  https: boolean;
  temporary: boolean;
  /** A Cloudflare quick tunnel (Kubernetes, no domain): a random name that can change. */
  tunnel?: boolean;
  serverIp: string | null;
  certificate: Certificate | null;
  managed: boolean;
};

async function call(path: string, init?: RequestInit) {
  const { data } = await supabase.auth.getSession();
  const bearer = data.session?.access_token;
  if (!bearer) throw new Error("no session");
  const res = await fetch(`/api/selfhost/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${bearer}`,
      ...(init?.body ? { "content-type": "application/json" } : {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(body["message"] ?? res.status));
  return body;
}

const day = (iso: string) => iso.slice(0, 10);

export function SiteAddress({ ar }: { ar: boolean }) {
  const t = (a: string, e: string) => (ar ? a : e);
  const [site, setSite] = useState<Site | null>(null);
  const [domain, setDomain] = useState("");
  const [busy, setBusy] = useState<"move" | "renew" | null>(null);
  const [confirmRenew, setConfirmRenew] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  async function load() {
    try {
      setSite((await call("settings/site")) as unknown as Site);
    } catch {
      setSite(null);
    }
  }
  useEffect(() => {
    void load();
  }, []);

  async function move(host: string) {
    setBusy("move");
    setMessage(null);
    try {
      const body = await call("settings/site", {
        method: "POST",
        body: JSON.stringify({ host }),
      });
      setMessage({
        ok: true,
        text:
          t("انتقل الموقع إلى ", "The site moved to ") + String(body["url"]),
      });
      // Continue on the new address (the old one redirects there).
      setTimeout(
        () => window.location.assign(`${String(body["url"])}/admin`),
        2500,
      );
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function renew() {
    setConfirmRenew(false);
    setBusy("renew");
    setMessage(null);
    try {
      const body = await call("settings/site/renew", { method: "POST" });
      const previous = (body["previous"] as string | null) ?? null;
      setMessage({
        ok: true,
        text: t(
          "يُعاد تشغيل خادم الويب ليطلب شهادة جديدة…",
          "Restarting the web server for a new certificate…",
        ),
      });
      // The web server restarts after the answer: requests fail for a few seconds meanwhile.
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const now = await call("settings/site").catch(() => null);
        const c = (now?.["certificate"] as Certificate | null) ?? null;
        if (c && c.validFrom !== previous) {
          setMessage({
            ok: true,
            text:
              t("شهادة جديدة حتى ", "New certificate, valid until ") +
              day(c.validTo),
          });
          await load();
          return;
        }
      }
      setMessage({
        ok: false,
        text: t(
          "لم تصل الشهادة الجديدة بعد. أعد تحميل الصفحة بعد دقيقة.",
          "The new certificate has not arrived yet. Reload the page in a minute.",
        ),
      });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  // Kubernetes with no address of its own: a Cloudflare quick tunnel's random name. Said
  // plainly, as people would otherwise share a link that stops working.
  if (site?.tunnel) {
    return (
      <div className="mt-4 border-t pt-4">
        <div className="flex items-center gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Globe className="size-4" aria-hidden="true" />
            {t("عنوان الموقع", "Site address")}
          </h3>
          <DocLink page="deploy-docker" ar={ar} />
        </div>
        <p className="mt-1 text-sm" dir="ltr">
          {site.url}
          <span className="ms-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-xs">
            {t("رابط مؤقت", "temporary link")}
          </span>
        </p>
        <div
          role="note"
          className="mt-3 rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm"
        >
          {t(
            "هذا رابط Cloudflare مؤقت للتجربة: يتغير كلما أُعيد تشغيل الـ pod الخاص به، فتتوقف الروابط التي شاركتها. لعنوان ثابت: عيّن appUrl بنطاقك وفعّل الـ Ingress (helm upgrade --set appUrl=https://… --set ingress.enabled=true --set ingress.host=…)، أو من نموذج التطبيق في Rancher.",
            "This is a temporary Cloudflare link for trials: it changes whenever its pod restarts, and links you shared stop working. For a fixed address, set appUrl to your domain and turn on the Ingress (helm upgrade --set appUrl=https://… --set ingress.enabled=true --set ingress.host=…), or in the app's form in Rancher.",
          )}
        </div>
      </div>
    );
  }
  if (!site?.managed) return null;
  const ip = site.serverIp ?? "";
  const tempName = ip ? `${ip.replace(/\./g, "-")}.sslip.io` : "";

  return (
    <div className="mt-4 border-t pt-4">
      <div className="flex items-center gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Globe className="size-4" aria-hidden="true" />
          {t("عنوان الموقع وشهادة HTTPS", "Site address and HTTPS certificate")}
        </h3>
        <DocLink page="deploy-docker" ar={ar} />
      </div>
      <p className="mt-1 text-sm" dir="ltr">
        {site.url}
        {site.temporary && (
          <span className="ms-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-xs">
            {t("عنوان مؤقت", "temporary address")}
          </span>
        )}
      </p>
      {site.certificate ? (
        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <LockKeyhole className="size-3" aria-hidden="true" />
          {site.certificate.issuer} · {t("صالحة حتى ", "valid until ")}
          {day(site.certificate.validTo)}
          {t(" · تتجدد تلقائياً", " · renews by itself")}
        </p>
      ) : site.https ? (
        <p className="mt-1 text-xs text-muted-foreground">
          {t(
            "لا توجد شهادة بعد: تُطلب عند أول زيارة.",
            "No certificate yet: it is requested on the first visit.",
          )}
        </p>
      ) : null}

      {!site.https && tempName && (
        <div className="mt-3 rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          {t(
            "الموقع يعمل دون HTTPS. فعّله الآن على عنوان مؤقت بشهادة حقيقية، ثم اضبط نطاقك متى شئت:",
            "The site runs without HTTPS. Turn it on now on a temporary address with a real certificate, then set your domain any time:",
          )}
          <div className="mt-2">
            <Button
              type="button"
              size="sm"
              disabled={busy !== null}
              onClick={() => void move(tempName)}
            >
              <LockKeyhole className="me-1 size-4" aria-hidden="true" />
              {busy === "move"
                ? t("جارٍ طلب الشهادة…", "Getting the certificate…")
                : t(
                    `تفعيل HTTPS على ${tempName}`,
                    `Turn on HTTPS at ${tempName}`,
                  )}
            </Button>
          </div>
        </div>
      )}

      <div className="mt-3 space-y-1">
        <Label htmlFor="site-domain" className="text-xs">
          {t("اسم النطاق (FQDN)", "Domain name (FQDN)")}
        </Label>
        <div className="flex flex-wrap gap-2">
          <Input
            id="site-domain"
            dir="ltr"
            className="max-w-xs"
            placeholder="hub.example.com"
            value={domain}
            disabled={busy !== null}
            onChange={(e) => setDomain(e.target.value)}
          />
          <Button
            type="button"
            size="sm"
            disabled={!domain.trim() || busy !== null}
            onClick={() => void move(domain)}
          >
            {busy === "move"
              ? t("جارٍ النقل…", "Moving…")
              : t("انقل الموقع إلى هذا النطاق", "Move the site to this domain")}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t(
            `أضف أولاً في لوحة DNS سجلاً من نوع A يشير إلى ${ip || "عنوان IP للخادم"}، وافتح المنفذين 80 و443. يتحقق الموقع من ذلك، ويطلب الشهادة، ثم ينتقل، ويحوّل العنوان القديم تلقائياً.`,
            `First add an A record in your DNS pointing to ${ip || "the server's IP"}, and open ports 80 and 443. The site checks it, gets the certificate, moves, and redirects the old address.`,
          )}
        </p>
      </div>

      {site.https && (
        <div className="mt-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => setConfirmRenew(true)}
          >
            <RefreshCw className="me-1 size-4" aria-hidden="true" />
            {busy === "renew"
              ? t("جارٍ طلب شهادة جديدة…", "Getting a new certificate…")
              : t("شهادة SSL جديدة", "New SSL certificate")}
          </Button>
        </div>
      )}

      {message && (
        <p
          role="status"
          className={`mt-3 text-sm ${message.ok ? "text-emerald-600" : "text-destructive"}`}
        >
          {message.text}
        </p>
      )}

      <AlertDialog open={confirmRenew} onOpenChange={setConfirmRenew}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("شهادة SSL جديدة؟", "A new SSL certificate?")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "تُحذف الشهادة الحالية ويُعاد تشغيل بوابة الموقع لثوانٍ، ثم تُطلب شهادة جديدة. لا تحتاج هذا عادةً: الشهادة تتجدد تلقائياً. لا تكرره كثيراً (Let's Encrypt يحدّ عدد الشهادات أسبوعياً).",
                "The current certificate is deleted and the site's gateway restarts for a few seconds, then a new one is requested. Usually not needed: it renews by itself. Do not repeat it often (Let's Encrypt limits certificates per week).",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void renew()}>
              {t("شهادة جديدة", "New certificate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
