import { expect, it } from "vitest";
import { readiness, outlook, readAmount } from "../lib/enterprise-lab";
it("parses regional digits, grouping and decimal costs", () => {
  expect(readAmount("١٬٢٠٠٬٠٠٠٫٥٠")).toBe(1200000.5);
  expect(readAmount("۱۲۳", true)).toBe(123);
  expect(readAmount("0")).toBe(0);
  for (const raw of ["", "-8", "1e6", "12,34", "0.001", "Infinity"])
    expect(readAmount(raw)).toBeNull();
  for (const raw of ["0", "3.5", "-1"])
    expect(readAmount(raw, true)).toBeNull();
});
it("keeps the full average precision until the final calculation", () => {
  expect(outlook(3, 100 / 3, 10.25, 100).net).toBe(89.75);
  expect(outlook(120, 1200000 / 120, 20_000, 20)).toEqual({
    retired: 24,
    remaining: 96,
    annual: 240000,
    net: 220000,
  });
});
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
