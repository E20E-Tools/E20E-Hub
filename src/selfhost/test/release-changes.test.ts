import { describe, expect, it } from "vitest";
import { releaseChanges } from "../server/ops";

const NOTES = `## Install or upgrade

- Image: \`ghcr.io/e20e-tools/ea-hub-selfhost:1.6.19\`

## What's Changed
* Restore an uploaded backup as rows only (security review L1) by @e20etools in https://github.com/E20E-Tools/ea-hub-selfhost/pull/162
* docs: rebuild the guide by @e20etools in https://github.com/E20E-Tools/ea-hub-selfhost/pull/163
* Release v1.6.19 by @e20etools in https://github.com/E20E-Tools/ea-hub-selfhost/pull/164

**Full Changelog**: https://github.com/E20E-Tools/ea-hub-selfhost/compare/v1.6.18...v1.6.19`;

describe("releaseChanges", () => {
  it("keeps the pull request titles of the generated notes, not the release bump", () => {
    expect(releaseChanges(NOTES)).toEqual([
      "Restore an uploaded backup as rows only (security review L1)",
      "docs: rebuild the guide",
    ]);
  });

  it("returns plain, short text and at most 8 lines", () => {
    const many = Array.from(
      { length: 12 },
      (_, i) => `* Change ${i}\u0007 by @x in https://e/${i}`,
    ).join("\n");
    const out = releaseChanges(
      `## What's Changed\n${many}\n* ${"x".repeat(300)}`,
    );
    expect(out).toHaveLength(8);
    expect(out[0]).toBe("Change 0");
    expect(
      releaseChanges(`## What's Changed\n* ${"y".repeat(300)}`)[0],
    ).toHaveLength(160);
  });

  it("is empty without notes", () => {
    expect(releaseChanges(undefined)).toEqual([]);
    expect(releaseChanges("no list here")).toEqual([]);
  });
});
