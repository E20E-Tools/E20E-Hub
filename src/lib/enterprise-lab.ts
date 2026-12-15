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

export function outlook(
  apps: number,
  cost: number,
  migration: number,
  percent: number,
) {
  const retired = Math.floor((apps * percent) / 100);
  const annual = retired * cost;
  return {
    retired,
    remaining: apps - retired,
    annual,
    net: retired ? annual - migration : 0,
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
