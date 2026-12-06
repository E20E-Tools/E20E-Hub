import { readFileSync } from "node:fs";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { adminDictionaries } from "@/lib/admin-copy";
import {
  ADMIN_SECTION_TABS,
  SETTINGS_GROUPS,
  TAB_LABELS,
  resolveAdminLocation,
} from "@/lib/admin-sections";
import {
  buildCodeMap,
  componentLinks,
  componentOf,
  dependenciesOf,
  groupByComponent,
  impactOf,
  indexCodeMap,
  isMappedFile,
  LINK_DYNAMIC,
  LINK_TYPE_ONLY,
  mostCritical,
  resolveSpecifier,
  scanImports,
  searchFiles,
  type CodeMap,
} from "@/lib/code-map.shared";
import { searchSettings } from "@/lib/settings-search.shared";

const lang = vi.hoisted(() => ({ language: "en" as "en" | "ar" }));
vi.mock("@/lib/language", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/language")>();
  return {
    ...actual,
    useLanguage: () => ({
      language: lang.language,
      dir: lang.language === "ar" ? "rtl" : "ltr",
      setLanguage: () => {},
      arabicAvailable: true,
      t: (key: string) => key,
    }),
  };
});
vi.mock("@/lib/code-map.functions", () => ({ getCodeMap: vi.fn() }));
import { CodeMapView } from "@/components/admin/settings-code-map";

const source = { commit: "abc1234", date: "2026-12-05", codeflow: "b70af01" };

/** page → (catalog via import, admin-ui via dynamic import); catalog ↔ util (a cycle). */
const files = [
  {
    path: "src/routes/index.tsx",
    content: `export const Route = createFileRoute("/")({});\nimport { Catalog } from "@/lib/catalog";\nconst Admin = lazy(() => import("../components/admin/panel"));`,
  },
  {
    path: "src/components/admin/panel.tsx",
    content: `import type { X } from "@/lib/catalog.ts";\n// import "@/lib/unused";\nimport "./panel.css";`,
  },
  {
    path: "src/lib/catalog.ts",
    content: `export * from "./util.js";\nimport z from "zod";`,
  },
  { path: "src/lib/util.ts", content: `import { c } from "./catalog";` },
  { path: "src/lib/unused.ts", content: "export const u = 1;" },
  { path: "src/lib/catalog.functions.ts", content: "export const f = 1;" },
  { path: "src/test/catalog.test.ts", content: `import "@/lib/catalog";` },
  { path: "src/routeTree.gen.ts", content: `import "./routes/index";` },
];

const codeflow = {
  schemaVersion: 1,
  data: {
    connections: [
      // codeflow: source defines fn, target calls it.
      {
        source: "lib/catalog.functions.ts",
        target: "routes/index.tsx",
        fn: "f",
        count: 2,
      },
      {
        source: "lib/catalog.ts",
        target: "routes/index.tsx",
        fn: "parse",
        count: 1,
      },
      {
        source: "README.md",
        target: "lib/catalog.ts",
        fn: "x",
        count: 1,
        kind: "wikilink",
      },
      {
        source: "lib/catalog.ts",
        target: "lib/catalog.ts",
        fn: "self",
        count: 1,
      },
    ],
  },
};

const map = buildCodeMap({ files, source, codeflow, codeflowRoot: "src" });
const index = indexCodeMap(map);

