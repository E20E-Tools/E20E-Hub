// Builds diagrams/code-map.json (admin Settings → Code map & impact).
//
//   node scripts/code-map/build.ts [--codeflow <envelope.json>] [--out diagrams/code-map.json]
//
// Reads every mapped file under src/, scans its imports, and merges the function-call
// edges of a codeflow analysis envelope (https://github.com/braedonsaunders/codeflow,
// card/analyze.js run with --path src) when one is given. Runs on Node 24+ with type
// stripping and needs no installed dependencies. Output is sorted and carries no timestamp
// of its own (only the date of the last commit that changed src/), so it changes only when
// the code does.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import {
  buildCodeMap,
  isMappedFile,
  type CodeMap,
  type CodeflowEnvelope,
} from "../../src/lib/code-map.shared.ts";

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

const map = buildCodeMap({
  files,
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
console.log(
  `code map: ${map.files.length} files, ${map.edges.length} edges ` +
    `(${calls} with codeflow calls) from ${commit || "?"} ${date} → ${out}`,
);
