export const scenarios = [
  {
    name: ["جامعة", "University"],
    apps: 80,
    cost: 24000,
    migration: 95000,
    scores: [2, 1, 0],
  },
  {
    name: ["مستشفى", "Hospital"],
    apps: 50,
    cost: 48000,
    migration: 260000,
    scores: [1, 0, 2],
  },
  {
    name: ["بنك", "Bank"],
    apps: 140,
    cost: 60000,
    migration: 1100000,
    scores: [1, 2, 2],
  },
] as const;

export function readAmount(raw: string, count = false) {
  const value = raw
    .trim()
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/٬/g, ",")
    .replace(/٫/g, ".");
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value)) return null;
  const n = Number(value.replace(/,/g, ""));
  if (count) return !value.includes(".") && n >= 1 && n <= 999999999 ? n : null;
  return n < 1e13 ? n : null;
}

export function outlook(
  apps: number,
  cost: number,
  migration: number,
  percent: number,
) {
  const retired = Math.floor((apps * percent) / 100);
  const annual = Math.round(retired * cost * 100) / 100;
  return {
    retired,
    remaining: apps - retired,
    annual,
    net: retired ? Math.round((annual - migration) * 100) / 100 : 0,
  };
}

export function readiness(scores: readonly number[]) {
  const lowest = Math.min(...scores);
  return {
    score: Math.round(
      (100 * scores.reduce((sum, n) => sum + n, 0)) / (2 * scores.length),
    ),
    priorities: scores.flatMap((n, i) => (n === lowest && n < 2 ? [i] : [])),
  };
}
