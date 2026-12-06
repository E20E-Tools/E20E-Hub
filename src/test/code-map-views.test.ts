import { describe, expect, it } from "vitest";
import { adminDictionaries } from "@/lib/admin-copy";
import {
  LINK_DYNAMIC,
  LINK_TYPE_ONLY,
  buildCodeMap,
  kindOf,
  packageName,
  scanFileFacts,
  scanImportFacts,
  schemaNames,
  type CodeMap,
  type CodeMapFile,
} from "@/lib/code-map.shared";
import {
  areaGraph,
  buildGraph,
  byDistance,
  diffCodeMaps,
  diffMarkdown,
  graphImpact,
  importCycles,
  rankByImpact,
  routeLabel,
  routesOf,
  searchModules,
  summarize,
} from "@/lib/code-map-graph";
import {
  KIND_ORDER,
  VIEW_IDS,
  circlePoints,
  codeChecks,
  colorScale,
  flowLayout,
  folderLinks,
  folderMatrix,
  folderTree,
  folders,
  forceLayout,
  isViewId,
  kindLayers,
  squarify,
  topFolder,
  treemapLayout,
} from "@/lib/code-map-views";

const file = (path: string, extra: Partial<CodeMapFile> = {}): CodeMapFile => ({
  path: "src/" + path,
  component: "lib",
  lines: 10,
  kind: "module",
  ...extra,
});
const edge = (from: string, to: string, flags = 0) => ({
  from: "src/" + from,
  to: "src/" + to,
  kinds: ["import" as const],
  ...(flags ? { flags } : {}),
});

