import { useState } from "react";
import { useFeature } from "@/lib/use-feature";
import {
  productGuide,
  productTaskLabels,
  type ProductTask,
} from "@/lib/product-guide";
import { ProductArt } from "./product-art";
import { storyFor } from "@/themes/legacy-to-digital/family-stories";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Bell,
  Check,
  Clock3,
} from "lucide-react";
import { useLanguage } from "@/lib/language";
import type { Product } from "@/lib/catalog";
import { CompareTray, ProductToolsActions } from "@/components/product-tools";
import { useThemeArt } from "@/themes/use-theme-art";
import { useDirection } from "./directions";
import { dictionaries } from "@/lib/copy";

function downloadCard(p: Product, ar: boolean) {
  const availability = p.comingSoon
    ? dictionaries[ar ? "ar" : "en"].catalogWorkbenchInDevelopment
    : dictionaries[ar ? "ar" : "en"].aboutAvailable;
  const lines = [
    p.name,
    p.label + " · " + availability,
    p.version || "",
    "",
    p.overview || p.description,
    "",
    ...p.features.map((f) => "• " + f),
    "",
    new URL("/product/" + encodeURIComponent(p.id), location.origin).href,
  ];
  const file = new Blob(["\uFEFF", lines.join("\n")], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = p.id + "-brief.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function CatalogWorkbench({ products }: { products: Product[] }) {
  const { language, t } = useLanguage();
  const ar = language === "ar";
  const art = useThemeArt();
  const design = useDirection();
  const waitlist = useFeature("waitlist");
  const [task, setTask] = useState<ProductTask | "all">("all");
  const entries = products.map((product) => ({
    product,
    guide: productGuide(product.id, language),
  }));
  const tasks = (Object.keys(productTaskLabels) as ProductTask[]).filter(
    (key) => entries.some(({ guide }) => guide?.task === key),
  );
  const visible = entries.filter(
    ({ guide }) => task === "all" || guide?.task === task,
  );
  return (
    <section
      className="nx-catalog"
      id="catalog"
      aria-label={dictionaries[ar ? "ar" : "en"].aboutOfferLibrary}
    >
      <CompareTray />
      {tasks.length > 0 && (
        <div
          className="catalog-tasks"
          role="group"
          aria-label={ar ? "اختر حسب المهمة" : "Filter by task"}
        >
          <span>{ar ? "اختر حسب المهمة" : "Filter by task"}</span>
          <div>
            <button
              type="button"
              aria-pressed={task === "all"}
              onClick={() => setTask("all")}
            >
              {ar ? "الكل" : "All"}
            </button>
            {tasks.map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={task === key}
                onClick={() => setTask(key)}
              >
                {productTaskLabels[key][language]}
              </button>
            ))}
          </div>
          <p className="sr-only" role="status">
            {visible.length} {ar ? "نتائج" : "results"}
          </p>
        </div>
      )}
      {visible.length ? (
        <div className="nx-card-grid" dir="ltr" data-layout={design}>
          {visible.map(({ product, guide }) => {
            const story = storyFor(product.id);
            const url = "/product/" + encodeURIComponent(product.id);
            const notify = product.comingSoon && waitlist;
            const launch = !product.comingSoon && Boolean(product.url);
            const action = notify
              ? dictionaries[language].layoutsNotifyMeAtLaunch
              : launch
                ? t("openProduct")
                : t("details");
            const fileLabel =
              dictionaries[ar ? "ar" : "en"].catalogWorkbenchDownloadBriefFor +
              product.name;
            const full = art.image(product);
            const image =
              full === product.image && product.imageThumb
                ? product.imageThumb
                : full;
            return (
              <article
                className="nx-product-card"
                dir={ar ? "rtl" : "ltr"}
                key={product.id}
                id={"catalog-" + product.id}
                aria-labelledby={"catalog-name-" + product.id}
              >
                <div className="nx-card-visual">
                  {story ? (
                    <a
                      className="family-art-link"
                      href={url}
                      aria-label={(ar ? "استكشف " : "Explore ") + story.name}
                    >
                      <ProductArt story={story} />
                    </a>
                  ) : (
                    image && (
                      <img
                        src={image}
                        alt={product.imageAlt}
                        width={1280}
                        height={832}
                        loading="lazy"
                        decoding="async"
                      />
                    )
                  )}
                  <span
                    className="nx-card-state"
                    data-available={!product.comingSoon}
                  >
                    {product.comingSoon ? (
                      <Clock3 size={13} aria-hidden="true" />
                    ) : (
                      <Check size={13} aria-hidden="true" />
                    )}
                    {product.comingSoon
                      ? t("comingSoonBadge")
                      : dictionaries[ar ? "ar" : "en"].roadmapStatAvailable}
                  </span>
                </div>
                <div className="nx-card-copy">
                  <p className="nx-card-domain">{product.label}</p>
                  <h2 id={"catalog-name-" + product.id}>
                    {product.id==="muhaki"&&<img alt="" src="/family/Muhaki.svg" style={{display:"inline-block",width:"1.12em",height:"1.12em",verticalAlign:"middle",marginInlineEnd:7}}/>}
                    <bdi dir="auto">{product.name}</bdi>
                  </h2>
                  <p className="nx-card-description">
                    {guide?.outcome || product.description}
                  </p>
                  {(launch || notify) && (
                    <a
                      className="nx-card-details"
                      href={url}
                      aria-label={t("details") + " · " + product.name}
                    >
                      {t("details")}
                    </a>
                  )}
                </div>
                <div className="nx-card-actions">
                  <a
                    className="nx-card-open"
                    href={
                      notify
                        ? url + "#launch-notice"
                        : launch
                          ? product.url
                          : url
                    }
                    target={launch ? "_blank" : undefined}
                    rel={launch ? "noopener noreferrer" : undefined}
                    aria-label={action + " · " + product.name}
                  >
                    {action}{" "}
                    {notify ? (
                      <Bell size={16} aria-hidden="true" />
                    ) : (
                      <ArrowUpRight size={16} aria-hidden="true" />
                    )}
                  </a>
                  <div className="nx-card-tools">
                    <ProductToolsActions product={product} compact />
                    <button
                      className="nx-card-download"
                      type="button"
                      aria-label={fileLabel}
                      title={fileLabel}
                      onClick={() => downloadCard(product, ar)}
                    >
                      <ArrowDownToLine size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="s-empty" role="status">
          {t("noResultsTitle")}
        </p>
      )}
    </section>
  );
}
