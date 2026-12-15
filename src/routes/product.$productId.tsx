import { ProductExperience } from "@/components/product-layouts/product-experience";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { shareImageMeta } from "@/lib/share";
import { Bell, ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { ProductWaitlist } from "@/components/product-waitlist";
import { useFeature } from "@/lib/use-feature";
import { Button } from "@/components/ui/button";
import { catalogQueryOptions } from "@/lib/catalog.functions";
import { localizedProduct } from "@/lib/catalog";
import { useLanguage } from "@/lib/language";
import { fill, dictionaries } from "@/lib/copy";
import { pageUrl } from "@/lib/seo";
import {
  DISCOVERY_GOALS,
  MATURITY_LEVELS,
  ORGANIZATION_SIZES,
  type DiscoveryGoal,
  type MaturityLevel,
  type OrganizationSize,
} from "@/lib/beneficiary-metadata";
import {
  isProductLayout,
  PRODUCT_LAYOUT_META,
  type ProductLayout,
} from "@/lib/design-themes";
import "@/components/product-layouts/layouts.css";

type ProductSearch = {
  from?: "discover" | undefined;
  goal?: DiscoveryGoal | undefined;
  organizationSize?: OrganizationSize | undefined;
  resume?: "exercise" | undefined;
  maturity?: MaturityLevel | undefined;
  layout?: ProductLayout | undefined;
};

function allowed<T extends string>(
  value: unknown,
  values: readonly T[],
): T | undefined {
  return typeof value === "string" &&
    (values as readonly string[]).includes(value)
    ? (value as T)
    : undefined;
}

export const Route = createFileRoute("/product/$productId")({
  validateSearch: (search: Record<string, unknown>): ProductSearch => ({
    resume: search["resume"] === "exercise" ? "exercise" : undefined,
    from: search["from"] === "discover" ? "discover" : undefined,
    goal: allowed(search["goal"], DISCOVERY_GOALS),
    organizationSize: allowed(search["organizationSize"], ORGANIZATION_SIZES),
    maturity: allowed(search["maturity"], MATURITY_LEVELS),
    layout: isProductLayout(search["layout"]) ? search["layout"] : undefined,
  }),
  loader: async ({ context, params }) => {
    const catalog =
      await context.queryClient.ensureQueryData(catalogQueryOptions);
    const product = catalog.products.find(
      (item) => item.id === params.productId,
    );
    if (!product) throw notFound();
    return {
      product,
      layout: catalog.settings.designTheme.productLayout ?? "classic",
    };
  },
  head: ({ loaderData, params }) => {
    const product = loaderData?.product;
    const url = pageUrl(`/product/${encodeURIComponent(params.productId)}`);
    const title = product
      ? `${product.name} — E20E Tools`
      : "Product not found — E20E Tools";
    const description = product
      ? `${product.description} ${product.descriptionEn ?? ""}`.trim()
      : "This product isn't in the E20E Tools library.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        ...shareImageMeta("tools"),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ProductDetail,
  notFoundComponent: ProductMissing,
});

function ProductDetail() {
  const { product: stored, layout: saved } = Route.useLoaderData();
  const { layout: preview } = Route.useSearch();
  const { language, dir, t } = useLanguage();
  const waitlist = useFeature("waitlist");
  const product = localizedProduct(stored, language);
  const External = dir === "rtl" ? ArrowUpLeft : ArrowUpRight;
  return (
    <>
      {preview && preview !== saved && <LayoutPreviewBar layout={preview} />}
      <main
        className="detail-page"
        dir={dir}
        data-product-layout={preview ?? saved}
      >
        <ProductExperience product={product}>
          {product.comingSoon && waitlist && (
            <Button asChild className="detail-cta">
              <a href="#launch-notice">
                <span>{dictionaries[language].layoutsNotifyMeAtLaunch}</span>
                <Bell size={18} aria-hidden="true" />
              </a>
            </Button>
          )}
          {!product.comingSoon && product.url && (
            <Button asChild className="detail-cta">
              <a
                href={product.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={fill(t("openInNewWindow"), product.name)}
              >
                <span>{t("openProduct")}</span>
                <External size={18} aria-hidden="true" />
              </a>
            </Button>
          )}
        </ProductExperience>
        <ProductWaitlist
          product={product}
          ar={language === "ar"}
          className="detail-waitlist"
        />
      </main>
    </>
  );
}

function LayoutPreviewBar({ layout }: { layout: ProductLayout }) {
  const { language } = useLanguage();
  const ar = language === "ar";
  const meta = PRODUCT_LAYOUT_META[layout];
  return (
    <div className="pl-preview-bar" role="status">
      <span>
        {dictionaries[ar ? "ar" : "en"].productProductIdPreviewingProductLayout}
        <b>{meta.name[ar ? "ar" : "en"]}</b>
        {dictionaries[ar ? "ar" : "en"].productProductIdVisitorsStillSeeThe}
      </span>
      <a href={typeof window === "undefined" ? "?" : window.location.pathname}>
        {dictionaries[ar ? "ar" : "en"].themePreviewEnd}
      </a>
    </div>
  );
}

function ProductMissing() {
  const { dir, t } = useLanguage();
  return (
    <main className="detail-page ea-workspace ea-dossier" dir={dir}>
      <div className="detail-missing">
        <h1>{t("missingTitle")}</h1>
        <p>{t("missingBody")}</p>
        <Button asChild variant="outline">
          <Link to="/">{t("backToLibrary")}</Link>
        </Button>
      </div>
    </main>
  );
}
