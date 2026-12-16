import { it, expect } from "vitest";
import { forecast, allocation, insights, debt } from "../lib/command";
import { initial } from "../lib/command-schema";
import { csv, parseCSV, convert, mapping } from "../lib/lab-map";
import { studySchema, newStudy, evaluate } from "../lib/lab-study";
import { sampleRows } from "../lib/lab-files";
import { redact, decision } from "../lib/muhaki";
const t = (_: string, b: string) => b;
it("matches base flows and delays benefits without counting budget cuts as savings", () => {
  const s = newStudy(),
    c = initial();
  c.horizon = s.years;
  c.cut = 50;
  expect(forecast(s, c).at(-1)!.net).toBeCloseTo(
    evaluate(s, s.plans[s.pick]!).net,
  );
  c.delay = 3;
  expect(forecast(s, c).at(-1)!.net).toBe(0);
  c.delay = 0;
  c.cloud = 20;
  c.ai = 50;
  s.plans[s.pick]!.rate = 0;
  expect(forecast(s, c)[0]!.spent).toBeCloseTo(
    s.cost * 0.4 + s.plans[s.pick]!.investment,
  );
});
it("compares replacement with keeping through horizon", () => {
  const c = initial();
  Object.assign(c, {
    maintenance: 100,
    rise: 0,
    run: 40,
    replacement: 90,
    horizon: 2,
  });
  expect(debt(c)).toEqual([170, 230, 200]);
});
it("honours minima, caps, weights and impossible budgets", () => {
  const c = initial();
  c.ceiling = 100;
  c.strategy = 0;
  Object.assign(c.funds[0]!, { min: 10, max: 90, roi: 20, risk: 5 });
  Object.assign(c.funds[1]!, { min: 20, max: 70, roi: 10, risk: 70 });
  expect(allocation(c)?.amounts).toEqual([80, 20, 0, 0, 0]);
  c.strategy = 1;
  expect(allocation(c)?.amounts).toEqual([30, 70, 0, 0, 0]);
  c.ceiling = 25;
  expect(allocation(c)).toBeNull();
});
it("maps CSV with quotes and Arabic headings and rejects duplicate applications", () => {
  const rows = sampleRows.map((x) => ({ ...x, goal: 'A,"B"' }));
  const raw = parseCSV(csv(rows));
  expect(convert(raw, mapping(raw[0]!))).toEqual(rows);
  const data = parseCSV("التكلفة السنوية,اسم التطبيق\n١٢٣,Demo");
  expect(convert(data, mapping(data[0]!))[0]!.cost).toBe(123);
  expect(() => convert([...data, data[1]!], mapping(data[0]!))).toThrow();
});
it("restores old studies, masks free text across nine reports and bounds inputs", () => {
  const s = newStudy();
  expect(studySchema.parse(s)).toEqual(s);
  const c = initial();
  s.command = c;
  c.client = c.branch = c.signature = c.checks[0]!.owner = c.source = "SECRET";
  c.uses = [{ name: "SECRET", value: 4, ease: 50, cost: 2 }];
  c.log = [{ period: "SECRET", goal: [1, 2, 3, 4], actual: [0, 1, 2, 3] }];
  const masked = studySchema.parse(redact(s)),
    m = insights(masked, t, decision(masked, t, false));
  expect(m.packs.length).toBe(9);
  expect(JSON.stringify(m.packs)).not.toContain("SECRET");
  expect(m.benefits.rows[1]![4]).toBe("-1");
  c.horizon = 11;
  expect(studySchema.safeParse(s).success).toBe(false);
});
