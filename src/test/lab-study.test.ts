import { it, expect } from "vitest";
import {
  newStudy,
  evaluate,
  affected,
  studySchema,
  portfolioSchema,
  review,
} from "../lib/lab-study";
import { sampleRows } from "../lib/lab-files";
it("compares a 25 percent reduction over three years without double counting investment", () => {
  const s = { ...newStudy(), count: 120, cost: 1200000, discount: 0 };
  const a = evaluate(s, { ...s.plans[1]!, investment: 150000 });
  expect(a).toMatchObject({
    net: 750000,
    baseline: 3600000,
    tco: 2850000,
    npv: 750000,
    roi: 500,
    payback: 6,
    retired: 30,
    avoided: 0,
  });
});
it("models lag, inflation, growth and discount separately", () => {
  const s = {
    ...newStudy(),
    count: 10,
    cost: 1000,
    growth: 10,
    discount: 10,
    inflation: 10,
  };
  const a = evaluate(s, {
    ...s.plans[0]!,
    investment: 50,
    ongoing: 10,
    delay: 6,
  });
  expect(a.flows[0]!.cash).toBe(40);
  expect(a.flows[1]!.cash).toBeCloseTo(99);
  expect(a.npv).toBeCloseTo(40 / 1.1 + 99 / 1.21 + 108.9 / 1.331 - 50);
  expect(a.payback).toBeCloseTo(12 + 120 / 99);
  expect(a.avoided).toBeCloseTo(31);
});
it("tracks dependency chains and excludes critical targets", () => {
  const s = { ...newStudy(), rows: sampleRows };
  expect(studySchema.safeParse(s).success).toBe(true);
  expect(affected(sampleRows, ["CRM"])).toHaveLength(4);
  expect(evaluate(s, { ...s.plans[0]!, targets: ["ERP", "CRM"] }).gross).toBe(
    150000,
  );
  s.plans[0]!.targets = ["ERP"];
  expect(studySchema.safeParse(s).success).toBe(false);
  expect(portfolioSchema.safeParse([sampleRows[0]]).success).toBe(false);
  expect(review(sampleRows, sampleRows[3]!).duplicate).toBe(true);
});
it("does not invent returns with zero investment", () => {
  const s = newStudy();
  const a = evaluate(s, { ...s.plans[0]!, rate: 0, investment: 0 });
  expect(a.roi).toBeNull();
  expect(a.payback).toBeNull();
});
