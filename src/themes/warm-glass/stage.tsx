import { useMemo, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { useLanguage } from "@/lib/language";
import { fill } from "@/lib/copy";
import type { StageProps } from "../registry";
import { useStageMotion } from "../use-stage-motion";
import { categoryShares, donutArcs, summarize, WG_SERIES } from "./model";

const R = 46;
const C = 2 * Math.PI * R;

export default function WarmGlassStage({ products, settings }: StageProps) {
  const { t, dir } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const motion = useStageMotion(root);
  const list = useMemo(() => products.slice(0, 9), [products]);
  const kpi = useMemo(() => summarize(products), [products]);
  const shares = useMemo(() => categoryShares(products), [products]);
  const arcs = useMemo(() => donutArcs(shares, C), [shares]);
  const maxFeatures = Math.max(1, ...list.map((p) => p.features.length));
  const tiles = [
    { key: "wgKpiTools", value: kpi.live },
    { key: "wgKpiSoon", value: kpi.soon },
    { key: "wgKpiCategories", value: kpi.categories },
    { key: "wgKpiFeatures", value: kpi.features },
  ] as const;

  return (
    <div
      ref={root}
      className="wg-stage"
      dir={dir}
      data-motion={motion.animate ? "on" : "off"}
      data-paused={motion.animate && !motion.running ? "" : undefined}
    >
      <div className="wg-backdrop" aria-hidden="true">
        <i className="wg-blob wg-blob-a" />
        <i className="wg-blob wg-blob-b" />
        <i className="wg-blob wg-blob-c" />
        <i className="wg-ring" />
      </div>

      <header className="wg-head">
        <p className="wg-eyebrow">{t("wgEyebrow")}</p>
        <h1>{settings.displayTitle}</h1>
        {settings.tagline ? (
          <p className="wg-tagline">{settings.tagline}</p>
        ) : null}
      </header>

      <div className="wg-kpis">
        {tiles.map((tile) => (
          <div key={tile.key} className="wg-glass wg-kpi">
            <span className="wg-muted">{t(tile.key)}</span>
            <strong dir="ltr">{tile.value}</strong>
          </div>
        ))}
      </div>

      <div className="wg-main">
        <section
          className="wg-glass wg-panel wg-tools"
          aria-labelledby="wg-tools-title"
        >
          <div className="wg-panel-head">
            <h2 id="wg-tools-title">{t("wgToolsTitle")}</h2>
            <p className="wg-muted">{t("wgToolsHint")}</p>
          </div>
          <ul className="wg-tool-grid">
            {list.map((p) => (
              <li key={p.id}>
                <Link
                  to="/product/$productId"
                  params={{ productId: p.id }}
                  className="wg-tool"
                >
                  <span className="wg-tool-top">
                    <b dir="ltr">{p.name}</b>
                    <span
                      className="wg-pill"
                      data-soon={p.comingSoon ? "" : undefined}
                    >
                      {p.comingSoon ? t("stageSoon") : t("wgLive")}
                    </span>
                  </span>
                  <span className="wg-tool-label">{p.label}</span>
                  <span className="wg-tool-meter">
                    <span className="wg-bar" aria-hidden="true">
                      <i
                        style={{
                          inlineSize: `${(p.features.length / maxFeatures) * 100}%`,
                        }}
                      />
                    </span>
                    <small>
                      {fill(t("wgFeatureCount"), String(p.features.length))}
                    </small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="wg-glass wg-panel wg-mix"
          aria-labelledby="wg-mix-title"
        >
          <div className="wg-panel-head">
            <h2 id="wg-mix-title">{t("wgMixTitle")}</h2>
            <p className="wg-muted">{t("wgMixHint")}</p>
          </div>
          <div className="wg-donut">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r={R} className="wg-donut-track" />
              {shares.map((s, i) => (
                <circle
                  key={s.id}
                  cx="60"
                  cy="60"
                  r={R}
                  className="wg-donut-arc"
                  stroke={WG_SERIES[i % WG_SERIES.length]}
                  strokeDasharray={`${arcs[i]!.dash} ${C}`}
                  strokeDashoffset={arcs[i]!.offset}
                />
              ))}
            </svg>
            <span className="wg-donut-total">
              <strong dir="ltr">{products.length}</strong>
              <small>{t("stageAllTools")}</small>
            </span>
          </div>
          <ul className="wg-legend">
            {shares.map((s, i) => (
              <li key={s.id}>
                <i style={{ background: WG_SERIES[i % WG_SERIES.length] }} />
                <span>{settings.categories[s.id] ?? s.id}</span>
                <b dir="ltr">{s.count}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
