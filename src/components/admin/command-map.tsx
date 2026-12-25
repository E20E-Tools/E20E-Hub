import { adminAr } from "@/lib/admin-workspace-copy";
import world from "world-atlas/countries-110m.json";
import { feature } from "topojson-client";
import { numericToAlpha2 } from "i18n-iso-countries";
import type { Topology, GeometryCollection } from "topojson-specification";
import { useState } from "react";
import type { T } from "./command-model";
const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
const areas = feature(topo, topo.objects.countries).features.flatMap((f) => {
  const g = f.geometry;
  const rings =
    g.type === "Polygon"
      ? g.coordinates
      : g.type === "MultiPolygon"
        ? g.coordinates.flat()
        : [];
  const code = numericToAlpha2(String(f.id));
  return code && rings.length
    ? [
        {
          code,
          d: rings
            .map(
              (r) =>
                "M" +
                r.map(([x, y]) => x! + 180 + "," + (90 - y!)).join("L") +
                "Z",
            )
            .join(""),
        },
      ]
    : [];
});
export default function Geo({ rows, t }: { rows: [string, number][]; t: T }) {
  const [active, set] = useState("");
  const data = new Map(rows),
    max = Math.max(1, ...data.values());
  const display = new Intl.DisplayNames([t("ar", "en")], { type: "region" });
  const region = (code: string) =>
    code === "--" ? t(adminAr.Unknown, "Unknown") : display.of(code);
  return (
    <div>
      <svg
        viewBox="0 0 360 180"
        role="img"
        aria-label={t(adminAr.Traffic_by_country, "Traffic by country")}
      >
        {areas.map(({ code, d }) => (
          <path
            key={code}
            d={d}
            onPointerEnter={() => set(code)}
            onClick={() => set(code)}
            stroke="var(--console-card)"
            strokeWidth=".28"
            fill={
              code === active
                ? "#e6b754"
                : data.has(code)
                  ? "#009b80"
                  : "var(--console-line)"
            }
            opacity={
              code === active || !data.has(code)
                ? 1
                : 0.3 + (0.7 * (data.get(code) ?? 0)) / max
            }
          >
            <title>
              {region(code)} · {data.get(code) ?? 0}
            </title>
          </path>
        ))}
      </svg>
      <output>
        {active
          ? region(active) + " · " + (data.get(active) ?? 0)
          : t(adminAr.Select_a_country, "Select a country")}
      </output>
      <div className="cc-tools">
        {rows.map(([code, n]) => (
          <button key={code} onClick={() => set(code)}>
            {region(code)} · {n}
          </button>
        ))}
      </div>
    </div>
  );
}
