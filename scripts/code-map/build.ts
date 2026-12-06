// Builds diagrams/code-map.json (admin Settings → Code map & impact).
//
//   node scripts/code-map/build.ts [--codeflow <envelope.json>] [--out diagrams/code-map.json]
//        [--compare <previous map.json>] [--summary <markdown file>]
//
// Reads every mapped file under src/, scans its imports, and merges the function-call
// edges of a codeflow analysis envelope (https://github.com/braedonsaunders/codeflow,
// card/analyze.js run with --path src) when one is given. Runs on Node 24+ with type
// stripping and needs no installed dependencies. Table and database-function names are kept
// only when drizzle/migrations creates them. --summary appends a markdown comparison with
// --compare (the map on main) for the job summary and the daily pull request. Output is sorted and carries no timestamp
// of its own (only the date of the last commit that changed src/), so it changes only when
// the code does.
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import {
  buildCodeMap,
  isMappedFile,
  schemaNames,
  type CodeMap,
  type CodeflowEnvelope,
} from "../../src/lib/code-map.shared.ts";
import { diffCodeMaps, diffMarkdown } from "../../src/lib/code-map-graph.ts";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const root = process.cwd();
const out = arg("--out") ?? "diagrams/code-map.json";
const codeflowPath = arg("--codeflow");
const codeflowCommit = process.env.CODEFLOW_SHA?.trim() || null;

function walk(dir: string, found: string[]) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, found);
    else if (entry.isFile())
      found.push(relative(root, full).split(sep).join("/"));
  }
}

function git(args: string[]): string {
  try {
    return execFileSync("git", args, { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

const paths: string[] = [];
walk(join(root, "src"), paths);
const files = paths
  .filter(isMappedFile)
  .map((path) => ({ path, content: readFileSync(join(root, path), "utf8") }));

let codeflow: CodeflowEnvelope | null = null;
if (codeflowPath) {
  codeflow = JSON.parse(readFileSync(codeflowPath, "utf8")) as CodeflowEnvelope;
  if (codeflow.schemaVersion !== 1)
    throw new Error(
      `Unsupported codeflow schema version ${String(codeflow.schemaVersion)}`,
    );
}

const [commit = "", date = ""] = git([
  "log",
  "-1",
  "--format=%h %cs",
  "--",
  "src",
]).split(" ");

const migrations = join(root, "drizzle", "migrations");
const schema = schemaNames(
  existsSync(migrations)
    ? readdirSync(migrations)
        .filter((f) => f.endsWith(".sql"))
        .sort()
        .map((f) => readFileSync(join(migrations, f), "utf8"))
        .join("\n")
    : "",
);

const map = buildCodeMap({
  files,
  schema,
  codeflow,
  codeflowRoot: "src",
  source: {
    commit,
    date,
    codeflow: codeflow ? (codeflowCommit ?? "unknown") : null,
  },
});

/** One file or edge per line, so a daily diff shows exactly what changed. */
function serialize(m: CodeMap): string {
  const rows = (items: unknown[]) =>
    items.map((item) => "    " + JSON.stringify(item)).join(",\n");
  return [
    "{",
    `  "version": ${m.version},`,
    `  "source": ${JSON.stringify(m.source)},`,
    `  "files": [\n${rows(m.files)}\n  ],`,
    `  "edges": [\n${rows(m.edges)}\n  ]`,
    "}",
    "",
  ].join("\n");
}

mkdirSync(dirname(resolve(root, out)), { recursive: true });
writeFileSync(resolve(root, out), serialize(map));
const calls = map.edges.filter((e) => e.kinds.includes("call")).length;
if (codeflow && calls === 0) {
  // An envelope with no usable call edge means its format changed: fail rather than
  // publish a map that claims codeflow data it does not have.
  console.error("codeflow envelope produced no call edges; check its format.");
  process.exitCode = 1;
}
const summary = arg("--summary");
if (summary) {
  const compare = arg("--compare");
  let prev: CodeMap | null = null;
  if (compare && existsSync(compare)) {
    try {
      const parsed = JSON.parse(readFileSync(compare, "utf8")) as CodeMap;
      const isText = (x: unknown) => typeof x === "string";
      const record = (x: unknown): x is Record<string, unknown> =>
        typeof x === "object" && x !== null;
      // Every record must be usable: a broken entry would stop the summary later.
      if (
        Array.isArray(parsed?.files) &&
        Array.isArray(parsed?.edges) &&
        parsed.files.every((f: unknown) => record(f) && isText(f.path)) &&
        parsed.edges.every(
          (e: unknown) => record(e) && isText(e.from) && isText(e.to),
        )
      )
        prev = parsed;
      else console.log("Previous map malformed; comparing with nothing.");
    } catch {
      console.log("Previous map unreadable; comparing with nothing.");
    }
  }
  let diff;
  try {
    diff = diffCodeMaps(prev, map);
  } catch {
    console.log("Previous map could not be compared; comparing with nothing.");
    diff = diffCodeMaps(null, map);
  }
  appendFileSync(summary, diffMarkdown(diff, commit || null) + "\n");
}
console.log(
  `code map: ${map.files.length} files, ${map.edges.length} edges ` +
    `(${calls} with codeflow calls) from ${commit || "?"} ${date} → ${out}`,
);
