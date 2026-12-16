import { extended } from "./transformation-schema";
import { commandSchema } from "./command-schema";
import { z } from "zod";
import { scenarios } from "./enterprise-lab";

const text = z.string().max(160),
  money = z.number().min(0).max(1e13);
const integer = (min: number, max: number) =>
  z.number().int().min(min).max(max);
const level = integer(1, 5);
export const currencies = [
  "SAR",
  "USD",
  "AED",
  "EGP",
  "QAR",
  "GBP",
  "EUR",
  "KWD",
  "BHD",
  "OMR",
  "JOD",
  "MAD",
  "TND",
  "INR",
  "CAD",
  "AUD",
  "JPY",
  "CHF",
  "CNY",
  "TRY",
] as const;
const taskSchema = z.object({
  title: text,
  owner: text,
  start: integer(1, 3650),
  days: integer(1, 3650),
  planned: money,
  actual: money,
  progress: integer(0, 100),
  after: integer(-1, 49),
});
export type Task = z.infer<typeof taskSchema>;
export const appSchema = z.object({
  business: level.optional(),
  technical: level.optional(),
  name: text.trim().min(1),
  cost: money,
  users: integer(0, 1e9),
  critical: z.boolean(),
  status: z.enum(["current", "legacy", "duplicate"]),
  goal: text,
  capability: text,
  process: text,
  data: text,
  tech: text,
  depends: text,
});
export type App = z.infer<typeof appSchema>;
export function dependencies(app: App) {
  return app.depends
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}
export const portfolioSchema = z
  .array(appSchema)
  .max(500)
  .refine((rows) => {
    const names = new Set(rows.map((a) => a.name));
    return (
      names.size === rows.length &&
      rows.reduce((sum, a) => sum + a.cost, 0) <= 1e13 &&
      rows.every(
        (a) =>
          !a.name.includes(";") &&
          dependencies(a).every((n) => names.has(n) && n !== a.name),
      )
    );
  });
const variant = z.object({
  name: text,
  rate: integer(0, 100),
  investment: money,
  ongoing: money,
  delay: integer(0, 12),
  targets: z.array(text).max(500).nullable(),
});
export const studySchema = z
  .object({
    version: z.literal(1),
    command: commandSchema.optional(),
    studio: extended(portfolioSchema).optional(),
    sample: integer(-1, 2).optional(),
    issued: z
      .string()
      .regex(/^(?:\d{4}-\d{2}-\d{2})?$/)
      .optional(),
    org: text,
    sector: text,
    author: text,
    reference: text,
    classification: text,
    currency: z.enum(currencies),
    roadmap: z
      .array(taskSchema)
      .max(50)
      .refine((a) => a.every((v, i) => v.after < i))
      .optional(),
    domain: z
      .array(z.array(money.max(1e12)).length(4))
      .length(8)
      .optional(),
    uncertainty: z
      .object({
        low: money,
        likely: money,
        high: money,
        delayChance: integer(0, 100),
        months: integer(0, 12),
        overrun: integer(0, 100),
        extra: integer(0, 200),
        spread: integer(0, 100),
        goal: money,
      })
      .optional(),
    evidence: text.optional(),
    problem: text.optional(),
    verified: z.boolean().optional(),
    count: integer(1, 1e9),
    cost: money,
    rows: portfolioSchema,
    years: z.union([z.literal(3), z.literal(5)]),
    growth: integer(0, 50),
    discount: integer(0, 50),
    inflation: integer(0, 50),
    plans: z.array(variant).min(1).max(6),
    pick: integer(0, 5),
    module: integer(0, 7),
    answers: z.array(z.array(integer(-1, 2)).length(3)).length(8),
    risks: z.array(z.object({ likelihood: level, impact: level })).length(7),
  })
  .refine(
    (s) =>
      s.pick < s.plans.length &&
      s.plans.every(
        (p) =>
          !p.targets ||
          (s.rows.length > 0 &&
            new Set(p.targets).size === p.targets.length &&
            p.targets.every((n) =>
              s.rows.some((a) => a.name === n && !a.critical),
            )),
      ),
  );