// routes/a -> components/b -> lib/x -> lib/y ; lib/y -(types)-> components/ui/c ; server.ts
// alone; lib/big.ts is large and imported by nobody; lib/p <-> lib/q form a cycle; a page
// loads lib/lazy on demand and lib/lazy imports lib/p.
const map: CodeMap = {
  version: 2,
  source: { commit: "abc1234", date: "2026-12-06", codeflow: null },
  files: [
    file("routes/a.tsx", {
      kind: "route",
      route: "/_authenticated/a/",
      component: "pages",
    }),
    file("components/b.tsx", { kind: "component", component: "components" }),
    file("lib/x.ts", {
      kind: "server-functions",
      serverFns: ["getX"],
      tables: ["contacts"],
    }),
    file("lib/y.ts"),
    file("components/ui/c.tsx", {
      kind: "component",
      lines: 40,
      component: "ui",
    }),
    file("server.ts", { kind: "server", component: "shell" }),
    file("lib/big.ts", { lines: 900 }),
    file("lib/p.ts", { packages: ["zod"] }),
    file("lib/q.ts", { packages: ["zod", "react"] }),
    file("lib/lazy.ts"),
  ],
  edges: [
    edge("routes/a.tsx", "components/b.tsx"),
    edge("components/b.tsx", "lib/x.ts"),
    edge("lib/x.ts", "lib/y.ts"),
    edge("lib/y.ts", "components/ui/c.tsx", LINK_TYPE_ONLY),
    edge("lib/p.ts", "lib/q.ts"),
    edge("lib/q.ts", "lib/p.ts"),
    edge("routes/a.tsx", "lib/p.ts"),
    edge("routes/a.tsx", "lib/lazy.ts", LINK_DYNAMIC),
    edge("lib/lazy.ts", "lib/p.ts"),
  ],
};
const g = buildGraph(map);
const at = (p: string) => g.byPath.get("src/" + p)!;
const paths = (xs: Iterable<number>) =>
  [...xs].map((i) => g.modules[i]!.path.replace(/^src\//, ""));

describe("code map generator facts", () => {
  it("tells static, type-only and on-demand imports apart", () => {
    const facts = scanImportFacts(
      `import a from "a";\nimport type { B } from "./b";\nimport { type C, type D } from "./cd";\n` +
        `import { type E, f } from "./ef";\nexport type { G } from "./g";\nexport * from "./h";\n` +
        `const lazy = () => import("./lazy");\ntype T = typeof import("./t");\nimport "./side.css";`,
    );
    const by = Object.fromEntries(facts.map((f) => [f.spec, f]));
    expect(by["a"]).toEqual({ spec: "a", dynamic: false, typeOnly: false });
    expect(by["./b"]!.typeOnly).toBe(true);
    expect(by["./cd"]!.typeOnly).toBe(true);
    expect(by["./ef"]!.typeOnly).toBe(false);
    expect(by["./g"]!.typeOnly).toBe(true);
    expect(by["./h"]!.typeOnly).toBe(false);
    expect(by["./lazy"]).toEqual({
      spec: "./lazy",
      dynamic: true,
      typeOnly: false,
    });
    expect(by["./t"]).toEqual({ spec: "./t", dynamic: false, typeOnly: true });
    expect(by["./side.css"]!.dynamic).toBe(false);
  });

  it("reads routes, exported server functions, tables and database functions only", () => {
    const facts = scanFileFacts(
      `export const Route = createFileRoute("/_authenticated/admin/")({});\n` +
        `export const getA = createServerFn({ method: "GET" }).handler(() => db.from("contacts").select());\n` +
        `export const getB: Fn = createServerFn().handler(() => db.rpc("has_role"));\n` +
        `const hidden = createServerFn();\n// db.from("commented")\nconst s = "SELECT";`,
    );
    expect(facts).toEqual({
      route: "/_authenticated/admin/",
      serverFns: ["getA", "getB"],
      tables: ["contacts"],
      rpcs: ["has_role"],
    });
    expect(routeLabel("/_authenticated/admin/")).toBe("/admin");
    expect(routeLabel("/enterprise-services_/request")).toBe(
      "/enterprise-services/request",
    );
    expect(routeLabel("/(marketing)/about")).toBe("/about");
  });

  it("names kinds and packages like the Radar map", () => {
    expect(kindOf("src/routes/about.tsx")).toBe("route");
    expect(kindOf("src/lib/catalog.functions.ts")).toBe("server-functions");
    expect(kindOf("src/lib/catalog.server.ts")).toBe("server");
    expect(kindOf("src/server.ts")).toBe("server");
    expect(kindOf("src/lib/useThing.ts")).toBe("hook");
    expect(kindOf("src/integrations/supabase/client.ts")).toBe("integration");
    expect(kindOf("src/components/x.tsx")).toBe("component");
    expect(kindOf("src/lib/catalog.ts")).toBe("module");
    expect(packageName("@tanstack/react-query/devtools")).toBe(
      "@tanstack/react-query",
    );
    expect(packageName("lucide-react")).toBe("lucide-react");
    expect(packageName("node:fs")).toBeNull();
    expect(packageName("@/lib/x")).toBeNull();
    expect(packageName("./x")).toBeNull();
  });

  it("keeps only tables and functions the migrations create", () => {
    const schema = schemaNames(
      `CREATE TABLE public.contacts (id int);\nCREATE TABLE IF NOT EXISTS "rate_limits" ();\n` +
        `CREATE OR REPLACE VIEW public.totals AS SELECT 1;\nCREATE OR REPLACE FUNCTION public.has_role(x int)`,
    );
    expect([...schema.relations].sort()).toEqual([
      "contacts",
      "rate_limits",
      "totals",
    ]);
    expect([...schema.functions]).toEqual(["has_role"]);
    const built = buildCodeMap({
      files: [
        {
          path: "src/lib/a.functions.ts",
          content:
            `import { z } from "zod";\nimport type { T } from "./t";\n` +
            `export const getA = createServerFn().handler(() => { db.from("contacts"); db.from("other"); db.rpc("has_role"); });`,
        },
        { path: "src/lib/t.ts", content: "export type T = 1;" },
      ],
      source: { commit: "a", date: "2026-12-06", codeflow: null },
      schema,
    });
    expect(built.files[0]).toEqual({
      path: "src/lib/a.functions.ts",
      component: "serverFunctions",
      lines: 3,
      kind: "server-functions",
      serverFns: ["getA"],
      tables: ["contacts"],
      rpcs: ["has_role"],
      packages: ["zod"],
    });
    expect(built.edges).toEqual([
      {
        from: "src/lib/a.functions.ts",
        to: "src/lib/t.ts",
        kinds: ["import"],
        flags: LINK_TYPE_ONLY,
      },
    ]);
  });

  it("marks a link static when any import of the file is static", () => {
    const built = buildCodeMap({
      files: [
        {
          path: "src/a.ts",
          content: `import type { T } from "./b";\nimport { v } from "./b";\nconst l = import("./c");\nimport type { U } from "./c";`,
        },
        { path: "src/b.ts", content: "" },
        { path: "src/c.ts", content: "" },
      ],
      source: { commit: "a", date: "d", codeflow: null },
    });
    // a → b: a static value import wins. a → c: loaded on demand, also used as a type.
    expect(built.edges.map((e) => e.flags ?? 0)).toEqual([0, LINK_DYNAMIC]);
  });

  it("does not read string contents as imports", () => {
    const facts = scanImportFacts(
      `const example = 'import("x")';\nconst t = "import y from 'z'";\nimport { a } from "./real";`,
    );
    expect(facts.map((f) => f.spec)).toEqual(["./real"]);
  });

  it("treats import() in a type position as a type", () => {
    const facts = scanImportFacts(
      `type T = import("./b").T;\nconst load = () => import("./c");\nimport("./d").then(() => 1);`,
    );
    expect(facts).toEqual([
      { spec: "./b", dynamic: false, typeOnly: true },
      { spec: "./c", dynamic: true, typeOnly: false },
      { spec: "./d", dynamic: true, typeOnly: false },
    ]);
  });

  it("reads only public relations, quoted or qualified", () => {
    const { relations, functions } = schemaNames(
      `CREATE TABLE audit.events (id int);\nCREATE TABLE "public"."contacts" (id int);\nCREATE TABLE public.notes (id int);\nCREATE TABLE plain (id int);\nCREATE FUNCTION audit.f() RETURNS int AS $$ $$;\nCREATE FUNCTION public.g() RETURNS int AS $$ $$;`,
    );
    expect([...relations].sort()).toEqual(["contacts", "notes", "plain"]);
    expect([...functions]).toEqual(["g"]);
  });

  it("skips commented-out declarations in migrations", () => {
    const { relations, functions } = schemaNames(
      `-- CREATE TABLE public.example (id int);\n/* CREATE TABLE gone (id int);\n   CREATE FUNCTION old() RETURNS int AS $$ $$; */\nCREATE TABLE kept (note text DEFAULT '-- not a comment');\nCOMMENT ON TABLE kept IS 'CREATE TABLE fake (id int)';`,
    );
    expect([...relations]).toEqual(["kept"]);
    expect([...functions]).toEqual([]);
  });

  it("reads SQL strings and comments the way PostgreSQL does", () => {
    const names = (sql: string) => [...schemaNames(sql).relations].sort();
    // Block comments nest.
    expect(
      names(
        `/* outer /* inner */ CREATE TABLE ghost(id int); */ CREATE TABLE kept(id int);`,
      ),
    ).toEqual(["kept"]);
    // An apostrophe inside a dollar-quoted body is content, plain or tagged.
    expect(
      names(
        `SELECT $$it's fine$$;\nCREATE TABLE kept(id int);\nSELECT $fn$ it's CREATE TABLE ghost(id int) $fn$;\nSELECT 'done';`,
      ),
    ).toEqual(["kept"]);
    // E'…' strings take backslash escapes.
    expect(
      names(`SELECT E'it\\'s'; CREATE TABLE kept(id int); SELECT 'done';`),
    ).toEqual(["kept"]);
    // A function body is a string: its own CREATE TABLE is not a table of the schema.
    const fn = schemaNames(
      `CREATE OR REPLACE FUNCTION public.setup() RETURNS void AS $$ BEGIN EXECUTE 'x'; END $$ LANGUAGE plpgsql;`,
    );
    expect([...fn.functions]).toEqual(["setup"]);
  });

  it("keeps dynamic imports that pass options", () => {
    expect(
      scanImportFacts(
        `const a = import("./b", { with: { type: "json" } });\nconst c = import("./c", opts).then(f);\nconst d = import("./d", makeOptions(getType()));\ntype T = import("./e", { with: {} }).T;`,
      ),
    ).toEqual([
      { spec: "./b", dynamic: true, typeOnly: false },
      { spec: "./c", dynamic: true, typeOnly: false },
      { spec: "./d", dynamic: true, typeOnly: false },
      { spec: "./e", dynamic: false, typeOnly: true },
    ]);
  });

  it("keeps the route of a route file that also exports server functions", () => {
    const built = buildCodeMap({
      files: [
        {
          path: "src/routes/x.tsx",
          content: `export const Route = createFileRoute("/x")({});\nexport const load = createServerFn().handler(() => 1);`,
        },
      ],
      source: { commit: "a", date: "d", codeflow: null },
    });
    expect(built.files[0]!.route).toBe("/x");
    expect(built.files[0]!.serverFns).toEqual(["load"]);
  });
});

describe("code map graph", () => {
  it("indexes files, folders and flags", () => {
    expect(g.modules[at("lib/x.ts")]!.area).toBe("lib");
    expect(g.modules[at("server.ts")]!.area).toBe(".");
    expect(g.uses[at("lib/y.ts")]).toEqual([
      { index: at("components/ui/c.tsx"), flags: LINK_TYPE_ONLY },
    ]);
  });

  it("walks the impact with distances and can leave out type-only links", () => {
    const impact = graphImpact(g, at("components/ui/c.tsx"));
    expect(paths(impact.keys()).sort()).toEqual([
      "components/b.tsx",
      "lib/x.ts",
      "lib/y.ts",
      "routes/a.tsx",
    ]);
    expect(impact.get(at("routes/a.tsx"))).toBe(4);
    expect(
      graphImpact(g, at("components/ui/c.tsx"), { includeTypeOnly: false })
        .size,
    ).toBe(0);
    expect(byDistance(g, impact).map(([d, xs]) => [d, paths(xs)])).toEqual([
      [1, ["lib/y.ts"]],
      [2, ["lib/x.ts"]],
      [3, ["components/b.tsx"]],
      [4, ["routes/a.tsx"]],
    ]);
    expect(routesOf(g, impact.keys())).toEqual(["/a"]);
  });

  it("ranks fragility and finds load-time cycles only", () => {
    const ranked = rankByImpact(g);
    expect(paths(ranked.slice(0, 2).map((r) => r.index))).toEqual([
      "components/ui/c.tsx",
      "lib/p.ts",
    ]);
    expect(ranked[0]).toMatchObject({ affected: 4, direct: 1 });
    expect(ranked[1]).toMatchObject({ affected: 3, direct: 3 });
    expect(rankByImpact(g, { includeTypeOnly: false })[0]!.index).toBe(
      at("lib/p.ts"),
    );
    expect(importCycles(g).map(paths)).toEqual([["lib/p.ts", "lib/q.ts"]]);
    // A dynamic import back into a cycle does not make a new one.
    expect(importCycles(g)).toHaveLength(1);
  });

  it("summarises the map like the Radar header", () => {
    expect(summarize(g)).toEqual({
      files: 10,
      links: 9,
      folders: 5,
      routes: 1,
      serverFns: 1,
      tables: 1,
      packages: 2,
      cycles: 1,
    });
    const lib = areaGraph(g).get("lib")!;
    expect(lib.usedBy).toEqual([
      { area: "routes", links: 2 },
      { area: "components", links: 1 },
    ]);
    expect(lib.uses).toEqual([{ area: "components/ui", links: 1 }]);
  });

  it("searches by file name, path, route, server function and table", () => {
    expect(paths(searchModules(g, "big"))).toEqual(["lib/big.ts"]);
    expect(paths(searchModules(g, "/a")).slice(0, 1)).toEqual(["routes/a.tsx"]);
    expect(paths(searchModules(g, "getx"))).toEqual(["lib/x.ts"]);
    expect(paths(searchModules(g, "contacts"))).toEqual(["lib/x.ts"]);
    expect(searchModules(g, "  ")).toEqual([]);
  });

  it("compares two maps for the daily summary", () => {
    const next: CodeMap = {
      ...map,
      files: [
        ...map.files.filter((f) => f.path !== "src/lib/big.ts"),
        file("lib/new.ts"),
      ],
      edges: [...map.edges, edge("lib/y.ts", "lib/x.ts")],
    };
    const d = diffCodeMaps(map, next);
    expect(d.added).toEqual(["src/lib/new.ts"]);
    expect(d.removed).toEqual(["src/lib/big.ts"]);
    expect(d.newCycles).toEqual([["src/lib/x.ts", "src/lib/y.ts"]]);
    const md = diffMarkdown(d, "abcdef1234");
    expect(md).toContain("## Code map (commit `abcdef1`)");
    expect(md).toContain("| Import cycles | 1 | 2 | +1 |");
    expect(md).toContain("### New import cycles (1)");
    expect(diffMarkdown(diffCodeMaps(null, map), null)).toContain(
      "No earlier map to compare with.",
    );
  });

  it("does not compare counts a version 1 map did not collect", () => {
    const v1: CodeMap = {
      ...map,
      version: 1,
      files: map.files.map((f) => ({
        path: f.path,
        component: f.component,
        lines: f.lines,
      })),
      edges: map.edges.map(({ flags: _flags, ...e }) => e),
    };
    const d = diffCodeMaps(v1, map);
    expect(d.unavailable).toEqual([
      "routes",
      "serverFns",
      "tables",
      "packages",
      "cycles",
    ]);
    expect(d.newCycles).toEqual([]);
    const md = diffMarkdown(d, null);
    expect(md).toMatch(/\| Routes \| n\/a \| \d+ \| n\/a \|/);
    expect(md).toContain(
      `| Files | ${map.files.length} | ${map.files.length} | 0 |`,
    );
  });
});

describe("code map views", () => {
  it("has eight views", () => {
    expect([...VIEW_IDS]).toEqual([
      "graph",
      "treemap",
      "matrix",
      "tree",
      "flow",
      "cluster",
      "bundle",
      "layers",
    ]);
    expect(isViewId("matrix")).toBe(true);
    expect(isViewId("code")).toBe(false);
  });

  it("groups files by folder with lines, largest file first", () => {
    const fs = folders(g);
    expect(fs.map((f) => f.area)).toEqual([
      ".",
      "components",
      "components/ui",
      "lib",
      "routes",
    ]);
    const lib = fs.find((f) => f.area === "lib")!;
    expect(lib.lines).toBe(950);
    expect(paths([lib.files[0]!])).toEqual(["lib/big.ts"]);
    expect(topFolder("components/ui")).toBe("components");
    expect(topFolder(".")).toBe(".");
  });

  it("links folders, skipping links inside one folder, and can drop type-only links", () => {
    expect(folderLinks(g)).toEqual([
      { from: "routes", to: "lib", links: 2 },
      { from: "components", to: "lib", links: 1 },
      { from: "lib", to: "components/ui", links: 1 },
      { from: "routes", to: "components", links: 1 },
    ]);
    expect(
      folderLinks(g, { includeTypeOnly: false }).map((l) => l.to),
    ).not.toContain("components/ui");
    const m = folderMatrix(g);
    const r = m.areas.indexOf("lib");
    expect(m.counts[r]![r]).toBe(4); // x->y, p->q, q->p, lazy->p
    expect(m.max).toBe(2);
  });

  it("nests the folder tree without the src/ prefix", () => {
    const t = folderTree(g);
    expect(t.count).toBe(10);
    expect(t.folders.map((f) => f.name)).toEqual([
      "components",
      "lib",
      "routes",
    ]);
    expect(t.folders[0]!.folders[0]!.path).toBe("components/ui");
    expect(paths(t.files)).toEqual(["server.ts"]);
  });

  it("squarifies exactly and keeps files inside their folder", () => {
    const values = [6, 6, 4, 3, 2, 2, 1];
    const rects = squarify(values, { x: 0, y: 0, w: 600, h: 400 });
    const total = values.reduce((a, b) => a + b, 0);
    rects.forEach((r, n) => {
      expect(r.w * r.h).toBeCloseTo((values[n]! / total) * 600 * 400, 3);
      expect(Math.max(r.w / r.h, r.h / r.w)).toBeLessThan(4);
    });
    expect(squarify([], { x: 0, y: 0, w: 10, h: 10 })).toEqual([]);
    for (const f of treemapLayout(g, 900, 600))
      for (const { rect } of f.files) {
        expect(rect.x).toBeGreaterThanOrEqual(f.rect.x - 1e-6);
        expect(rect.x + rect.w).toBeLessThanOrEqual(f.rect.x + f.rect.w + 1e-6);
      }
  });

  it("lays out graph, flow and bundle deterministically inside the box", () => {
    const edges = [
      { a: 0, b: 1, weight: 3 },
      { a: 1, b: 2, weight: 1 },
    ];
    const a = forceLayout(4, edges, 900, 600);
    expect(forceLayout(4, edges, 900, 600)).toEqual(a);
    for (const p of a) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(600);
    }
    const f = flowLayout(folderLinks(g), 300, 2);
    expect(f.total).toBe(5);
    expect(f.left.reduce((s, n) => s + n.value, 0)).toBe(5);
    expect(f.left.at(-1)!.key).toBe("Other folders");
    // One scale: every band fits inside the bars at both of its ends.
    const one = flowLayout(
      [
        { from: "a", to: "c", links: 1 },
        { from: "a", to: "d", links: 1 },
      ],
      520,
      6,
    );
    for (const l of one.links) {
      const r = one.right.find((n) => n.key === l.to)!;
      expect(l.w).toBeLessThanOrEqual(r.h + 1e-9);
      expect(l.y1 + l.w / 2).toBeLessThanOrEqual(r.y + r.h + 1e-9);
    }
    const [p0, p1] = circlePoints(4, 100, 100, 50);
    expect(p0!.y).toBeCloseTo(50);
    expect(p1!.x).toBeCloseTo(150);
  });

  it("stacks kinds as layers and colours groups stably", () => {
    const { layers, counts } = kindLayers(g);
    expect(layers.map((l) => l.kind)).toEqual([...KIND_ORDER]);
    const k = (x: string) => KIND_ORDER.indexOf(x as never);
    expect(counts[k("route")]![k("component")]).toBe(1);
    expect(counts[k("module")]![k("component")]).toBe(1);
    expect(
      kindLayers(g, { includeTypeOnly: false }).counts[k("module")]![
        k("component")
      ],
    ).toBe(0);
    expect([...colorScale(g, "folder").keys()]).toEqual([
      ".",
      "components",
      "lib",
      "routes",
    ]);
  });
});

describe("code map checks", () => {
  const checks = Object.fromEntries(codeChecks(g).map((c) => [c.id, c]));

  it("lists large files, cycles and files with no importer (not pages or entries)", () => {
    expect(paths(checks["large"]!.files)).toEqual(["lib/big.ts"]);
    expect(checks["cycles"]!.groups!.map(paths)).toEqual([
      ["lib/p.ts", "lib/q.ts"],
    ]);
    expect(paths(checks["no-importer"]!.files)).toEqual(["lib/big.ts"]);
  });

  it("flags a wide impact from a quarter of all files", () => {
    // 10 files → at least 3 affected.
    expect(checks["wide-impact"]!.vars).toEqual({ share: 25, n: 3 });
    expect(paths(checks["wide-impact"]!.files)).toContain("lib/y.ts");
    expect(paths(checks["wide-impact"]!.files)).not.toContain(
      "components/b.tsx",
    );
  });

  it("has a title, rule and suggestion for every check in both languages", () => {
    for (const c of codeChecks(g))
      for (const part of ["title", "rule", "action"]) {
        const key =
          `codeMapCheck_${c.id}_${part}` as keyof typeof adminDictionaries.en;
        expect(adminDictionaries.en[key], key).toBeTruthy();
        expect(adminDictionaries.ar[key], key).toBeTruthy();
      }
  });
});
