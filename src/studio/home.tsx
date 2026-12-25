import { Discovery } from "./discovery";
import { storyFor } from "@/themes/legacy-to-digital/family-stories";
import { countHome } from "@/lib/home-events";
import { savePrefs, type Robot } from "@/lib/experience";
import { useEffect } from "react";
import { CatalogWorkbench } from "./catalog-workbench";
import { EnterpriseLab } from "./enterprise-lab";
import { BoardFrame } from "./board-frame";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi, useHydrated } from "@tanstack/react-router";

import { useLanguage } from "@/lib/language";
import { catalogQueryOptions } from "@/lib/catalog.functions";
import {
  filterCatalog,
  localizedProduct,
  localizedSettings,
} from "@/lib/catalog";
import { archyTour } from "@/lib/archy-tour";

// Read the home route through its id so this module never imports the route file (which imports it).
const Route = getRouteApi("/");

// Physical reading order of the family board, independent of availability.
const familyOrder = [
  "platform",
  "archone",
  "radar",
  "landscape",
  "innovation",
  "itfm",
  "itari",
  "manhaji",
  "muhaki",
];
function familyRank(id: string) {
  const rank = familyOrder.indexOf(id);
  return rank < 0 ? familyOrder.length : rank;
}

export function StudioHome() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const { language } = useLanguage();
  const ar = language === "ar";
  const s = localizedSettings(data.settings, language);
  const ready = useHydrated();
  const config = s.designTheme?.experience;
  const rank = (id: string) => {
    const i = config?.order?.indexOf(storyFor(id)?.name as Robot) ?? -1;
    return i < 0 ? 10 + familyRank(id) : i;
  };
  const products = data.products
    .map((p) => localizedProduct(p, language))
    .sort((a, b) => rank(a.id) - rank(b.id));
  const { q = "", cat = "all", archyTour: forced } = Route.useSearch();
  const navigate = Route.useNavigate();

  // Earlier shared searches still land on their matching tool in the full library.
  const linkedTool =
    q || cat !== "all" ? filterCatalog(products, q, cat)[0]?.id : undefined;
  useEffect(() => {
    if (
      (!q && cat === "all") ||
      (window.location.hash && window.location.hash !== "#catalog")
    )
      return;
    const target = linkedTool ? "catalog-" + linkedTool : "catalog";
    document.getElementById(target)?.scrollIntoView({ block: "start" });
  }, [q, cat, linkedTool]);
  useEffect(() => {
    if (forced === "1") {
      archyTour.update({ forced: true });
      void navigate({
        search: (prev) => ({ ...prev, archyTour: undefined }),
        replace: true,
      });
    }
  }, [forced, navigate]);

  return (
    <main
      className="s-home home-page"
      data-archi={(ready && !config?.off?.includes("assistant")) || undefined}
      data-count={(ready && !config?.off?.includes("metrics")) || undefined}
      data-cards={(ready && !config?.off?.includes("catalog")) || undefined}
      onClickCapture={(e) => {
        if (!(e.target instanceof Element)) return;
        const card = e.target.closest(".nx-product-card");
        if (!card) return;
        const n = storyFor(card.id.slice(8))?.name as Robot | undefined;
        if (!n) return;
        const anchor = e.target.closest("a");
        if (anchor) {
          savePrefs({ last: n });
          countHome(anchor.target === "_blank" ? "launch_" + n : "view_" + n);
        }
        if (
          e.target
            .closest("button[aria-pressed=false]")
            ?.querySelector(".lucide-scale")
        )
          countHome("compare_" + n);
      }}
    >
      <h1 className="sr-only">{s.displayTitle || "E20E Tools"}</h1>
      <a className="skip-link" href="#catalog">
        {ar ? "استعرض الأدوات المتاحة" : "Browse available tools"}
      </a>
      <BoardFrame settings={s} products={products} />
      {ready &&
        products.length === 8 &&
        products.every((p) => storyFor(p.id)) &&
        s.designTheme?.theme === "legacy-to-digital" && (
          <Discovery products={products} settings={s} ar={ar} />
        )}
      <CatalogWorkbench products={products} />
      <EnterpriseLab products={products} />
    </main>
  );
}
