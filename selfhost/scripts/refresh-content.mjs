// Rebuilds the built-in content package (selfhost/content) from the public pages of the
// reference site, so a new installation keeps looking like it after the site changes:
//
//   node selfhost/scripts/refresh-content.mjs [https://www.e20e.tools] [selfhost/content]
//
// Reads, in a real browser (playwright-core + Chromium), the data each page embeds for the
// browser (window.$R), maps it back to table columns, and downloads the images those rows use.
// Only what the public pages show: no accounts, messages, requests or keys. Stops without
// writing anything when the data is not found or looks empty. Run by the "Refresh content
// package" workflow, which opens a pull request with the difference.
import { mkdir, readFile, rm, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const REF = (process.argv[2] ?? "https://www.e20e.tools").replace(/\/+$/, "");
const DEST = path.resolve(process.argv[3] ?? "selfhost/content");
const BUCKET = "library-assets";

// The columns of the package (as src/selfhost/server/content-transfer.ts exports them).
const COLUMNS = {
  site_settings: [
    "id",
    "display_title",
    "arabic_title",
    "description",
    "logo_url",
    "heading_font",
    "body_font",
    "colors",
    "categories",
    "footer_text",
    "description_en",
    "categories_en",
    "display_title_en",
    "footer_text_en",
    "navigation_items",
    "tagline",
    "tagline_en",
    "nav_style",
    "motion_enabled",
    "motion_speed",
    "motion_direction",
    "image_fit",
    "image_brightness",
    "image_contrast",
    "image_saturation",
    "image_sharpen",
    "mobile_nav_style",
    "feature_flags",
    "contact_info",
    "design_theme",
    "footer_links",
    "theme_customizations",
    "terms_content",
    "archy_greeting",
  ],
  products: [
    "id",
    "name",
    "category",
    "label",
    "description",
    "overview",
    "features",
    "url",
    "keywords",
    "coming_soon",
    "image_url",
    "image_alt",
    "sort_order",
    "version",
    "whats_new",
    "label_en",
    "description_en",
    "overview_en",
    "features_en",
    "image_alt_en",
    "whats_new_en",
    "github_url",
    "publication_date",
    "beneficiary_details",
    "services_enabled",
  ],
  affiliates: [
    "id",
    "title_ar",
    "title_en",
    "description_ar",
    "description_en",
    "image_url",
    "url",
    "sort_order",
  ],
  testimonials: [
    "id",
    "name",
    "role_ar",
    "role_en",
    "organization_ar",
    "organization_en",
    "quote_ar",
    "quote_en",
    "image_url",
    "sort_order",
    "published",
  ],
};
// Page field → column, where the name is not simply camelCase of the column.
const RENAME = {
  logoPath: "logo_url",
  imagePath: "image_url",
  terms: "terms_content",
  comingSoonSetting: "coming_soon",
};
const snake = (k) =>
  RENAME[k] ?? k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

function row(table, obj, extra = {}) {
  const out = {};
  // Renamed fields win: the page also carries e.g. imageUrl / logoUrl (short-lived signed links).
  const entries = Object.entries(obj).sort(
    ([a], [b]) => Number(a in RENAME) - Number(b in RENAME),
  );
  for (const [k, v] of entries) {
    const col = snake(k);
    if (!COLUMNS[table].includes(col)) continue;
    if (!(k in RENAME) && Object.values(RENAME).includes(col)) continue;
    out[col] = v;
  }
  if (table === "products") out.coming_soon = Boolean(out.coming_soon);
  if (out.publication_date === "") out.publication_date = null;
  return { ...out, ...extra };
}

/** Runs in the page: finds an object in the embedded data that satisfies `test`. */
async function find(page, url, kind) {
  await page.goto(url, { waitUntil: "networkidle", timeout: 90_000 });
  return page.evaluate((kind) => {
    const seen = new Set();
    const tests = {
      catalog: (v) =>
        Array.isArray(v.products) &&
        v.settings &&
        typeof v.settings === "object",
      affiliates: (v) => Array.isArray(v.affiliates),
      testimonials: (v) => Array.isArray(v.testimonials),
    };
    let found = null;
    (function walk(v, d) {
      if (found || !v || typeof v !== "object" || seen.has(v) || d > 14) return;
      seen.add(v);
      if (!Array.isArray(v) && tests[kind](v)) {
        found = v;
        return;
      }
      for (const k of Object.keys(v)) walk(v[k], d + 1);
    })(globalThis.$R, 0);
    return found ? JSON.parse(JSON.stringify(found)) : null;
  }, kind);
}

const browser = await chromium.launch();
const page = await browser.newPage({ locale: "ar-SA" });
// The page's inline data scripts run, its app bundle does not: once the app starts it takes
// the embedded data out of window.$R.
await page.route("**/*", (r) =>
  r.request().resourceType() === "script" ? r.abort() : r.continue(),
);
const catalog = await find(page, `${REF}/`, "catalog");
const aff = await find(page, `${REF}/affiliates`, "affiliates");
const tst = await find(page, `${REF}/testimonials`, "testimonials").catch(
  () => null,
);
await browser.close();

if (!catalog?.settings?.displayTitle || !catalog.products?.length)
  throw new Error(
    "site settings or products not found on the home page: nothing written",
  );
if (!aff)
  throw new Error("partner pages not found on /affiliates: nothing written");

const tables = {
  site_settings: [row("site_settings", catalog.settings, { id: true })],
  products: catalog.products.map((p) => row("products", p)),
  affiliates: aff.affiliates.map((a, i) =>
    row("affiliates", a, { sort_order: (i + 1) * 10 }),
  ),
  testimonials: (tst?.testimonials ?? []).map((t) => row("testimonials", t)),
};
for (const [t, rows] of Object.entries(tables))
  if (rows.some((r) => r.id === undefined || r.id === null))
    throw new Error(`${t}: a row without id`);

// Images: every library-assets path the rows mention, downloaded from the signed links the
// pages carry (only from the site's own storage host).
// Links also appear URL-encoded inside image-proxy addresses; decode what decodes.
const text = JSON.stringify([catalog, aff, tst]).replace(
  /(%[0-9a-f]{2})+/gi,
  (s) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  },
);
const links = new Map();
for (const m of text.matchAll(
  /https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/sign\/library-assets\/[^"\\\s]+/g,
)) {
  const u = m[0].split("&w=")[0];
  const name = decodeURIComponent(
    new URL(u).pathname.split("/library-assets/")[1] ?? "",
  );
  if (name) links.set(name, u);
}
const safe = (n) =>
  n.split("/").every((s) => s && s !== "." && s !== ".." && !/[\\\0]/.test(s));
const used = new Set();
(function walk(v) {
  if (typeof v === "string" && links.has(v)) used.add(v);
  else if (v && typeof v === "object") Object.values(v).forEach(walk);
})(tables);
for (const v of Object.values(catalog.settings.themeCustomizations ?? {}))
  if (
    v &&
    typeof v === "object" &&
    typeof v.aboutImage === "string" &&
    links.has(v.aboutImage)
  )
    used.add(v.aboutImage);

// An image the rows name but the pages give no signed link for (served another way): keep the
// file the package already has, so it never loses an image it still refers to.
const named = new Set();
(function walk(v, key) {
  if (typeof v === "string") {
    if (
      /^(logo_url|image_url|aboutImage)$/.test(key) &&
      /^[\w-]+\/[\w.-]+\.(png|jpe?g|webp|gif|avif)$/i.test(v)
    )
      named.add(v);
  } else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) walk(x, k);
})([tables, catalog.settings.themeCustomizations ?? {}], "");
const kept = new Map();
for (const name of [...named].filter((n) => !links.has(n))) {
  if (!safe(name)) throw new Error(`unsafe image name: ${name}`);
  const old = path.join(DEST, "files", BUCKET, ...name.split("/"));
  const bytes = await readFile(old).catch(() => null);
  if (!bytes)
    throw new Error(
      `image ${name}: no link on the pages and not in the package: nothing written`,
    );
  kept.set(name, bytes);
}

