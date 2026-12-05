import type { Product } from "@/lib/catalog";

export type WarmGlassSummary = {
  live: number;
  soon: number;
  categories: number;
  features: number;
};

/** Headline numbers for the KPI row, taken straight from the catalog. */
export function summarize(products: Product[]): WarmGlassSummary {
  return {
    live: products.filter((p) => !p.comingSoon).length,
    soon: products.filter((p) => p.comingSoon).length,
    categories: new Set(products.map((p) => p.category)).size,
    features: products.reduce((n, p) => n + p.features.length, 0),
  };
}

export type CategoryShare = { id: string; count: number; share: number };

/** Tools per category, largest first; ties keep catalog order. */
export function categoryShares(products: Product[]): CategoryShare[] {
  const counts = new Map<string, number>();
  for (const p of products)
    counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const total = products.length || 1;
  return [...counts.entries()]
    .map(([id, count]) => ({ id, count, share: count / total }))
    .sort((a, b) => b.count - a.count);
}

/** Donut arcs (stroke-dasharray / offset) for a circle of circumference `c`, with a gap between arcs. */
export function donutArcs(
  shares: readonly CategoryShare[],
  c: number,
  gap = 4,
): { dash: number; offset: number }[] {
  let at = 0;
  return shares.map((s) => {
    const len = s.share * c;
    const arc = {
      dash: Math.max(len - gap, 0.5),
      offset: -(at + gap / 2),
    };
    at += len;
    return arc;
  });
}

/** Accent per category slot, cycled; values are theme CSS variables. */
export const WG_SERIES = [
  "var(--wg-amber)",
  "var(--wg-lilac)",
  "var(--wg-sage)",
  "var(--wg-coral)",
  "var(--wg-honey)",
] as const;
