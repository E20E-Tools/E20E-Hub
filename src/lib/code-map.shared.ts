/**
 * Code map (admin Settings → Code map & impact). Pure helpers shared by the generator
 * (scripts/code-map/build.ts, run daily by .github/workflows/code-map.yml), the server
 * function that serves the map to admins, and the Settings screen.
 *
 * The map is a file-level dependency graph of src/: an edge `from → to` means "from imports
 * to"; codeflow's call analysis adds the functions of `to` that `from` calls. The impact of a
 * change to X is every file that reaches X by following edges: what may break if X changes.
 *
 * No Node or browser APIs here, and no `@/` imports, so Node can run the generator with
 * plain type stripping.
 */

export const CODE_MAP_VERSION = 1;

/** Architectural areas of the app, in display order. Rules: first match wins. */
export const CODE_MAP_COMPONENTS = [
  "shell",
  "pages",
  "api",
  "admin",
  "components",
  "ui",
  "studio",
  "themes",
  "serverFunctions",
  "server",
  "lib",
  "integrations",
  "selfhost",
] as const;
export type CodeMapComponent = (typeof CODE_MAP_COMPONENTS)[number];

export type CodeMapFile = {
  /** Repository path, e.g. "src/lib/catalog.ts". */
  path: string;
  component: CodeMapComponent;
  lines: number;
};

export type CodeMapEdge = {
  from: string;
  to: string;
  /** import: a static or dynamic import; call: codeflow also saw a function call. */
  kinds: ("import" | "call")[];
  /** Functions of `to` that `from` calls, as codeflow reported them (at most 6). */
  fns?: string[];
};

export type CodeMap = {
  version: number;
  source: {
    /** Last commit that changed src/, and its date (YYYY-MM-DD). */
    commit: string;
    date: string;
    /** codeflow commit used for the call analysis; null when only imports were scanned. */
    codeflow: string | null;
    /** codeflow call links dropped because no import confirms them (name matches). */
    unconfirmedCalls?: number;
  };
  files: CodeMapFile[];
  edges: CodeMapEdge[];
};

// ---------------------------------------------------------------------------
// Generator helpers
// ---------------------------------------------------------------------------

const CODE_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs"];

/** Source files the map covers: code under src/, without tests and generated files. */
export function isMappedFile(path: string): boolean {
  if (!path.startsWith("src/")) return false;
  if (!CODE_EXTENSIONS.some((ext) => path.endsWith(ext))) return false;
  if (path.endsWith(".d.ts")) return false;
  if (/\.(test|spec)\.[jt]sx?$/.test(path)) return false;
  if (path.startsWith("src/test/") || path.includes("/test/")) return false;
  return path !== "src/routeTree.gen.ts";
}

export function componentOf(path: string): CodeMapComponent {
  const p = path.replace(/^src\//, "");
  if (p.startsWith("routes/api/")) return "api";
  if (p.startsWith("routes/")) return "pages";
  if (p.startsWith("components/admin/")) return "admin";
  if (p.startsWith("components/ui/")) return "ui";
  if (p.startsWith("components/")) return "components";
  if (p.startsWith("studio/")) return "studio";
  if (p.startsWith("themes/")) return "themes";
  if (p.startsWith("lib/") && /\.functions\.[jt]sx?$/.test(p))
    return "serverFunctions";
  if (p.startsWith("lib/") && /\.server\.[jt]sx?$/.test(p)) return "server";
  if (p.startsWith("lib/")) return "lib";
  if (p.startsWith("integrations/")) return "integrations";
  if (p.startsWith("selfhost/")) return "selfhost";
  return "shell";
}

/** Strips comments so commented-out imports are not counted. Keeps strings intact. */
function stripComments(source: string): string {
  return source.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (match, str: string | undefined) => str ?? "",
  );
}