const tmp = `${DEST}.refresh`;
await rm(tmp, { recursive: true, force: true });
await mkdir(path.join(tmp, "files", BUCKET), { recursive: true });
const types = /^image\/(png|jpeg|webp|gif|avif)$/;
for (const name of [...used].sort()) {
  if (!safe(name)) throw new Error(`unsafe image name: ${name}`);
  const res = await fetch(links.get(name), {
    signal: AbortSignal.timeout(60_000),
  });
  const type = (res.headers.get("content-type") ?? "").split(";")[0];
  if (!res.ok || !types.test(type))
    throw new Error(`image ${name}: HTTP ${res.status} ${type}`);
  const file = path.join(tmp, "files", BUCKET, ...name.split("/"));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

for (const [name, bytes] of kept) {
  const file = path.join(tmp, "files", BUCKET, ...name.split("/"));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, bytes);
}

const day = new Date().toISOString().slice(0, 10);
const host = new URL(REF).host;
const pkg = { format: 1, source: `${host} public pages, ${day}`, tables };
await writeFile(
  path.join(tmp, "content.json"),
  `${JSON.stringify(pkg, null, 1)}\n`,
);
const readme = await readFile(path.join(DEST, "README.md"), "utf8").catch(
  () => null,
);
if (readme)
  await writeFile(
    path.join(tmp, "README.md"),
    readme.replace(
      /^Source: .*$/m,
      `Source: the public pages of ${host} on ${day} (the data each page embeds for the`,
    ),
  );
await rm(DEST, { recursive: true, force: true });
await rename(tmp, DEST);
console.log(
  `content package: ${Object.entries(tables)
    .map(([t, r]) => `${t} ${r.length}`)
    .join(", ")}, images ${used.size + kept.size} (${kept.size} kept)`,
);
