// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogLookup } from "../server/compile";
import type { QuerySpec } from "../supabase-js/spec";

const asRole = vi.fn();
vi.mock("../server/db", () => ({
  asRole: (...args: unknown[]) => asRole(...args),
}));

const { executeSpec } = await import("../server/execute");

const lookup: CatalogLookup = {
  table: async (_s, name) =>
    name === "chats"
      ? {
          schema: "public",
          name,
          columns: new Map([
            ["id", "uuid"],
            ["status", "text"],
          ]),
          primaryKey: ["id"],
        }
      : undefined,
  relations: async () => [],
  functions: async () => [],
};
const ANON = { role: "anon" as const, claims: { role: "anon" } };
/** What /api/selfhost/rest does with the request body: only the schema is forced. */
const run = (spec: Record<string, unknown>) =>
  executeSpec(
    { ...spec, schema: "public" } as unknown as QuerySpec,
    ANON,
    lookup,
  );
const select = { action: "select", table: "chats", filters: [], order: [] };

describe("executeSpec with a malformed spec", () => {
  beforeEach(() => {
    asRole.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it.each([
    ["no filters and no order", { action: "select", table: "chats" }],
    ["filters that are not a list", { ...select, filters: "x" }],
    ["a null filter", { ...select, filters: [null] }],
    ["an empty filter", { ...select, filters: [{}] }],
    [
      "a filter whose column is not a string",
      { ...select, filters: [{ kind: "op", column: 5, op: "eq", value: 1 }] },
    ],
    [
      "a raw filter whose operator is not a string",
      {
        ...select,
        filters: [{ kind: "raw", column: "id", operator: 5, value: "1" }],
      },
    ],
    ["an order that is not a list", { ...select, order: 5 }],
    ["a null order", { ...select, order: [null] }],
    ["columns that are not a string", { ...select, columns: 7 }],
    ["a table that is not a string", { ...select, table: 123 }],
    [
      "a null row to insert",
      {
        action: "insert",
        table: "chats",
        values: [null],
        filters: [],
        order: [],
      },
    ],
    ["an rpc name that is not a string", { action: "rpc", fn: { a: 1 } }],
  ])(
    "answers 400 for %s, without a database call or an error log",
    async (_name, spec) => {
      const result = await run(spec);
      expect(result.data).toBeNull();
      expect(result.status).toBe(400);
      expect(result.error?.code).toBe("PGRST100");
      expect(asRole).not.toHaveBeenCalled();
      expect(console.error).not.toHaveBeenCalled();
    },
  );

  it("still reports a failed catalog lookup as 503, even when it is a TypeError", async () => {
    const broken: CatalogLookup = {
      ...lookup,
      table: async () => {
        throw new TypeError("Invalid URL");
      },
    };
    const result = await executeSpec(
      { ...select, schema: "public" } as unknown as QuerySpec,
      ANON,
      broken,
    );
    expect(result.status).toBe(503);
    expect(result.error?.code).toBe("SELFHOST_DB");
    expect(console.error).toHaveBeenCalled();
  });

  it("still reports a failure inside the database as 503", async () => {
    asRole.mockRejectedValue(new TypeError("socket closed"));
    const result = await run(select);
    expect(result.status).toBe(503);
    expect(result.error?.code).toBe("SELFHOST_DB");
    expect(console.error).toHaveBeenCalled();
  });
});
