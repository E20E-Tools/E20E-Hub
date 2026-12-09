/**
 * Code map (admin Settings → Code map & impact): the file graph used by the summary, the
 * folder and file cards, the views and the checks. Built from diagrams/code-map.json
 * (code-map.shared.ts) as an indexed graph: modules by index, links [from, to, flags].
 * Modelled on the Radar component map and codeflow (blast radius, fragility, import cycles).
 *
 * Pure: no Node or browser APIs and no `@/` imports, so the daily generator
 * (scripts/code-map/build.ts) can use it with plain type stripping for its summary.
 */
import {
  LINK_DYNAMIC,
  LINK_TYPE_ONLY,
  kindOf,
  type CodeMap,
  type CodeMapComponent,
  type CodeMapEdge,
  type CodeMapKind,
} from "./code-map.shared.ts";

export type GraphModule = {
  /** Repository path, e.g. "src/lib/catalog.ts". */
  path: string;
  /** Folder relative to src/ ("." for files directly in src/). */
  area: string;
  component: CodeMapComponent;
  kind: CodeMapKind;
  lines: number;
  route?: string;
  serverFns?: string[];
  tables?: string[];
  rpcs?: string[];
  packages?: string[];
};

/** [from, to, flags]: indexes into modules; flags bit 1 = on demand, bit 2 = types only. */
export type GraphLink = [number, number, number];

export type Neighbour = { index: number; flags: number };

export type CodeGraph = {
  modules: GraphModule[];
  links: GraphLink[];
  uses: Neighbour[][];
  usedBy: Neighbour[][];
  byPath: Map<string, number>;
  /** Edge details (codeflow function names), by "from\nto" path. */
  edges: Map<string, CodeMapEdge>;
};

export type WalkOptions = {
  /** Follow `import type` links too (a type change still breaks type-checking). Default true. */
  includeTypeOnly?: boolean;
};

