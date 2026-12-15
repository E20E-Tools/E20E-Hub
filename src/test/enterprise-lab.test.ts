import { expect, it } from "vitest";
import { readiness, outlook } from "../lib/enterprise-lab";
it("keeps ties and excludes completed work", () => {
  expect(readiness([0, 1, 0])).toEqual({ score: 17, priorities: [0, 2] });
  expect(readiness([2, 2, 2])).toEqual({ score: 100, priorities: [] });
});
it("counts only whole apps and charges migration once", () => {
  expect(outlook(50, 48000, 260000, 5)).toEqual({
    retired: 2,
    remaining: 48,
    annual: 96000,
    net: -164000,
  });
  expect(outlook(80, 24000, 95000, 0).net).toBe(0);
});