export type Study = z.infer<typeof studySchema>;
export type Plan = Study["plans"][number];
export function newStudy(example = 0): Study {
  const sample = scenarios[example] ?? scenarios[0]!;
  return {
    version: 1,
    org: "",
    sector: "",
    author: "",
    reference: "",
    classification: "",
    currency: "SAR",
    count: sample.apps,
    cost: sample.cost * sample.apps,
    rows: [],
    years: 3,
    growth: 0,
    discount: 5,
    inflation: 0,
    plans: [10, 25, 40].map((rate, k) => ({
      name: "",
      rate,
      investment: Math.round(sample.migration * [0.5, 1, 2][k]!),
      ongoing: 0,
      delay: 0,
      targets: null,
    })),
    pick: 1,
    module: 0,
    answers: Array.from({ length: 8 }, (_, k) =>
      k === 0 ? [...sample.scores] : [-1, -1, -1],
    ),
    risks: Array.from({ length: 7 }, () => ({ likelihood: 3, impact: 3 })),
  };
}
export function budget(s: Study) {
  return s.rows.length
    ? { count: s.rows.length, cost: s.rows.reduce((v, a) => v + a.cost, 0) }
    : { count: s.count, cost: s.cost };
}
export function evaluate(s: Study, p: Plan) {
  const { count, cost } = budget(s);
  const selected = s.rows.filter(
    (a) => !a.critical && p.targets?.includes(a.name),
  );
  const retired = p.targets
    ? selected.length
    : Math.floor((count * p.rate) / 100);
  const gross = p.targets
    ? selected.reduce((v, a) => v + a.cost, 0)
    : (cost * retired) / count;
  let baseline = 0,
    tco = p.investment,
    npv = -p.investment,
    payback: number | null = null;
  let cumulative = -p.investment;
  const flows = Array.from({ length: s.years }, (_, k) => {
    const factor = (1 + s.growth / 100) ** k;
    const benefit = gross * factor * (k ? 1 : 1 - p.delay / 12);
    const running = p.ongoing * (1 + s.inflation / 100) ** k;
    const cash = benefit - running;
    baseline += cost * factor;
    tco += cost * factor - cash;
    npv += cash / (1 + s.discount / 100) ** (k + 1);
    const delay = k ? 0 : p.delay;
    const monthly = (gross * factor - running) / 12;
    const balance = cumulative - (delay * running) / 12;
    if (payback === null && monthly > 0 && cumulative + cash >= 0 && delay < 12)
      payback = k * 12 + delay + Math.max(0, -balance / monthly);
    cumulative += cash;
    return { year: k + 1, benefit, running, cash, cumulative };
  });
  return {
    retired,
    remaining: count - retired,
    gross,
    baseline,
    tco,
    npv,
    payback,
    net: cumulative,
    roi: p.investment ? (100 * cumulative) / p.investment : null,
    avoided: flows.reduce(
      (v, f) => v + f.benefit - gross * (f.year === 1 ? 1 - p.delay / 12 : 1),
      0,
    ),
    flows,
  };
}
export function affected(rows: App[], roots: string[]) {
  const hit = new Set(roots);
  let changed = true;
  while (changed) {
    changed = false;
    for (const a of rows)
      if (!hit.has(a.name) && dependencies(a).some((n) => hit.has(n))) {
        hit.add(a.name);
        changed = true;
      }
  }
  return rows.filter((a) => hit.has(a.name));
}
export function review(rows: App[], a: App) {
  const duplicate =
    a.status === "duplicate" ||
    (!!a.process &&
      rows.some(
        (b) => b !== a && b.process.toLowerCase() === a.process.toLowerCase(),
      ));
  const userCost = a.users ? a.cost / a.users : null;
  const others = rows
    .filter((b) => b.users > 0)
    .map((b) => b.cost / b.users)
    .sort((x, y) => x - y);
  const mid = Math.floor(others.length / 2);
  const median = others.length
    ? (others[mid]! + others[Math.floor((others.length - 1) / 2)]!) / 2
    : 0;
  const high =
    a.cost > rows.reduce((v, b) => v + b.cost, 0) / rows.length &&
    (userCost === null || userCost > median);
  return { duplicate, high, userCost };
}