/** Module specifiers a file imports: static, side-effect, re-export and dynamic imports. */
export function scanImports(source: string): string[] {
  const code = stripComments(source);
  const found = new Set<string>();
  const patterns = [
    /\b(?:import|export)\s+(?:type\s+)?[^'";]*?\bfrom\s*["']([^"']+)["']/g,
    /\bimport\s*["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const pattern of patterns)
    for (const match of code.matchAll(pattern))
      if (match[1]) found.add(match[1]);
  return [...found].sort();
}

function normalize(parts: string[]): string {
  const out: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

/** Resolves a specifier to a mapped file path, or null (packages, assets, unknown files). */
export function resolveSpecifier(
  specifier: string,
  fromPath: string,
  known: ReadonlySet<string>,
): string | null {
  const spec = specifier.split("?")[0] ?? "";
  let base: string;
  if (spec.startsWith("@/")) base = "src/" + spec.slice(2);
  else if (spec.startsWith("./") || spec.startsWith("../"))
    base = normalize([...fromPath.split("/").slice(0, -1), ...spec.split("/")]);
  else return null;
  const candidates = [
    base,
    ...CODE_EXTENSIONS.map((ext) => base + ext),
    ...CODE_EXTENSIONS.map((ext) => base + "/index" + ext),
  ];
  // "./x.js" written for a TypeScript file x.ts.
  if (/\.(m?js|jsx)$/.test(base)) {
    const stem = base.replace(/\.(m?js|jsx)$/, "");
    candidates.push(stem + ".ts", stem + ".tsx");
  }
  return candidates.find((c) => known.has(c)) ?? null;
}

/** The part of a codeflow analysis envelope (card/analyze.js) the map reads. */
export type CodeflowEnvelope = {
  schemaVersion?: number;
  data?: {
    connections?: {
      source?: unknown;
      target?: unknown;
      fn?: unknown;
      kind?: unknown;
    }[];
  };
};

/**
 * Builds the map from the source files and, optionally, a codeflow envelope whose paths
 * are relative to `codeflowRoot` (e.g. "src"). Only paths, line counts, and function names
 * are kept: no file content, code, or findings ever leave the analysis job.
 */
export function buildCodeMap(input: {
  files: { path: string; content: string }[];
  source: CodeMap["source"];
  codeflow?: CodeflowEnvelope | null;
  codeflowRoot?: string;
}): CodeMap {
  const mapped = input.files
    .filter((f) => isMappedFile(f.path))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const known = new Set(mapped.map((f) => f.path));
  const edges = new Map<string, { kinds: Set<string>; fns: Set<string> }>();
  const edge = (from: string, to: string) => {
    const key = from + "\n" + to;
    let found = edges.get(key);
    if (!found) {
      found = { kinds: new Set(), fns: new Set() };
      edges.set(key, found);
    }
    return found;
  };

  for (const file of mapped)
    for (const spec of scanImports(file.content)) {
      const target = resolveSpecifier(spec, file.path, known);
      if (target && target !== file.path)
        edge(file.path, target).kinds.add("import");
    }

  let unconfirmed = 0;
  const prefix = input.codeflowRoot
    ? input.codeflowRoot.replace(/\/$/, "") + "/"
    : "";
  for (const conn of input.codeflow?.data?.connections ?? []) {
    // codeflow: source defines the function, target calls it. Markdown links are skipped.
    if (conn.kind !== undefined) continue;
    if (typeof conn.source !== "string" || typeof conn.target !== "string")
      continue;
    const definer = prefix + conn.source;
    const caller = prefix + conn.target;
    if (!known.has(definer) || !known.has(caller) || definer === caller)
      continue;
    // codeflow matches calls by function name, so a call with no import behind it is
    // mostly a same-name coincidence (key, label, row…). Calls only annotate a dependency
    // an import confirms; unconfirmed ones are counted, not mapped.
    const e = edges.get(caller + "\n" + definer);
    if (!e) {
      unconfirmed += 1;
      continue;
    }
    e.kinds.add("call");
    if (typeof conn.fn === "string" && conn.fn) e.fns.add(conn.fn);
  }

  return {
    version: CODE_MAP_VERSION,
    source: input.codeflow
      ? { ...input.source, unconfirmedCalls: unconfirmed }
      : input.source,
    files: mapped.map((f) => ({
      path: f.path,
      component: componentOf(f.path),
      lines: f.content ? f.content.split("\n").length : 0,
    })),
    edges: [...edges.entries()]
      .map(([key, value]) => {
        const [from = "", to = ""] = key.split("\n");
        const out: CodeMapEdge = {
          from,
          to,
          kinds: (["import", "call"] as const).filter((k) =>
            value.kinds.has(k),
          ),
        };
        const fns = [...value.fns].sort().slice(0, 6);
        if (fns.length) out.fns = fns;
        return out;
      })
      .sort((a, b) =>
        a.from === b.from ? (a.to < b.to ? -1 : 1) : a.from < b.from ? -1 : 1,
      ),
  };
}

// ---------------------------------------------------------------------------
// Queries used by the Settings screen
// ---------------------------------------------------------------------------

export type CodeMapIndex = {
  files: Map<string, CodeMapFile>;
  /** path → files it uses. */
  uses: Map<string, Set<string>>;
  /** path → files that use it. */
  usedBy: Map<string, Set<string>>;
};

export function indexCodeMap(map: CodeMap): CodeMapIndex {
  const files = new Map(map.files.map((f) => [f.path, f]));
  const uses = new Map<string, Set<string>>();
  const usedBy = new Map<string, Set<string>>();
  for (const f of map.files) {
    uses.set(f.path, new Set());
    usedBy.set(f.path, new Set());
  }
  for (const e of map.edges) {
    if (!files.has(e.from) || !files.has(e.to)) continue;
    uses.get(e.from)!.add(e.to);
    usedBy.get(e.to)!.add(e.from);
  }
  return { files, uses, usedBy };
}

/** Breadth-first walk; returns each reached path with its distance (cycles are safe). */
function reach(
  start: Iterable<string>,
  next: Map<string, Set<string>>,
): Map<string, number> {
  const seen = new Map<string, number>();
  const starts = new Set(start);
  let frontier = [...starts];
  let depth = 0;
  while (frontier.length) {
    depth += 1;
    const following: string[] = [];
    for (const path of frontier)
      for (const n of next.get(path) ?? []) {
        if (starts.has(n) || seen.has(n)) continue;
        seen.set(n, depth);
        following.push(n);
      }
    frontier = following;
  }
  return seen;
}

/** Every file that may be affected when one of `paths` changes, with its distance. */
export function impactOf(
  index: CodeMapIndex,
  paths: Iterable<string>,
): Map<string, number> {
  return reach(paths, index.usedBy);
}

/** Every file that `paths` rely on, directly or through other files. */
export function dependenciesOf(
  index: CodeMapIndex,
  paths: Iterable<string>,
): Map<string, number> {
  return reach(paths, index.uses);
}

export function filesOf(
  index: CodeMapIndex,
  component: CodeMapComponent,
): string[] {
  return [...index.files.values()]
    .filter((f) => f.component === component)
    .map((f) => f.path);
}

export type ComponentLink = {
  from: CodeMapComponent;
  to: CodeMapComponent;
  /** Number of file-level edges between the two areas. */
  count: number;
};

/** Edges between areas (self links left out), sorted by weight. */
export function componentLinks(index: CodeMapIndex): ComponentLink[] {
  const counts = new Map<string, number>();
  for (const [from, targets] of index.uses) {
    const a = index.files.get(from)!.component;
    for (const to of targets) {
      const b = index.files.get(to)!.component;
      if (a === b) continue;
      const key = a + ">" + b;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([key, count]) => {
      const [from, to] = key.split(">") as [CodeMapComponent, CodeMapComponent];
      return { from, to, count };
    })
    .sort(
      (x, y) => y.count - x.count || (x.from + x.to < y.from + y.to ? -1 : 1),
    );
}

/** Groups paths by area, in CODE_MAP_COMPONENTS order, each group sorted by path. */
export function groupByComponent(
  index: CodeMapIndex,
  paths: Iterable<string>,
): { component: CodeMapComponent; paths: string[] }[] {
  const groups = new Map<CodeMapComponent, string[]>();
  for (const p of paths) {
    const c = index.files.get(p)?.component;
    if (!c) continue;
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c)!.push(p);
  }
  return CODE_MAP_COMPONENTS.filter((c) => groups.has(c)).map((c) => ({
    component: c,
    paths: groups.get(c)!.sort(),
  }));
}

/** Case-insensitive search on the path; file-name matches first, then by usage. */
export function searchFiles(
  index: CodeMapIndex,
  query: string,
  limit = 12,
): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const name = (p: string) => p.slice(p.lastIndexOf("/") + 1).toLowerCase();
  return [...index.files.keys()]
    .filter((p) => p.toLowerCase().includes(q))
    .sort((a, b) => {
      const an = name(a).includes(q) ? 0 : 1;
      const bn = name(b).includes(q) ? 0 : 1;
      if (an !== bn) return an - bn;
      const used =
        (index.usedBy.get(b)?.size ?? 0) - (index.usedBy.get(a)?.size ?? 0);
      return used || (a < b ? -1 : 1);
    })
    .slice(0, limit);
}

/** Files of an area ordered by how many files their change would reach. */
export function mostCritical(
  index: CodeMapIndex,
  component: CodeMapComponent,
  limit = 8,
): { path: string; impact: number }[] {
  return filesOf(index, component)
    .map((path) => ({ path, impact: impactOf(index, [path]).size }))
    .sort((a, b) => b.impact - a.impact || (a.path < b.path ? -1 : 1))
    .slice(0, limit);
}
