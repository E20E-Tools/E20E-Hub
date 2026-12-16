import { it, expect } from "vitest";
import { newStudy, studySchema, evaluate } from "../lib/lab-study";
import { sampleRows } from "../lib/lab-files";
import {
  simulate,
  decision,
  schedule,
  actionPlan,
  redact,
  time,
  guarded,
  range,
  specialist,
} from "../lib/muhaki";
import { intent } from "../lib/lab-advisor";
import { seal, unseal } from "../lib/lab-vault";
const t = (a: string, b: string) => b;
it("retains old JSON and rejects incorrect passwords and tampering", { timeout: 30000 }, async () => {
  const s = newStudy();
  s.org = "PrivateExample";
  expect(await unseal(JSON.stringify(s), "")).toEqual(s);
  const lock = await seal(s, "test-muhaki-3");
  expect(lock).not.toContain(s.org);
  expect(await unseal(lock, "test-muhaki-3")).toEqual(s);
  await expect(unseal(lock, "wrong")).rejects.toThrow();
  const changed = JSON.parse(lock);
  changed.data = (changed.data[0] === "a" ? "b" : "a") + changed.data.slice(1);
  await expect(
    unseal(JSON.stringify(changed), "test-muhaki-3"),
  ).rejects.toThrow();
});
it("covers every TIME quadrant and prevents recommendations affecting critical paths", () => {
  const s = newStudy();
  s.rows = sampleRows;
  s.org = "SensitiveName";
  s.plans[1]!.targets = ["CRM"];
  expect([
    time({ ...sampleRows[0]!, technical: 4, business: 5 }),
    time({ ...sampleRows[0]!, technical: 4, business: 1 }),
    time({ ...sampleRows[0]!, technical: 1, business: 5 }),
    time({ ...sampleRows[0]!, technical: 1, business: 1 }),
  ]).toEqual([0, 1, 2, 3]);
  expect(guarded(s.rows, s.rows[1]!)).toBe(true);
  const safe = studySchema.parse(redact(s));
  expect(JSON.stringify(safe)).not.toMatch(/CRM|SensitiveName|Legacy BI/);
  expect(evaluate(safe, safe.plans[1]!)).toEqual(evaluate(s, s.plans[1]!));
  expect(decision(safe, t, false).a.blocking.length).toBe(1);
});
it("uses reproducible samples and collapses deterministic bounds", () => {
  const s = newStudy();
  expect(simulate(s)).toEqual(simulate(s));
  const p = s.plans[1]!,
    n = p.investment;
  s.uncertainty = {
    ...range(s),
    low: n,
    likely: n,
    high: n,
    delayChance: 0,
    overrun: 0,
    spread: 0,
  };
  expect(simulate(s)!.median).toBe(evaluate(s, p).net);
  s.uncertainty.low = n + 1;
  expect(simulate(s)).toBeNull();
});
it("moves dependent tasks and rejects a forward reference", () => {
  const s = newStudy(),
    r = actionPlan(s, t);
  r[0]!.days = 45;
  expect(schedule(r)[2]!.start).toBe(76);
  r[0]!.after = 2;
  expect(studySchema.safeParse({ ...s, roadmap: r }).success).toBe(false);
});
it("calculates distinct domain outputs", () => {
  const s = newStudy();
  s.domain = Array.from({ length: 8 }, () => [20, 5, 10, 2]);
  s.count = 20;
  s.cost = 2000;
  expect(
    s.domain.map((_, i) => specialist({ ...s, module: i }, t).result),
  ).toEqual([
    1484,
    -152,
    73,
    28,
    -148,
    -10,
    (20 * 5 - 10) * 12 * 3 - 2,
    ((20 * 5) / 100 - 10) * 3 - 2,
  ]);
});
it("routes bilingual questions and rejects unrelated ones", () => {
  expect(intent("أفضل سيناريو")).toBe(0);
  expect(intent("ROI")).toBe(5);
  expect(intent("تقليل الإنفاق")).toBe(1);
  expect(intent("weather forecast")).toBe(-1);
});
