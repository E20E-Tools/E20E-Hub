// CI helper: rebuilds the catalog data (settings + products) that a page of OUR test server
// embeds for hydration, and prints it as JSON. Runs the page's inline scripts in a Node vm
// context; only for pages served by the CI's own build, never for third-party pages.
//   node selfhost/ci/page-data.mjs page.html > catalog.json
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(process.argv[2], "utf8");
const noop = () => {};
const sb = {
  console: { log: noop, warn: noop, error: noop },
  document: { currentScript: { remove: noop }, querySelector: () => null, getElementById: () => null, documentElement: { dataset: {} }, addEventListener: noop },
  addEventListener: noop,
  matchMedia: () => ({ matches: false }),
  location: new URL("http://localhost/"),
  URL,
  URLSearchParams,
  setTimeout: noop,
};
sb.self = sb.window = sb.globalThis = sb;
vm.createContext(sb);
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
  try {
    vm.runInContext(m[1], sb, { timeout: 2000 });
  } catch {
    /* scripts that need a real DOM */
  }
}
const seen = new Set();
let found = null;
(function walk(v, d) {
  if (found || !v || typeof v !== "object" || seen.has(v) || d > 12) return;
  seen.add(v);
  if (Array.isArray(v.products) && v.settings && typeof v.settings === "object") return void (found = v);
  for (const k of Object.keys(v)) walk(v[k], d + 1);
})(sb.$R, 0);
if (!found) {
  console.error("catalog data not found in the page");
  process.exit(1);
}
process.stdout.write(JSON.stringify(found));
