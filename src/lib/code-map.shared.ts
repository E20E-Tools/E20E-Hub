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

export const CODE_MAP_VERSION = 2;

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

/** Kind of file, from its path and contents (as in the Radar component map). */
export const CODE_MAP_KINDS = [
  "route",
  "component",
  "hook",
  "server-functions",
  "server",
  "integration",
  "module",
] as const;
export type CodeMapKind = (typeof CODE_MAP_KINDS)[number];

export type CodeMapFile = {
  /** Repository path, e.g. "src/lib/catalog.ts". */
  path: string;
  component: CodeMapComponent;
  lines: number;
  kind?: CodeMapKind;
  /** Route path from createFileRoute, for files under routes/. */
  route?: string;
  /** Exported server functions (createServerFn). */
  serverFns?: string[];
  /** Tables and views read or written with `.from("…")`, checked against the migrations. */
  tables?: string[];
  /** Database functions called with `.rpc("…")`, checked against the migrations. */
  rpcs?: string[];
  /** Outside packages imported. */
  packages?: string[];
};

/** Edge flags: bit 1 = only loaded on demand (dynamic import), bit 2 = types only. */
export const LINK_DYNAMIC = 1;
export const LINK_TYPE_ONLY = 2;

export type CodeMapEdge = {
  from: string;
  to: string;
  /** import: a static or dynamic import; call: codeflow also saw a function call. */
  kinds: ("import" | "call")[];
  /** Functions of `to` that `from` calls, as codeflow reported them (at most 6). */
  fns?: string[];
  /** LINK_DYNAMIC | LINK_TYPE_ONLY; absent when the import is a plain static one. */
  flags?: number;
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

/**
 * Two views of a source file with the same length: `code` has comments blanked out;
 * `masked` also blanks the contents of string literals (quotes stay). Patterns are matched
 * on `masked`, so text inside a string is never read as syntax, and the literal a match
 * points at is then read from `code`.
 */
function lexSource(source: string): { code: string; masked: string } {
  let code = "";
  let masked = "";
  const blank = (x: string) => x.replace(/[^\n]/g, " ");
  const token =
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
  let last = 0;
  for (const m of source.matchAll(token)) {
    const before = source.slice(last, m.index);
    code += before;
    masked += before;
    if (m[1]) {
      code += m[1];
      masked += m[1][0] + blank(m[1].slice(1, -1)) + m[1].slice(-1);
    } else {
      code += blank(m[0]);
      masked += blank(m[0]);
    }
    last = m.index + m[0].length;
  }
  code += source.slice(last);
  masked += source.slice(last);
  return { code, masked };
}

/** Contents and end offset of the string literal whose opening quote is at `at`. */
function literalAt(
  code: string,
  at: number,
): { value: string; end: number } | null {
  const quote = code[at];
  if (quote !== '"' && quote !== "'" && quote !== "`") return null;
  let i = at + 1;
  while (i < code.length && code[i] !== quote) i += code[i] === "\\" ? 2 : 1;
  if (i >= code.length) return null;
  return { value: code.slice(at + 1, i), end: i + 1 };
}

export type ImportFact = { spec: string; dynamic: boolean; typeOnly: boolean };

/**
 * Imports of a file with how they load: static, side-effect and re-export imports, dynamic
 * `import()` (loaded on demand) and type-only imports (`import type`, `import { type A }`,
 * `typeof import("x")` and `import("x").T` in a type).
 */
export function scanImportFacts(source: string): ImportFact[] {
  const { code, masked } = lexSource(source);
  const found: ImportFact[] = [];
  const quoteBefore = (m: RegExpMatchArray) => m.index! + m[0].length - 1;
  const statement = /\b(import|export)\s+(type\s+)?([^'";`]*?)\bfrom\s*["']/g;
  for (const m of masked.matchAll(statement)) {
    const [, word, typeWord, clause = ""] = m;
    const spec = literalAt(code, quoteBefore(m))?.value;
    if (!spec) continue;
    const named = /^\s*\{([^}]*)\}\s*$/.exec(clause);
    const allTypes =
      !!named &&
      named[1]!
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .every((x) => x.startsWith("type "));
    const hasNames = !!named && named[1]!.trim() !== "";
    found.push({
      spec,
      dynamic: false,
      typeOnly: !!typeWord || (word === "import" && allTypes && hasNames),
    });
  }
  for (const m of masked.matchAll(/(?<![.\w$])import\s*["']/g)) {
    const spec = literalAt(code, quoteBefore(m))?.value;
    if (spec) found.push({ spec, dynamic: false, typeOnly: false });
  }
  for (const m of masked.matchAll(
    /(\btypeof\s+)?(?<![.\w$])import\s*\(\s*["']/g,
  )) {
    const lit = literalAt(code, quoteBefore(m));
    if (!lit?.value) continue;
    // The call may pass options after the specifier, with calls of their own:
    // import("./b", makeOptions(get())). Find its closing parenthesis by depth.
    let i = lit.end;
    if (!/^\s*[,)]/.test(masked.slice(i))) continue;
    for (let depth = 1; i < masked.length && depth > 0; i++) {
      if (masked[i] === "(") depth++;
      else if (masked[i] === ")") depth--;
    }
    const after = /^\s*(\.\s*([A-Za-z_$][\w$]*))?/.exec(masked.slice(i))!;
    // `typeof import("x")` is a type, and so is `import("x").T`: at run time a promise
    // has no member other than then, catch and finally. `import("x")` loads on demand.
    const member = after[2];
    const typeOnly =
      !!m[1] || (!!member && !/^(then|catch|finally)$/.test(member));
    found.push({ spec: lit.value, dynamic: !typeOnly, typeOnly });
  }
  return found;
}

/** Module specifiers a file imports: static, side-effect, re-export and dynamic imports. */
export function scanImports(source: string): string[] {
  return [...new Set(scanImportFacts(source).map((f) => f.spec))].sort((a, b) =>
    a.localeCompare(b),
  );
}

const NAME = /^[A-Za-z_$][\w$]{0,80}$/;
const IDENT = /^[a-z_][a-z0-9_]{0,62}$/;
const ROUTE_PATH = /^\/[\w$./[\]-]{0,120}$/;

/** Named facts of one file. Only identifiers and route paths: never source text. */
export function scanFileFacts(source: string): {
  route: string | null;
  serverFns: string[];
  tables: string[];
  rpcs: string[];
} {
  const { code, masked } = lexSource(source);
  const literalEndingAt = (m: RegExpMatchArray) =>
    literalAt(code, m.index! + m[0].length - 1)?.value ?? "";
  const routeMatch = /\bcreateFileRoute\(\s*["'`]/.exec(masked);
  const route = routeMatch ? literalEndingAt(routeMatch) || null : null;
  const serverFns: string[] = [];
  for (const m of masked.matchAll(
    /\bexport\s+const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*createServerFn\b/g,
  ))
    if (NAME.test(m[1]!)) serverFns.push(m[1]!);
  const tables: string[] = [];
  const rpcs: string[] = [];
  for (const m of masked.matchAll(/\.(from|rpc)\(\s*["'`]/g)) {
    const name = literalEndingAt(m);
    if (!IDENT.test(name)) continue;
    (m[1] === "from" ? tables : rpcs).push(name);
  }
  return {
    route: route && ROUTE_PATH.test(route) ? route : null,
    serverFns,
    tables,
    rpcs,
  };
}

/** Kind of a mapped file from its path (server functions are detected from its contents). */
export function kindOf(path: string): CodeMapKind {
  const p = path.replace(/^src\//, "");
  const base = p.slice(p.lastIndexOf("/") + 1);
  if (p.startsWith("routes/")) return "route";
  if (/\.functions\.[jt]sx?$/.test(base)) return "server-functions";
  if (
    /\.server\.[jt]sx?$/.test(base) ||
    p === "server.ts" ||
    p.includes("/server/")
  )
    return "server";
  if (p.startsWith("hooks/") || /^use[A-Z-]/.test(base)) return "hook";
  if (p.startsWith("integrations/")) return "integration";
  if (base.endsWith(".tsx") || base.endsWith(".jsx")) return "component";
  return "module";
}

/** "@scope/name/sub" -> "@scope/name"; "name/sub" -> "name". Built-ins and aliases are not packages. */
export function packageName(spec: string): string | null {
  if (/^(node:|virtual:|bun:|@\/|~\/|\.|\/)/.test(spec)) return null;
  const parts = spec.split("?")[0]!.split("/");
  const name = spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]!;
  return /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/i.test(name) ? name : null;
}

/**
 * SQL with comments turned into spaces and string contents emptied, as PostgreSQL reads it:
 * a commented-out CREATE creates nothing, and neither does one written inside a string.
 * Handles nested block comments, '' and E'\'' escapes, and $$ / $tag$ dollar quotes.
 * Quoted identifiers ("public"."x") are kept.
 */
function sqlWithoutCommentsAndStrings(sql: string): string {
  let out = "";
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const c = sql[i]!;
    const next = sql[i + 1];
    if (c === "-" && next === "-") {
      const end = sql.indexOf("\n", i);
      i = end < 0 ? n : end;
      out += " ";
    } else if (c === "/" && next === "*") {
      let depth = 1;
      i += 2;
      while (i < n && depth > 0) {
        const pair = sql.slice(i, i + 2);
        if (pair === "/*" || pair === "*/") {
          depth += pair === "/*" ? 1 : -1;
          i += 2;
        } else i++;
      }
      out += " ";
    } else if (c === "$" && /^\$(?:[A-Za-z_][\w]*)?\$/.test(sql.slice(i))) {
      const tag = /^\$(?:[A-Za-z_][\w]*)?\$/.exec(sql.slice(i))![0];
      const end = sql.indexOf(tag, i + tag.length);
      i = end < 0 ? n : end + tag.length;
      out += "''";
    } else if (c === "'") {
      // E'…' strings take backslash escapes; every string doubles '' for a quote.
      const escapes =
        /[eE]/.test(sql[i - 1] ?? "") && !/\w/.test(sql[i - 2] ?? "");
      i++;
      while (i < n) {
        if (escapes && sql[i] === "\\") i += 2;
        else if (sql[i] === "'" && sql[i + 1] === "'") i += 2;
        else if (sql[i] === "'") break;
        else i++;
      }
      i++;
      out += "''";
    } else if (c === '"') {
      const end = sql.indexOf('"', i + 1);
      const stop = end < 0 ? n : end + 1;
      out += sql.slice(i, stop);
      i = stop;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** Table, view and function names of schema public, from SQL migrations. */
export function schemaNames(sql: string): {
  relations: Set<string>;
  functions: Set<string>;
} {
  const relations = new Set<string>();
  const functions = new Set<string>();
  // An optional schema qualifier and the name, each optionally quoted: public.x, "public"."x".
  const qualified = String.raw`(?:("?)([a-z_][a-z0-9_]*)\1\s*\.\s*)?("?)([a-z_][a-z0-9_]*)\3`;
  const rel = new RegExp(
    String.raw`CREATE\s+(?:OR\s+REPLACE\s+)?(?:UNLOGGED\s+)?(?:TABLE|VIEW|MATERIALIZED\s+VIEW)\s+(?:IF\s+NOT\s+EXISTS\s+)?` +
      qualified,
    "gi",
  );
  const fn = new RegExp(
    String.raw`CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+` +
      qualified +
      String.raw`\s*\(`,
    "gi",
  );
  const add = (into: Set<string>, m: RegExpMatchArray) => {
    const schema = m[2]?.toLowerCase();
    if (schema === undefined || schema === "public")
      into.add(m[4]!.toLowerCase());
  };
  const code = sqlWithoutCommentsAndStrings(sql);
  for (const m of code.matchAll(rel)) add(relations, m);
  for (const m of code.matchAll(fn)) add(functions, m);
  return { relations, functions };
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
  /** Tables, views and database functions that exist (schemaNames of the migrations). */
  schema?: { relations: Set<string>; functions: Set<string> };
}): CodeMap {
  const mapped = input.files
    .filter((f) => isMappedFile(f.path))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const known = new Set(mapped.map((f) => f.path));
  type EdgeAcc = {
    kinds: Set<string>;
    fns: Set<string>;
    loads: { static: boolean; dynamic: boolean };
  };
  const edges = new Map<string, EdgeAcc>();
  const edge = (from: string, to: string, imp: ImportFact) => {
    const key = from + "\n" + to;
    let found = edges.get(key);
    if (!found) {
      found = {
        kinds: new Set(),
        fns: new Set(),
        loads: { static: false, dynamic: false },
      };
      edges.set(key, found);
    }
    // How the target loads at run time; type-only references load nothing.
    if (!imp.typeOnly) found.loads[imp.dynamic ? "dynamic" : "static"] = true;
    return found;
  };
  // Several imports of one file: static if any value import is static, else on demand if any
  // is dynamic, else types only.
  const flagsOf = ({ loads }: EdgeAcc) =>
    loads.static ? 0 : loads.dynamic ? LINK_DYNAMIC : LINK_TYPE_ONLY;

  const packages = new Map<string, Set<string>>();
  for (const file of mapped)
    for (const imp of scanImportFacts(file.content)) {
      const target = resolveSpecifier(imp.spec, file.path, known);
      if (target) {
        if (target !== file.path)
          edge(file.path, target, imp).kinds.add("import");
        continue;
      }
      const name = packageName(imp.spec);
      if (!name) continue;
      if (!packages.has(file.path)) packages.set(file.path, new Set());
      packages.get(file.path)!.add(name);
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
    files: mapped.map((f) => {
      const facts = scanFileFacts(f.content);
      const sorted = (xs: Iterable<string>) =>
        [...new Set(xs)].sort((a, b) => a.localeCompare(b));
      const out: CodeMapFile = {
        path: f.path,
        component: componentOf(f.path),
        lines: f.content ? f.content.split("\n").length : 0,
        kind: facts.serverFns.length ? "server-functions" : kindOf(f.path),
      };
      // A route file may also export server functions: it stays a route.
      if (facts.route && kindOf(f.path) === "route") out.route = facts.route;
      if (facts.serverFns.length) out.serverFns = sorted(facts.serverFns);
      const schema = input.schema;
      if (schema) {
        const tables = sorted(
          facts.tables.filter((x) => schema.relations.has(x)),
        );
        if (tables.length) out.tables = tables;
        const rpcs = sorted(facts.rpcs.filter((x) => schema.functions.has(x)));
        if (rpcs.length) out.rpcs = rpcs;
      }
      const pkgs = packages.get(f.path);
      if (pkgs?.size) out.packages = sorted(pkgs);
      return out;
    }),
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
        const fns = [...value.fns]
          .sort((a, b) => a.localeCompare(b))
          .slice(0, 6);
        if (fns.length) out.fns = fns;
        const flags = flagsOf(value);
        if (flags) out.flags = flags;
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
    paths: groups.get(c)!.sort((a, b) => a.localeCompare(b)),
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