describe("code map generator", () => {
  it("maps source files only, not tests or the generated route tree", () => {
    expect(map.files.map((f) => f.path)).toEqual([
      "src/components/admin/panel.tsx",
      "src/lib/catalog.functions.ts",
      "src/lib/catalog.ts",
      "src/lib/unused.ts",
      "src/lib/util.ts",
      "src/routes/index.tsx",
    ]);
    expect(isMappedFile("src/types.d.ts")).toBe(false);
    expect(isMappedFile("src/x.spec.tsx")).toBe(false);
  });

  it("puts each file in an architectural component", () => {
    expect(componentOf("src/routes/api/public/jobs/x.ts")).toBe("api");
    expect(componentOf("src/routes/about.tsx")).toBe("pages");
    expect(componentOf("src/components/admin/settings.tsx")).toBe("admin");
    expect(componentOf("src/components/ui/button.tsx")).toBe("ui");
    expect(componentOf("src/components/site-header.tsx")).toBe("components");
    expect(componentOf("src/lib/catalog.functions.ts")).toBe("serverFunctions");
    expect(componentOf("src/lib/catalog.server.ts")).toBe("server");
    expect(componentOf("src/lib/catalog.ts")).toBe("lib");
    expect(componentOf("src/router.tsx")).toBe("shell");
  });

  it("scans static, type, re-export and dynamic imports but not comments", () => {
    expect(
      scanImports(
        `import a from "a";\nimport type { B } from './b';\nexport { c } from "./c";\n` +
          `import "./side.css";\nconst d = await import("./d");\n/* import "./no" */ // import "./no2"\n` +
          `const s = "// not a comment"; import e from "./e";`,
      ),
    ).toEqual(["./b", "./c", "./d", "./e", "./side.css", "a"]);
  });

  it("resolves the @/ alias, relative paths, extensions and index files", () => {
    const known = new Set([
      "src/lib/catalog.ts",
      "src/components/admin/index.tsx",
    ]);
    expect(resolveSpecifier("@/lib/catalog", "src/x.ts", known)).toBe(
      "src/lib/catalog.ts",
    );
    expect(
      resolveSpecifier("../lib/catalog.js", "src/routes/a.tsx", known),
    ).toBe("src/lib/catalog.ts");
    expect(resolveSpecifier("./admin", "src/components/x.tsx", known)).toBe(
      "src/components/admin/index.tsx",
    );
    expect(resolveSpecifier("@/lib/catalog?raw", "src/x.ts", known)).toBe(
      "src/lib/catalog.ts",
    );
    expect(resolveSpecifier("react", "src/x.ts", known)).toBeNull();
    expect(resolveSpecifier("./missing", "src/x.ts", known)).toBeNull();
  });

  it("adds codeflow calls only to import-confirmed edges, and drops links, self calls and content", () => {
    expect(map.edges).toEqual([
      {
        from: "src/components/admin/panel.tsx",
        to: "src/lib/catalog.ts",
        kinds: ["import"],
        flags: LINK_TYPE_ONLY,
      },
      { from: "src/lib/catalog.ts", to: "src/lib/util.ts", kinds: ["import"] },
      { from: "src/lib/util.ts", to: "src/lib/catalog.ts", kinds: ["import"] },
      {
        from: "src/routes/index.tsx",
        to: "src/components/admin/panel.tsx",
        kinds: ["import"],
        flags: LINK_DYNAMIC,
      },
      {
        from: "src/routes/index.tsx",
        to: "src/lib/catalog.ts",
        kinds: ["import", "call"],
        fns: ["parse"],
      },
    ]);
    expect(map.source).toEqual({ ...source, unconfirmedCalls: 1 });
    const text = JSON.stringify(map);
    expect(text).not.toContain("export const");
    expect(text).not.toContain("content");
  });

  it("is deterministic regardless of input order", () => {
    const again = buildCodeMap({
      files: [...files].reverse(),
      source,
      codeflow,
      codeflowRoot: "src",
    });
    expect(JSON.stringify(again)).toBe(JSON.stringify(map));
  });

  it("works without codeflow (import scan only)", () => {
    const plain = buildCodeMap({
      files,
      source: { ...source, codeflow: null },
    });
    expect(plain.edges.every((e) => e.kinds.join() === "import")).toBe(true);
  });
});

