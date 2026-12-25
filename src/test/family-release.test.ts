// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

it("ships the eight-tool film with matching Arabic and English cues", () => {
  const ar = read("public/films/E20E.Tools.ar.vtt");
  const en = read("public/films/E20E.Tools.en.vtt");
  const cues = (vtt: string) => vtt.split(/\r?\n/).filter(line => line.includes("-->"));
  expect(cues(ar)).toEqual(cues(en));
  expect(cues(ar).length).toBeGreaterThan(0);
  expect(ar).toContain("ثماني أدوات");
  expect(ar).toContain("أنا محاكي");
  expect(read("src/components/FilmStage.tsx")).toContain('srcLang="ar"');
});

it("keeps the command center mounted on the admin dashboard", () => {
  expect(read("src/components/admin/dashboard.tsx")).toContain("<CommandCenter");
  expect(read("src/components/admin/command-report.tsx")).toContain("cc-report");
});
