// @vitest-environment node
import { describe, expect, it } from "vitest";
import { docUrl, platformPage } from "../ui/docs-help";

describe("links to the guides", () => {
  it("uses the Arabic page where there is one, else the English one", () => {
    expect(docUrl("backup", true)).toBe(
      "https://e20e-tools.github.io/ea-hub-selfhost/docs/ar/backup/",
    );
    expect(docUrl("backup", false)).toBe(
      "https://e20e-tools.github.io/ea-hub-selfhost/docs/en/backup/",
    );
    expect(docUrl("single-sign-on", true)).toBe(
      "https://e20e-tools.github.io/ea-hub-selfhost/docs/en/single-sign-on/",
    );
    expect(docUrl("backup", true, "encryption")).toMatch(
      /\/ar\/backup\/#encryption$/,
    );
  });

  it("names the guide of the platform", () => {
    expect(platformPage("compose")).toBe("deploy-docker");
    expect(platformPage("kubernetes")).toBe("deploy-kubernetes");
    expect(platformPage("ecs")).toBe("deploy-aws-ecs-fargate");
    expect(platformPage(undefined)).toBe("deploy-docker");
  });

  it("has an Arabic page for every Arabic link", async () => {
    const { existsSync } = await import("node:fs");
    for (const page of [
      "install",
      "backup",
      "deploy-docker",
      "deploy-kubernetes",
      "updating",
      "troubleshooting",
    ] as const) {
      expect(docUrl(page, true)).toContain("/ar/");
      expect(existsSync(`docs/ar/${page}.md`)).toBe(true);
    }
  });
});
