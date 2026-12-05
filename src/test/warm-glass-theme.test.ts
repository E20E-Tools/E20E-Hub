import { describe, expect, it } from "vitest";
import {
  DESIGN_THEMES,
  DESIGN_THEME_IDS,
  THEME_FONT_FAMILIES,
  defaultDesignTheme,
  normalizeDesignTheme,
} from "@/lib/design-themes";
import { dictionaries } from "@/lib/copy";
import { THEME_STAGES } from "@/themes/registry";
import { THEME_THUMBS } from "@/themes/thumbs";
import {
  categoryShares,
  donutArcs,
  summarize,
} from "@/themes/warm-glass/model";
import type { Product } from "@/lib/catalog";

const p = (over: Partial<Product>): Product =>
  ({
    id: "x",
    name: "X",
    category: "other",
    label: "",
    description: "",
    overview: "",
    features: [],
    url: "",
    keywords: "",
    ...over,
  }) as Product;

describe("warm-glass design", () => {
  it("is registered with bilingual meta, stage, thumb and no extra fonts", () => {
    expect(DESIGN_THEME_IDS).toContain("warm-glass");
    const meta = DESIGN_THEMES.find((t) => t.id === "warm-glass")!;
    expect(meta.dark).toBe(true);
    expect(meta.name.ar && meta.name.en).toBeTruthy();
    expect(meta.description.ar && meta.description.en).toBeTruthy();
    expect(THEME_STAGES["warm-glass"]).toBeDefined();
    expect(THEME_THUMBS["warm-glass"]).toBeTypeOf("function");
    expect(THEME_FONT_FAMILIES["warm-glass"]).toEqual([]);
  });

  it("keeps a saved choice and leaves the default on Classic", () => {
    expect(normalizeDesignTheme({ theme: "warm-glass" }).theme).toBe(
      "warm-glass",
    );
    expect(defaultDesignTheme.theme).toBe("classic");
  });

  it("has every stage string in both languages", () => {
    const keys = Object.keys(dictionaries.en).filter((k) => k.startsWith("wg"));
    expect(keys.length).toBeGreaterThan(5);
    for (const k of keys) {
      expect(dictionaries.ar[k as keyof typeof dictionaries.ar]).toBeTruthy();
    }
    expect(dictionaries.en.wgFeatureCount).toContain("%s");
    expect(dictionaries.ar.wgFeatureCount).toContain("%s");
  });

  it("summarizes the catalog for the KPI row", () => {
    const list = [
      p({ id: "a", category: "arch", features: ["1", "2"] }),
      p({ id: "b", category: "arch", comingSoon: true, features: ["1"] }),
      p({ id: "c", category: "data", features: [] }),
    ];
    expect(summarize(list)).toEqual({
      live: 2,
      soon: 1,
      categories: 2,
      features: 3,
    });
  });

  it("orders category shares largest first and they sum to one", () => {
    const shares = categoryShares([
      p({ category: "data" }),
      p({ category: "arch" }),
      p({ category: "arch" }),
    ]);
    expect(shares.map((s) => s.id)).toEqual(["arch", "data"]);
    expect(shares.reduce((n, s) => n + s.share, 0)).toBeCloseTo(1);
    expect(categoryShares([])).toEqual([]);
  });

  it("lays donut arcs end to end with a gap", () => {
    const arcs = donutArcs(
      [
        { id: "a", count: 1, share: 0.5 },
        { id: "b", count: 1, share: 0.5 },
      ],
      100,
      4,
    );
    expect(arcs).toEqual([
      { dash: 46, offset: -2 },
      { dash: 46, offset: -52 },
    ]);
  });
});
