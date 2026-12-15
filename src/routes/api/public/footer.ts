import { createFileRoute } from "@tanstack/react-router";
import { publishableClient } from "@/lib/catalog.functions";
import { readFooterLinks, linkedFooterParts } from "@/lib/footer-links";
import { defaultSettings, englishFooter } from "@/lib/catalog";

// Only public copy and the links actually used in the English footer leave the portal.
export const Route = createFileRoute("/api/public/footer")({
  server: {
    handlers: {
      GET: async () => {
        const headers = {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=60, s-maxage=60",
        };
        try {
          const { data, error } = await publishableClient()
            .from("site_settings")
            .select("footer_text_en,footer_links")
            .eq("id", true)
            .maybeSingle();
          if (error) throw error;
          const text = englishFooter(data?.footer_text_en ?? defaultSettings.footerTextEn);
          const links = readFooterLinks(data?.footer_links ?? defaultSettings.footerLinks);
          const lines = text.split(/\r?\n/).filter(line => line.trim()).map(line => linkedFooterParts(line, links));
          return Response.json({ lines }, { headers });
        } catch {
          return Response.json({ unavailable: true }, {
            status: 503, headers: { ...headers, "Cache-Control": "no-store" },
          });
        }
      },
    },
  },
});