/** "src/lib/x.ts" → "lib"; "src/router.tsx" → ".". */
export function areaOf(path: string): string {
  const p = path.replace(/^src\//, "");
  const i = p.lastIndexOf("/");
  return i < 0 ? "." : p.slice(0, i);
}

/** Display name of a folder: "src/" for the src root, "src/lib" otherwise. */
export function folderLabel(area: string): string {
  return area === "." ? "src/" : `src/${area}`;
}

/**
 * URL of a file route ID: drops pathless layout segments ("_authenticated"), route groups
 * ("(marketing)") and a trailing slash, and the trailing "_" that only opts a segment out of
 * nesting. "/_authenticated/admin/" reads "/admin", "/enterprise-services_/request" reads
 * "/enterprise-services/request". The map keeps the route ID itself.
 */
export function routeLabel(route: string): string {
  const parts = route
    .split("/")
    .filter((p) => p && !p.startsWith("_") && !/^\(.*\)$/.test(p))
    .map((p) => (p.length > 1 ? p.replace(/_$/, "") : p));
  return "/" + parts.join("/");
}

export function buildGraph(map: CodeMap): CodeGraph {
  const modules: GraphModule[] = map.files.map((f) => {
    const m: GraphModule = {
      path: f.path,
      area: areaOf(f.path),
      component: f.component,
      kind: f.kind ?? kindOf(f.path),
      lines: f.lines,
    };
    if (f.route) m.route = f.route;
    if (f.serverFns?.length) m.serverFns = f.serverFns;
    if (f.tables?.length) m.tables = f.tables;
    if (f.rpcs?.length) m.rpcs = f.rpcs;
    if (f.packages?.length) m.packages = f.packages;
    return m;
  });
  const byPath = new Map(modules.map((m, i) => [m.path, i]));
  const n = modules.length;
  const uses: Neighbour[][] = Array.from({ length: n }, () => []);
  const usedBy: Neighbour[][] = Array.from({ length: n }, () => []);
  const links: GraphLink[] = [];
  const edges = new Map<string, CodeMapEdge>();
  for (const e of map.edges) {
    const from = byPath.get(e.from);
    const to = byPath.get(e.to);
    if (from === undefined || to === undefined || from === to) continue;
    const flags = e.flags ?? 0;
    links.push([from, to, flags]);
    uses[from]!.push({ index: to, flags });
    usedBy[to]!.push({ index: from, flags });
    edges.set(e.from + "\n" + e.to, e);
  }
  return { modules, links, uses, usedBy, byPath, edges };
}

export const follows = (flags: number, o: WalkOptions = {}) =>
  o.includeTypeOnly !== false || (flags & LINK_TYPE_ONLY) === 0;

/** Everything reached from `start` along `edges` with its distance (1 = direct). */
function walk(
  edges: Neighbour[][],
  start: number,
  o: WalkOptions,
): Map<number, number> {
  const seen = new Map<number, number>([[start, 0]]);
  let frontier = [start];
  for (let depth = 1; frontier.length; depth++) {
    const next: number[] = [];
    for (const i of frontier)
      for (const e of edges[i] ?? [])
        if (follows(e.flags, o) && !seen.has(e.index)) {
          seen.set(e.index, depth);
          next.push(e.index);
        }
    frontier = next;
  }
  seen.delete(start);
  return seen;
}

/** Files a change to `start` can affect: everything that imports it, transitively. */
export function graphImpact(
  g: CodeGraph,
  start: number,
  o: WalkOptions = {},
): Map<number, number> {
  return walk(g.usedBy, start, o);
}

/** Files `start` relies on, transitively. */
export function graphDependencies(
  g: CodeGraph,
  start: number,
  o: WalkOptions = {},
): Map<number, number> {
  return walk(g.uses, start, o);
}

export type Ranked = { index: number; affected: number; direct: number };

/** Impact size of every file, largest first (codeflow's "fragility"). */
export function rankByImpact(g: CodeGraph, o: WalkOptions = {}): Ranked[] {
  return g.modules
    .map((_, i) => ({
      index: i,
      affected: graphImpact(g, i, o).size,
      direct: g.usedBy[i]!.filter((e) => follows(e.flags, o)).length,
    }))
    .sort(
      (a, b) =>
        b.affected - a.affected ||
        b.direct - a.direct ||
        compare(g.modules[a.index]!.path, g.modules[b.index]!.path),
    );
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Import cycles: groups of files that import each other at load time (static, non-type
 * links; Tarjan's strongly connected components, iterative). Each cycle sorted by path;
 * cycles largest first.
 */
export function importCycles(g: CodeGraph): number[][] {
  const n = g.modules.length;
  const order = new Array<number>(n).fill(-1);
  const low = new Array<number>(n).fill(0);
  const onStack = new Array<boolean>(n).fill(false);
  const stack: number[] = [];
  const out: number[][] = [];
  let counter = 0;
  const runtime = g.uses.map((xs) =>
    xs.filter((e) => (e.flags & (LINK_DYNAMIC | LINK_TYPE_ONLY)) === 0),
  );
  for (let root = 0; root < n; root++) {
    if (order[root] !== -1) continue;
    const work: [number, number][] = [[root, 0]];
    order[root] = low[root] = counter++;
    stack.push(root);
    onStack[root] = true;
    while (work.length) {
      const top = work[work.length - 1]!;
      const [v, k] = top;
      const next = runtime[v]!;
      if (k < next.length) {
        top[1]++;
        const w = next[k]!.index;
        if (order[w] === -1) {
          order[w] = low[w] = counter++;
          stack.push(w);
          onStack[w] = true;
          work.push([w, 0]);
        } else if (onStack[w]) {
          low[v] = Math.min(low[v]!, order[w]!);
        }
        continue;
      }
      work.pop();
      const parent = work[work.length - 1];
      if (parent) low[parent[0]] = Math.min(low[parent[0]]!, low[v]!);
      if (low[v] === order[v]) {
        const group: number[] = [];
        let w: number;
        do {
          w = stack.pop()!;
          onStack[w] = false;
          group.push(w);
        } while (w !== v);
        if (group.length > 1) out.push(group);
      }
    }
  }
  const path = (i: number) => g.modules[i]!.path;
  return out
    .map((c) => c.sort((a, b) => compare(path(a), path(b))))
    .sort((a, b) => b.length - a.length || compare(path(a[0]!), path(b[0]!)));
}

export type AreaLink = { area: string; links: number };
export type AreaSummary = {
  area: string;
  modules: number[];
  uses: AreaLink[];
  usedBy: AreaLink[];
};

/** Folder-level view: which folders rely on which (links inside one folder not counted). */
export function areaGraph(
  g: CodeGraph,
  o: WalkOptions = {},
): Map<string, AreaSummary> {
  const areas = new Map<string, AreaSummary>();
  const get = (area: string) => {
    let a = areas.get(area);
    if (!a) areas.set(area, (a = { area, modules: [], uses: [], usedBy: [] }));
    return a;
  };
  g.modules.forEach((m, i) => get(m.area).modules.push(i));
  const counts = new Map<string, number>();
  for (const [from, to, flags] of g.links) {
    if (!follows(flags, o)) continue;
    const a = g.modules[from]!.area;
    const b = g.modules[to]!.area;
    if (a === b) continue;
    const key = `${a}\n${b}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const [key, links] of counts) {
    const [a, b] = key.split("\n") as [string, string];
    get(a).uses.push({ area: b, links });
    get(b).usedBy.push({ area: a, links });
  }
  const byWeight = (x: AreaLink, y: AreaLink) =>
    y.links - x.links || compare(x.area, y.area);
  for (const a of areas.values()) {
    a.uses.sort(byWeight);
    a.usedBy.sort(byWeight);
  }
  return areas;
}

export type CodeMapSummary = {
  files: number;
  links: number;
  folders: number;
  routes: number;
  serverFns: number;
  tables: number;
  packages: number;
  cycles: number;
};

export function summarize(g: CodeGraph): CodeMapSummary {
  const m = g.modules;
  const distinct = (pick: (x: GraphModule) => string[] | undefined) =>
    new Set(m.flatMap((x) => pick(x) ?? [])).size;
  return {
    files: m.length,
    links: g.links.length,
    folders: new Set(m.map((x) => x.area)).size,
    routes: m.filter((x) => x.route).length,
    serverFns: m.reduce((n, x) => n + (x.serverFns?.length ?? 0), 0),
    tables: distinct((x) => x.tables),
    packages: distinct((x) => x.packages),
    cycles: importCycles(g).length,
  };
}

/** Search over path, route, server functions, tables and database functions; best first. */
export function searchModules(
  g: CodeGraph,
  query: string,
  limit = 40,
): number[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored: { i: number; score: number }[] = [];
  g.modules.forEach((m, i) => {
    const path = m.path.toLowerCase();
    const base = path.slice(path.lastIndexOf("/") + 1);
    let score = -1;
    if (base.startsWith(q)) score = 0;
    else if (base.includes(q)) score = 1;
    else if (
      path.includes(q) ||
      (m.route &&
        (m.route.toLowerCase().includes(q) ||
          routeLabel(m.route).toLowerCase().includes(q)))
    )
      score = 2;
    else if (
      [...(m.serverFns ?? []), ...(m.tables ?? []), ...(m.rpcs ?? [])].some(
        (x) => x.toLowerCase().includes(q),
      )
    )
      score = 3;
    if (score >= 0) scored.push({ i, score });
  });
  return scored
    .sort(
      (a, b) =>
        a.score - b.score ||
        compare(g.modules[a.i]!.path, g.modules[b.i]!.path),
    )
    .slice(0, limit)
    .map((s) => s.i);
}

/** Groups a walk result by distance: [[distance, indexes sorted by path], ...]. */
export function byDistance(
  g: CodeGraph,
  walked: Map<number, number>,
): [number, number[]][] {
  const groups = new Map<number, number[]>();
  for (const [i, d] of walked) {
    const list = groups.get(d);
    if (list) list.push(i);
    else groups.set(d, [i]);
  }
  const path = (i: number) => g.modules[i]!.path;
  return [...groups.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([d, xs]) => [d, xs.sort((a, b) => compare(path(a), path(b)))]);
}

/** Routes (as URLs) among a set of files, sorted and without duplicates. */
export function routesOf(g: CodeGraph, files: Iterable<number>): string[] {
  const out = new Set<string>();
  for (const i of files) {
    const r = g.modules[i]?.route;
    if (r) out.add(routeLabel(r));
  }
  return [...out].sort((a, b) => a.localeCompare(b));
}

// ---------------------------------------------------------------------------
// Daily comparison (job summary and pull request body of the daily workflow)
// ---------------------------------------------------------------------------

export type CodeMapDiff = {
  before: CodeMapSummary | null;
  after: CodeMapSummary;
  added: string[];
  removed: string[];
  newCycles: string[][];
  /** Metrics the map on main did not collect (a version 1 map): shown, not compared. */
  unavailable: (keyof CodeMapSummary)[];
  top: { path: string; affected: number; direct: number }[];
};

/** What changed between two maps (the one on main and today's). */
export function diffCodeMaps(prev: CodeMap | null, next: CodeMap): CodeMapDiff {
  const after = buildGraph(next);
  const before = prev ? buildGraph(prev) : null;
  const cycleKeys = (g: CodeGraph) =>
    importCycles(g).map((c) => c.map((i) => g.modules[i]!.path));
  const oldCycles = new Set(
    before ? cycleKeys(before).map((c) => c.join("|")) : [],
  );
  const was = new Set(prev?.files.map((f) => f.path) ?? []);
  // Version 1 maps have no routes, server functions, tables, packages or link flags, so
  // those counts (and cycles, which depend on the flags) cannot be compared with them.
  const oldFormat = !!prev && !(prev.version >= 2);
  const unavailable: (keyof CodeMapSummary)[] = oldFormat
    ? ["routes", "serverFns", "tables", "packages", "cycles"]
    : [];
  const now = new Set(next.files.map((f) => f.path));
  return {
    before: before ? summarize(before) : null,
    after: summarize(after),
    added: prev
      ? [...now].filter((p) => !was.has(p)).sort((a, b) => a.localeCompare(b))
      : [],
    removed: prev
      ? [...was].filter((p) => !now.has(p)).sort((a, b) => a.localeCompare(b))
      : [],
    unavailable,
    newCycles:
      before && !oldFormat
        ? cycleKeys(after).filter((c) => !oldCycles.has(c.join("|")))
        : [],
    top: rankByImpact(after)
      .slice(0, 10)
      .map((r) => ({
        path: after.modules[r.index]!.path,
        affected: r.affected,
        direct: r.direct,
      })),
  };
}

const LIST_LIMIT = 40;
const list = (xs: string[]) =>
  xs
    .slice(0, LIST_LIMIT)
    .map((x) => `- \`${x}\``)
    .concat(
      xs.length > LIST_LIMIT ? [`- and ${xs.length - LIST_LIMIT} more`] : [],
    )
    .join("\n");

/** Markdown for the job summary and the daily pull request. Paths and counts only. */
export function diffMarkdown(d: CodeMapDiff, commit: string | null): string {
  const rows: [string, keyof CodeMapSummary][] = [
    ["Files", "files"],
    ["Import links", "links"],
    ["Folders", "folders"],
    ["Routes", "routes"],
    ["Server functions", "serverFns"],
    ["Tables used", "tables"],
    ["Outside packages", "packages"],
    ["Import cycles", "cycles"],
  ];
  const out = [
    `## Code map${commit ? ` (commit \`${commit.slice(0, 7)}\`)` : ""}`,
    "",
    d.before ? "| | On main | Today | Change |" : "| | Today |",
    d.before ? "|---|---:|---:|---:|" : "|---|---:|",
    ...rows.map(([label, key]) => {
      if (!d.before) return `| ${label} | ${d.after[key]} |`;
      if (d.unavailable.includes(key))
        return `| ${label} | n/a | ${d.after[key]} | n/a |`;
      const delta = d.after[key] - d.before[key];
      return `| ${label} | ${d.before[key]} | ${d.after[key]} | ${delta > 0 ? "+" : ""}${delta || "0"} |`;
    }),
    "",
  ];
  if (!d.before) out.push("No earlier map to compare with.", "");
  else if (d.unavailable.length)
    out.push(
      "n/a: the map on main is an older format that did not collect this.",
      "",
    );
  if (d.added.length)
    out.push(`### Files added (${d.added.length})`, "", list(d.added), "");
  if (d.removed.length)
    out.push(
      `### Files removed (${d.removed.length})`,
      "",
      list(d.removed),
      "",
    );
  if (d.newCycles.length)
    out.push(
      `### New import cycles (${d.newCycles.length})`,
      "",
      ...d.newCycles.map((c) => `- ${c.map((p) => `\`${p}\``).join(" → ")}`),
      "",
    );
  out.push(
    "### Most depended-on files",
    "",
    "| File | Files affected | Direct importers |",
    "|---|---:|---:|",
    ...d.top.map((t) => `| \`${t.path}\` | ${t.affected} | ${t.direct} |`),
    "",
  );
  return out.join("\n");
}