describe("code map queries", () => {
  it("finds everything a change reaches, through cycles, with distances", () => {
    expect([...impactOf(index, ["src/lib/util.ts"])]).toEqual([
      ["src/lib/catalog.ts", 1],
      ["src/components/admin/panel.tsx", 2],
      ["src/routes/index.tsx", 2],
    ]);
    expect(impactOf(index, ["src/routes/index.tsx"]).size).toBe(0);
    expect(impactOf(index, ["src/lib/unused.ts"]).size).toBe(0);
  });

  it("lists what a file relies on", () => {
    expect(
      [...dependenciesOf(index, ["src/routes/index.tsx"]).keys()].sort(),
    ).toEqual([
      "src/components/admin/panel.tsx",
      "src/lib/catalog.ts",
      "src/lib/util.ts",
    ]);
  });

  it("aggregates links between components and groups paths", () => {
    expect(componentLinks(index)).toEqual([
      { from: "admin", to: "lib", count: 1 },
      { from: "pages", to: "admin", count: 1 },
      { from: "pages", to: "lib", count: 1 },
    ]);
    expect(
      groupByComponent(index, ["src/lib/util.ts", "src/routes/index.tsx"]),
    ).toEqual([
      { component: "pages", paths: ["src/routes/index.tsx"] },
      { component: "lib", paths: ["src/lib/util.ts"] },
    ]);
    expect(mostCritical(index, "lib", 2)).toEqual([
      { path: "src/lib/catalog.ts", impact: 3 },
      { path: "src/lib/util.ts", impact: 3 },
    ]);
  });

  it("searches by path, file-name matches first", () => {
    expect(searchFiles(index, "CATALOG")).toEqual([
      "src/lib/catalog.ts",
      "src/lib/catalog.functions.ts",
    ]);
    expect(searchFiles(index, "  ")).toEqual([]);
  });
});

// The views and checks cards load as their own chunk, which can take a while under a busy suite.
const LAZY = { timeout: 10_000 };

