import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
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
 * Site content to a file and back (self-hosted): design, menu, texts, products, partner pages,
 * testimonials and their images. Moves a site's content to another installation without
 * commands. Accounts, messages and requests are never in the file (server: content-transfer.ts).
 */
async function token(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function ContentTransfer({ ar }: { ar: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"export" | "import" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [pending, setPending] = useState<File | null>(null);
  const t = (a: string, e: string) => (ar ? a : e);

  async function doExport() {
    setBusy("export");
    setMessage(null);
    try {
      const bearer = await token();
      if (!bearer) throw new Error("no session");
      const res = await fetch("/api/selfhost/content/export", {
        headers: { authorization: `Bearer ${bearer}` },
      });
      if (!res.ok)
        throw new Error(
          ((await res.json().catch(() => ({}))) as { message?: string })
            .message ?? String(res.status),
        );
      const name =
        /filename="([^"]+)"/.exec(
          res.headers.get("content-disposition") ?? "",
        )?.[1] ?? "ea-hub-content.json";
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
      setMessage({
        ok: true,
        text: t(`تم تنزيل ${name}`, `Downloaded ${name}`),
      });
    } catch (e) {
      setMessage({
        ok: false,
        text: t("تعذّر التصدير: ", "Export failed: ") + (e as Error).message,
      });
    } finally {
      setBusy(null);
    }
  }

  async function doImport(file: File) {
    setBusy("import");
    setMessage(null);
    try {
      const bearer = await token();
      if (!bearer) throw new Error("no session");
      const res = await fetch("/api/selfhost/content/import", {
        method: "POST",
        headers: {
          authorization: `Bearer ${bearer}`,
          "content-type": "application/json",
        },
        body: file,
      });
      const body = (await res.json().catch(() => ({}))) as {
        imported?: string[];
        message?: string;
      };
      if (!res.ok) throw new Error(body.message ?? String(res.status));
      setMessage({
        ok: true,
        text:
          t("تم الاستيراد: ", "Imported: ") +
          (body.imported ?? []).join(" · ") +
          t(
            ". أعد تحميل الصفحة لرؤية التغييرات.",
            ". Reload the page to see the changes.",
          ),
      });
    } catch (e) {
      setMessage({
        ok: false,
        text: t("تعذّر الاستيراد: ", "Import failed: ") + (e as Error).message,
      });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="mt-4 border-t pt-4">
      <h3 className="text-sm font-semibold">
        {t("محتوى الموقع", "Site content")}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {t(
          "ملف واحد فيه التصميم والقائمة والنصوص والمنتجات وصفحات الشركاء وآراء العملاء وصورها، لنقلها إلى تثبيت آخر. لا يحتوي الحسابات أو الرسائل أو الطلبات.",
          "One file with the design, menu, texts, products, partner pages, testimonials and their images, to move them to another installation. It never contains accounts, messages or requests.",
        )}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy !== null}
          onClick={() => void doExport()}
        >
          <Download className="size-4" aria-hidden="true" />
          {busy === "export"
            ? t("جارٍ التصدير…", "Exporting…")
            : t("تصدير المحتوى", "Export content")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy !== null}
          onClick={() => input.current?.click()}
        >
          <Upload className="size-4" aria-hidden="true" />
          {busy === "import"
            ? t("جارٍ الاستيراد…", "Importing…")
            : t("استيراد المحتوى", "Import content")}
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label={t("ملف المحتوى", "Content file")}
          onChange={(e) => setPending(e.target.files?.[0] ?? null)}
        />
      </div>
      {message ? (
        <p
          role="status"
          className={`mt-2 text-sm ${message.ok ? "text-emerald-600" : "text-destructive"}`}
        >
          {message.text}
        </p>
      ) : null}
      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => (open ? null : setPending(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("استيراد محتوى الموقع؟", "Import site content?")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                `يُحدّث هذا إعدادات الموقع والمنتجات وصفحات الشركاء وآراء العملاء الموجودة في الملف (${pending?.name ?? ""}) ويضيف الجديد منها، ولا يحذف شيئاً. خذ نسخة احتياطية أولاً.`,
                `This updates the site settings, products, partner pages and testimonials in the file (${pending?.name ?? ""}) and adds new ones; nothing is deleted. Take a backup first.`,
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const f = pending;
                setPending(null);
                if (f) void doImport(f);
              }}
            >
              {t("استيراد", "Import")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
