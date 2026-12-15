import { useSuspenseQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { ScanLine, CircleCheck } from "lucide-react";
import { WatchFilm } from "@/components/FilmStage";
import { useLanguage } from "@/lib/language";
import type { Product } from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog.functions";
import { storyFor } from "@/themes/legacy-to-digital/family-stories";
import { productGuide } from "@/lib/product-guide";
import LegacyDigitalStage from "@/themes/legacy-to-digital/stage";

export function ProductExperience({
  product,
  children,
  compact = false,
}: {
  product: Product;
  children?: ReactNode;
  compact?: boolean;
}) {
  const { language, dir, t } = useLanguage();
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const hydrated = useHydrated();
  const ar = language === "ar";
  const story = storyFor(product.id);
  const guide = productGuide(product.id, language);
  const summary = ar ? story?.ar : story?.en;

  return (
    <section className="family-experience" dir={dir} aria-label={product.label}>
      <header className="family-top">
        <div className="family-title">
          {!compact && (
            <h1>
              <bdi dir="ltr">{story?.name ?? product.name}</bdi>
            </h1>
          )}
          <span>{product.label}</span>
          <small data-soon={product.comingSoon || undefined}>
            {product.comingSoon
              ? t("comingSoonBadge")
              : t("inspectorAvailable")}
          </small>
        </div>
        <div className="family-actions">
          {children}
          {story && <WatchFilm key={story.name} name={story.name} ar={ar} />}
        </div>
      </header>
      {story ? (
        <div className="family-compare">
          {hydrated ? (
            <LegacyDigitalStage
              key={product.id}
              individual
              settings={data.settings}
              products={[product]}
            />
          ) : (
            <img src={"/family/" + story.name + ".webp"} alt="" />
          )}
        </div>
      ) : (
        <p className="family-brief">
          {product.description || product.overview}
        </p>
      )}
      {summary && !compact && (
        <dl className="family-summary">
          <div>
            <dt>
              <ScanLine size={20} aria-hidden />
              {ar ? "دور التطبيق" : "What it does"}
            </dt>
            <dd>{summary.role}</dd>
          </div>
          <div>
            <dt>
              <CircleCheck size={20} aria-hidden />
              {ar ? "الفائدة لك" : "How it helps"}
            </dt>
            <dd>{summary.benefit}</dd>
          </div>
        </dl>
      )}
      {guide && !compact && (
        <figure className="family-example">
          <figcaption>
            <h2>{ar ? "مثال عملي" : "Example in practice"}</h2>
            <p>{guide.example}</p>
            <small>
              {ar ? "لقطة من الفيديو التعريفي" : "Frame from the product film"}
            </small>
          </figcaption>
          <img
            src={guide.image}
            width={960}
            height={540}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </figure>
      )}
    </section>
  );
}