describe("code map tab", () => {
  afterEach(() => {
    cleanup();
    lang.language = "en";
  });

  it("is registered in the settings operations group and searchable", () => {
    expect(ADMIN_SECTION_TABS.settings).toContain("codemap");
    const ops = SETTINGS_GROUPS.find((g) => g.label === "settingsOps");
    expect(ops?.tabs).toContain("codemap");
    expect(TAB_LABELS.codemap).toBe("tabCodeMap");
    expect(resolveAdminLocation("settings", "codemap")).toEqual({
      section: "settings",
      tab: "codemap",
    });
    expect(searchSettings("impact")[0]?.tab).toBe("codemap");
    expect(searchSettings("الأثر")[0]?.tab).toBe("codemap");
  });

  it("has every codeMap key in both languages", () => {
    const keys = Object.keys(adminDictionaries.en).filter(
      (k) => k.startsWith("codeMap") || k.startsWith("tabCodeMap"),
    );
    expect(keys.length).toBeGreaterThan(40);
    for (const key of keys) {
      const k = key as keyof typeof adminDictionaries.en;
      expect(adminDictionaries.ar[k], key).toBeTruthy();
      expect(adminDictionaries.en[k], key).toBeTruthy();
    }
    expect(keys.filter((k) => k.startsWith("codeMapArea_"))).toHaveLength(13);
  });

  it("selects a component, highlights its neighbours and lists its critical files", () => {
    const { container } = render(<CodeMapView map={map} />);
    expect(screen.getByText("abc1234", { exact: false })).toBeInTheDocument();
    const lib = screen.getByRole("button", { name: "Shared library: 3 files" });
    fireEvent.click(lib);
    expect(lib).toHaveAttribute("aria-pressed", "true");
    expect(lib).toHaveClass("is-selected");
    // Pages and the admin console use the shared library: they are affected by it.
    expect(screen.getByRole("button", { name: "Pages: 1 files" })).toHaveClass(
      "is-in",
    );
    expect(
      screen.getByRole("button", { name: "Server functions: 1 files" }),
    ).toHaveClass("is-dim");
    expect(container.querySelectorAll(".cm-link.is-in")).toHaveLength(2);
    const detail = container.querySelector(".cm-detail") as HTMLElement;
    expect(within(detail).getByText("catalog.ts")).toBeInTheDocument();
  });

  it("searches a file and shows what it uses, what uses it and its full impact", () => {
    render(<CodeMapView map={map} />);
    fireEvent.change(screen.getByLabelText(/Search for a file/), {
      target: { value: "util" },
    });
    fireEvent.click(
      within(screen.getByRole("list", { name: "Search results" })).getByRole(
        "button",
        { name: /lib\/util\.ts/ },
      ),
    );
    expect(
      screen.getByText(
        "Changing this file may affect 3 files in 3 components.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Everything a change may affect (3)"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("via 2 steps")).toHaveLength(2);
    // The admin panel only imports types from the catalog: leaving type-only imports out
    // shrinks the impact.
    fireEvent.click(screen.getByLabelText("Count type-only imports"));
    expect(
      screen.getByText("Everything a change may affect (2)"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Count type-only imports"));
    // Grouped by distance instead of by component.
    fireEvent.click(screen.getByRole("button", { name: "By distance" }));
    const file = document.querySelector(".cm-file") as HTMLElement;
    expect(within(file).getByText("Directly")).toBeInTheDocument();
    expect(within(file).getByText("2 steps away")).toBeInTheDocument();
    expect(within(file).getByText(/Routes affected \(1\)/)).toBeInTheDocument();
    // Following a link selects that file.
    fireEvent.click(
      within(file).getAllByRole("button", { name: "routes/index.tsx" })[0]!,
    );
    expect(
      screen.getByText("No other file relies on it; a change stays within it."),
    ).toBeInTheDocument();
    expect(screen.getByText("parse")).toBeInTheDocument();
    expect(screen.getByText("on demand")).toBeInTheDocument();
    expect(within(file).getByText("Page or API route")).toBeInTheDocument();
  });

  it("shows the Radar-style summary, folders, hotspots, views and checks", async () => {
    const { container } = render(<CodeMapView map={map} />);
    const stats = container.querySelector(".cm-stats") as HTMLElement;
    for (const label of [
      "Folders",
      "Routes",
      "Server functions",
      "Tables used",
      "Outside packages",
      "Import cycles",
    ])
      expect(within(stats).getByText(label)).toBeInTheDocument();
    // Folders card: pick a folder and see what uses it.
    fireEvent.change(screen.getByLabelText("Folder"), {
      target: { value: "lib" },
    });
    expect(
      screen.getByRole("img", {
        name: "Folder src/lib: used by 2 folders, uses 0 folders.",
      }),
    ).toBeInTheDocument();
    // Hotspots: the most depended-on file and the catalog ↔ util cycle.
    const hot = screen
      .getByText("Most depended-on files")
      .closest("section") as HTMLElement;
    expect(within(hot).getAllByRole("row").length).toBeGreaterThan(2);
    expect(
      within(hot).getByText("lib/catalog.ts → lib/util.ts"),
    ).toBeInTheDocument();
    // Views (lazy chunk): every view renders.
    const select = (await screen.findByLabelText(
      "View",
      {},
      LAZY,
    )) as HTMLSelectElement;
    for (const id of [
      "graph",
      "treemap",
      "matrix",
      "tree",
      "flow",
      "cluster",
      "bundle",
      "layers",
    ]) {
      fireEvent.change(select, { target: { value: id } });
      const views = select.closest("section") as HTMLElement;
      // Exactly the selected view is shown: one picture, or the matrix or the tree region.
      const pictures = [...views.querySelectorAll("[data-code-map-picture]")];
      const matrix = within(views).queryByRole("region", {
        name: "Folder import matrix",
      });
      const tree = within(views).queryByRole("region", { name: "Folder tree" });
      expect(
        {
          pictures: pictures.map((p) =>
            p.getAttribute("data-code-map-picture"),
          ),
          matrix: !!matrix,
          tree: !!tree,
        },
        id,
      ).toEqual({
        pictures: id === "matrix" || id === "tree" ? [] : [id],
        matrix: id === "matrix",
        tree: id === "tree",
      });
    }
    // The treemap's table lists every file with a button to open its impact.
    fireEvent.change(select, { target: { value: "treemap" } });
    const views = select.closest("section") as HTMLElement;
    const table = views.querySelector(".cm-disclosure") as HTMLDetailsElement;
    table.open = true;
    fireEvent(table, new Event("toggle"));
    expect(
      within(views).getByRole("button", {
        name: "Change impact of lib/catalog.ts",
      }),
    ).toBeInTheDocument();
    // Checks (lazy chunk).
    const checks = await screen.findByText("Checks", {}, LAZY);
    const card = checks.closest("section") as HTMLElement;
    expect(card.querySelectorAll("[data-code-check]")).toHaveLength(5);
    const cycles = card.querySelector('[data-code-check="cycles"] details')!;
    (cycles as HTMLDetailsElement).open = true;
    fireEvent(cycles, new Event("toggle"));
    expect(
      within(card).getByText("lib/catalog.ts → lib/util.ts"),
    ).toBeInTheDocument();
  }, 30_000);

  it("renders in Arabic and mirrors the diagram right-to-left", () => {
    const first = (c: HTMLElement) =>
      Number(c.querySelectorAll(".cm-node circle")[1]?.getAttribute("cx"));
    const ltr = render(<CodeMapView map={map} />);
    const ltrX = first(ltr.container);
    cleanup();
    lang.language = "ar";
    const rtl = render(<CodeMapView map={map} />);
    expect(screen.getByText("خريطة الكود")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "الصفحات: 1 ملف" }),
    ).toBeInTheDocument();
    expect(first(rtl.container)).toBeCloseTo(640 - ltrX);
  });
});

describe("code map data and workflow", () => {
  it("ships a valid map without file content", () => {
    const shipped = JSON.parse(
      readFileSync("diagrams/code-map.json", "utf8"),
    ) as CodeMap;
    expect(shipped.version).toBe(2);
    expect(shipped.files.length).toBeGreaterThan(100);
    const known = new Set(shipped.files.map((f) => f.path));
    for (const e of shipped.edges) {
      expect(known.has(e.from)).toBe(true);
      expect(known.has(e.to)).toBe(true);
    }
    const allowed = [
      "component",
      "kind",
      "lines",
      "packages",
      "path",
      "route",
      "rpcs",
      "serverFns",
      "tables",
    ];
    for (const f of shipped.files)
      for (const key of Object.keys(f)) expect(allowed, key).toContain(key);
    expect(shipped.files.filter((f) => f.route).length).toBeGreaterThan(20);
    expect(shipped.files.filter((f) => f.serverFns).length).toBeGreaterThan(10);
    expect(shipped.edges.some((e) => e.flags === LINK_TYPE_ONLY)).toBe(true);
  });

  it("runs daily, pins codeflow, analyses read-only and never pushes to main", () => {
    const workflow = readFileSync(".github/workflows/code-map.yml", "utf8");
    expect(workflow).toMatch(/cron: "30 3 \* \* \*"/);
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toMatch(/CODEFLOW_SHA: [0-9a-f]{40}\n/);
    expect(workflow).toContain('card/analyze.js" --path src');
    expect(workflow).toContain("persist-credentials: false");
    expect(workflow).toContain("BRANCH: chore/code-map");
    expect(workflow).toContain("grep -vx 'diagrams/code-map.json'");
    expect(workflow).not.toMatch(/git push[^\n]*\bmain\b/);
    const analyze = workflow.slice(
      workflow.indexOf("  analyze:"),
      workflow.indexOf("  publish:"),
    );
    expect(analyze).not.toContain("contents: write");
    expect(analyze).not.toContain("secrets.");
  });
});
