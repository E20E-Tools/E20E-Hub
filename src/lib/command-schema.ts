import { z } from "zod";
const cash = z.number().min(0).max(1e13),
  pct = z.number().min(0).max(100),
  text = z.string().max(140);
export const commandSchema = z.object({
  client: text,
  branch: text,
  signature: text,
  edition: text,
  colour: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  horizon: z.number().int().min(1).max(10),
  delay: z.number().int().min(0).max(10),
  cut: pct,
  cloud: pct,
  ai: pct,
  acquired: cash,
  countries: z.number().int().min(0).max(200),
  unit: cash,
  maintenance: cash,
  support: cash,
  lock: cash,
  skills: cash,
  rise: pct,
  replacement: cash,
  run: cash,
  ceiling: cash,
  strategy: z.number().int().min(0).max(2),
  funds: z
    .array(
      z.object({ min: cash, max: cash, roi: pct, risk: pct, maturity: pct }),
    )
    .length(5),
  formula: z
    .object({
      label: text,
      left: z.number().int().min(0).max(7),
      right: z.number().int().min(0).max(7),
      op: z.number().int().min(0).max(4),
    })
    .optional(),
  weights: z.array(pct).length(3),
  readiness: z.array(z.number().int().min(-1).max(5)).length(6),
  uses: z
    .array(z.object({ name: text, value: cash, cost: cash, ease: pct }))
    .max(20),
  revenue: cash,
  workers: cash,
  automation: pct,
  hosting: pct,
  source: text,
  country: text,
  size: text,
  refs: z.array(cash.nullable()).length(5),
  checks: z
    .array(
      z.object({
        version: text,
        score: z.array(z.number().int().min(-1).max(2)).length(3),
        evidence: text,
        owner: text,
        due: text,
      }),
    )
    .length(10),
  log: z
    .array(
      z.object({
        period: text,
        goal: z.array(cash).length(4),
        actual: z.array(cash).length(4),
      }),
    )
    .max(120),
});
export type Settings = z.infer<typeof commandSchema>;
export function initial(): Settings {
  return {
    client: "",
    branch: "",
    signature: "",
    edition: "1",
    colour: "#075446",
    horizon: 5,
    delay: 0,
    cut: 0,
    cloud: 0,
    ai: 0,
    acquired: 0,
    countries: 0,
    unit: 0,
    maintenance: 0,
    support: 0,
    lock: 0,
    skills: 0,
    rise: 5,
    replacement: 0,
    run: 0,
    ceiling: 0,
    strategy: 2,
    funds: Array.from({ length: 5 }, () => ({
      min: 0,
      max: 0,
      roi: 0,
      risk: 0,
      maturity: 0,
    })),
    weights: [40, 35, 25],
    readiness: Array(6).fill(-1),
    uses: [],
    revenue: 0,
    workers: 0,
    automation: 0,
    hosting: 0,
    source: "",
    country: "",
    size: "",
    refs: Array(5).fill(null),
    checks: Array.from({ length: 10 }, () => ({
      version: "",
      score: [-1, -1, -1],
      evidence: "",
      owner: "",
      due: "",
    })),
    log: [],
  };
}
