import { describe, expect, it } from "vitest";
import {
  cases,
  experienceSchema,
  names,
  recommend,
  routes,
  captions,
} from "@/lib/experience";
import { normalizeDesignTheme } from "@/lib/design-themes";
import { journeyEventSchema, summarizeJourney } from "@/lib/journey.shared";
describe("Home experience", () => {
  it("accepts the default plans and rejects duplicate robots and unsafe types", () => {
    const value = {
      cases,
      routes,
      captions,
      order: [...names].reverse(),
      glow: 72,
      wire: "circuit",
    };
    expect(normalizeDesignTheme({ experience: value }).experience).toEqual(
      value,
    );
    expect(
      experienceSchema.safeParse({ ...value, order: Array(8).fill("Mimari") })
        .success,
    ).toBe(false);
    expect(
      experienceSchema.safeParse({
        cases: [{ title: ["س", "S"], tools: ["Marji", "Marji"] }],
      }).success,
    ).toBe(false);
    expect(experienceSchema.safeParse({ glow: 130 }).success).toBe(false);
  });
  it("gives distinct suggestions for different priorities, honouring admin routes", () => {
    expect(recommend(-1, -1, -1, [])).toEqual([]);
    expect(recommend(4, 0, 2, ["Marji", "Muhaki"])).toEqual([
      "Muhaki",
      "Marji",
      "Mizani",
    ]);
    expect(recommend(-1, 1, -1, ["Mimari"])[0]).toBe("Mimari");
    expect(
      recommend(-1, 0, -1, [], { routes: [["Manhaji", "Nouri"]] }),
    ).toEqual(["Manhaji", "Nouri"]);
    for (let role = 0; role < 6; role++)
      for (let goal = 0; goal < 6; goal++) {
        const r = recommend(role, goal, 0, ["Marji", "Marsadi"]);
        expect(new Set(r).size).toBe(r.length);
        expect(r.length).toBeLessThanOrEqual(3);
      }
  });
  it("only accepts bounded, non-identifying metric labels", () => {
    const e = {
      language: "ar",
      eventKey: "505a4355-0617-4073-a769-74a955070d66",
    };
    expect(
      journeyEventSchema.safeParse({ ...e, event: "home_launch_Marji" })
        .success,
    ).toBe(true);
    expect(
      journeyEventSchema.safeParse({ ...e, event: "home_goal_6" }).success,
    ).toBe(false);
    expect(
      journeyEventSchema.safeParse({ ...e, event: "home_view_visitor" })
        .success,
    ).toBe(false);
    expect(
      summarizeJourney([
        {
          day: "2026-12-01",
          language: "ar",
          event: "home_finished",
          count: 3,
          rating_sum: 0,
        },
      ]).totals.home_finished,
    ).toBe(3);
  });
});
