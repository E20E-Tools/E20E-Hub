import { it, expect } from "vitest";
import {
  fresh,
  goals,
  samples,
  scenario,
  evaluate,
  transfer,
  schema,
  readStudy,
  content,
} from "../lib/express";
const d = {
  ...fresh(),
  count: 41,
  cost: 41000,
  name: "Test",
  check: [2, 3, 4],
  extra: [1, 5],
  rate: 25,
};
it("preserves the original three shared ratings for every path", () => {
  for (const lang of [true, false]) {
    const c = content((a, b) => (lang ? a : b));
    for (const g of goals) {
      expect(c.questions(g)).toHaveLength(5);
      expect(c.questions(g).slice(0, 3)).toEqual(
        c.questions("general").slice(0, 3),
      );
      expect(transfer({ ...d, goal: g })).toEqual({
        count: 41,
        cost: 41000,
        rate: 25,
        name: "",
        check: [2, 3, 4],
        currency: "SAR",
      });
    }
  }
});
it("rounds applications down and excludes idle seats", () => {
  expect(scenario(d)).toEqual({ apps: 10, saving: 10000, after: 31000 });
  expect(
    evaluate({ ...d, licences: true, paid: 120, used: 100, price: 50 }),
  ).toMatchObject({ score: 60, unused: 1000, saving: 10000, complete: 100 });
  expect(scenario({ ...d, count: 1 }).saving).toBe(0);
  expect(scenario(d, 100).after).toBe(0);
});
it("supports samples, earlier files and validates imported studies", () => {
  samples.forEach((_, i) =>
    expect(schema.parse(fresh("cost", i)).sample).toBe(i),
  );
  expect(readStudy(transfer(d, true)).name).toBe("Test");
  expect(readStudy(JSON.parse(JSON.stringify(d)))).toEqual(d);
  for (const change of [
    { version: 3 },
    { used: 20, paid: 10, price: 20, licences: true },
    { check: [6, 1, 1] },
    { count: -1 },
    { cost: Infinity },
    { rate: 101 },
    { currency: "abc" },
  ])
    expect(() => readStudy({ ...d, ...change })).toThrow();
});
