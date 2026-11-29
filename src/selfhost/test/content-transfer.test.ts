import { describe, expect, it } from "vitest";
import { checkContentFile, CONTENT_COLUMNS } from "../server/content-transfer";

const file = (extra: Record<string, unknown> = {}) => ({
  format: 1,
  source: "test",
  tables: { products: [{ id: "a", name: "A" }] },
  ...extra,
});

describe("content file check", () => {
  it("accepts a well-formed file", () => {
    expect(checkContentFile(file())).toBeNull();
    expect(
      checkContentFile(
        file({
          files: [
            {
              bucket: "library-assets",
              name: "products/a.jpg",
              content_type: "image/jpeg",
              data: "AAAA",
            },
          ],
        }),
      ),
    ).toBeNull();
  });

  it("refuses other formats, buckets, paths and types", () => {
    expect(checkContentFile({ format: 2, tables: {} })).toMatch(/format 1/);
    expect(checkContentFile(null)).toMatch(/format 1/);
    for (const f of [
      { bucket: "private", name: "a.png", content_type: "image/png", data: "" },
      {
        bucket: "library-assets",
        name: "../a.png",
        content_type: "image/png",
        data: "",
      },
      {
        bucket: "library-assets",
        name: "a/./b.png",
        content_type: "image/png",
        data: "",
      },
      {
        bucket: "library-assets",
        name: "a.svg",
        content_type: "image/svg+xml",
        data: "",
      },
      {
        bucket: "library-assets",
        name: "a.html",
        content_type: "text/html",
        data: "",
      },
    ])
      expect(checkContentFile(file({ files: [f] }))).not.toBeNull();
  });

  it("needs ids, objects and one settings row", () => {
    expect(
      checkContentFile(file({ tables: { products: [{ name: "x" }] } })),
    ).toMatch(/id/);
    expect(checkContentFile(file({ tables: { products: ["x"] } }))).toMatch(
      /objects/,
    );
    expect(
      checkContentFile(
        file({ tables: { site_settings: [{ id: true }, { id: true }] } }),
      ),
    ).toMatch(/one row/);
  });

  it("never carries private tables", () => {
    expect(Object.keys(CONTENT_COLUMNS).sort()).toEqual([
      "affiliates",
      "products",
      "site_settings",
      "testimonials",
    ]);
    for (const cols of Object.values(CONTENT_COLUMNS)) {
      expect(cols).toContain("id");
      expect(
        cols.some((c) => /password|token|secret|email$|user_id|owner/.test(c)),
      ).toBe(false);
    }
  });
});
