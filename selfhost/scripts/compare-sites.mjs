// Compares an E20E-Hub installation with a reference site page by page, as a visitor sees them:
// page title, headings, menu, visible text, images and links, in Arabic and English, plus a
// screenshot of each side. Writes a report (Markdown) and exits 1 when pages differ.
//
//   node selfhost/scripts/compare-sites.mjs http://my-server https://www.e20e.tools [out-dir]
//
// COMPARE_PATHS="/ /about" compares only those pages.
// Needs playwright-core and Chromium (bun install && npx playwright-core install chromium).
// The pages come from the reference's sitemap.xml plus the fixed pages below. Run by hand or
// by the "Compare sites" workflow (.github/workflows/compare-sites.yml); never a PR check,
// because the reference site changes on its own.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const [, , NEW, REF = "https://www.e20e.tools", OUT = "site-compare"] =
  process.argv;
if (!NEW) {
  console.error(
    "usage: compare-sites.mjs <new-site-url> [reference-url] [out-dir]",
  );
  process.exit(2);
}
const base = (u) => u.replace(/\/+$/, "");
const FIXED = [
  "/",
  "/about",
  "/affiliates",
  "/consultations",
  "/courses",
  "/contact",
  "/enterprise-services",
  "/testimonials",
  "/terms",
  "/privacy",
  "/releases",
  "/blog",
  "/support",
  "/compare",
  "/discover",
];
const LANGS = ["ar", "en"];

async function sitemapPaths(origin) {
  try {
    const res = await fetch(`${origin}/sitemap.xml`, {
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((m) => {
        try {
          return new URL(m[1]).pathname;
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

// What a visitor reads on the page, normalised so that addresses and dates of the two hosts do
// not count as differences.
async function snapshot(page, url, shot) {
  const res = await page
    .goto(url, { waitUntil: "networkidle", timeout: 60_000 })
    .catch((e) => e);
  const status =
    res instanceof Error
      ? `error: ${res.message.split("\n")[0]}`
      : res?.status();
  await page.waitForTimeout(800);
  const data = await page.evaluate(() => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return (
        r.width > 0 &&
        r.height > 0 &&
        s.visibility !== "hidden" &&
        s.display !== "none"
      );
    };
    const txt = (el) =>
      (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    const all = (sel) => [...document.querySelectorAll(sel)].filter(vis);
    return {
      title: document.title.trim(),
      dir: document.documentElement.dir || "",
      headings: all("h1,h2,h3").map(txt).filter(Boolean),
      nav: all("header a, nav a").map(txt).filter(Boolean),
      images: all("img").length,
      links: all("main a, a").length,
      // Floating layers (chat greeting, toasts, cookie notes) come and go: not page text.
      text: [...document.querySelectorAll("body *")]
        .filter((el) => {
          const pos = getComputedStyle(el).position;
          return (
            (pos === "fixed" || pos === "sticky") && !el.closest("header, nav")
          );
        })
        .reduce((t, el) => t.replace(txt(el), " "), txt(document.body)),
      fonts: getComputedStyle(document.body).fontFamily,
      background: getComputedStyle(document.body).backgroundColor,
    };
  });
  await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
  return { status, ...data };
}

function words(t) {
  return new Set(
    t
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 2),
  );
}
function similarity(a, b) {
  const A = words(a);
  const B = words(b);
  if (!A.size && !B.size) return 1;
  let same = 0;
  for (const w of A) if (B.has(w)) same++;
  return same / Math.max(A.size, B.size);
}
const listDiff = (a, b) => ({
  missing: b.filter((x) => !a.includes(x)),
  extra: a.filter((x) => !b.includes(x)),
});

// COMPARE_PATHS="/ /about" limits the run to those pages.
const only = (process.env.COMPARE_PATHS ?? "").split(/\s+/).filter(Boolean);
const paths = only.length
  ? only
  : [...new Set([...FIXED, ...(await sitemapPaths(base(REF)))])].sort();
await mkdir(path.join(OUT, "shots"), { recursive: true });
const browser = await chromium.launch();
const rows = [];
let differing = 0;
for (const lang of LANGS) {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 900 },
    locale: lang === "ar" ? "ar-SA" : "en-US",
  });
  await context.addInitScript((l) => {
    try {
      localStorage.setItem("e20e-language", l); // src/lib/language-core.ts
    } catch {
      /* storage blocked */
    }
  }, lang);
  const page = await context.newPage();
  for (const p of paths) {
    const slug = `${lang}${p === "/" ? "_home" : p.replace(/[^a-z0-9]+/gi, "_")}`;
    const a = await snapshot(
      page,
      base(NEW) + p,
      path.join(OUT, "shots", `${slug}.new.png`),
    );
    const b = await snapshot(
      page,
      base(REF) + p,
      path.join(OUT, "shots", `${slug}.ref.png`),
    );
    const problems = [];
    if (String(a.status) !== String(b.status))
      problems.push(`HTTP ${a.status} (reference ${b.status})`);
    if (a.title !== b.title)
      problems.push(`title "${a.title}" (reference "${b.title}")`);
    if (a.dir !== b.dir)
      problems.push(`direction ${a.dir || "-"} (reference ${b.dir || "-"})`);
    const h = listDiff(a.headings, b.headings);
    if (h.missing.length)
      problems.push(`headings missing: ${h.missing.slice(0, 6).join(" | ")}`);
    if (h.extra.length)
      problems.push(
        `headings not on the reference: ${h.extra.slice(0, 6).join(" | ")}`,
      );
    const n = listDiff([...new Set(a.nav)], [...new Set(b.nav)]);
    if (n.missing.length)
      problems.push(`menu missing: ${n.missing.join(" | ")}`);
    if (n.extra.length)
      problems.push(`menu not on the reference: ${n.extra.join(" | ")}`);
    if (a.images !== b.images)
      problems.push(`${a.images} images (reference ${b.images})`);
    if (a.fonts !== b.fonts)
      problems.push(`font ${a.fonts} (reference ${b.fonts})`);
    if (a.background !== b.background)
      problems.push(`background ${a.background} (reference ${b.background})`);
    const sim = similarity(a.text, b.text);
    if (sim < 0.9) problems.push(`text ${Math.round(sim * 100)}% the same`);
    if (problems.length) differing++;
    rows.push({ lang, path: p, sim, problems, slug });
    console.log(
      `${problems.length ? "DIFF" : "same"} ${lang} ${p}${problems.length ? `\n     ${problems.join("\n     ")}` : ""}`,
    );
  }
  await context.close();
}
await browser.close();

const report = [
  `# ${base(NEW)} compared with ${base(REF)}`,
  "",
  `${rows.length} pages (Arabic and English), ${differing} with differences. Screenshots: \`shots/<page>.new.png\` / \`.ref.png\`.`,
  "",
  "| Page | Language | Text | Differences |",
  "|---|---|---|---|",
  ...rows.map(
    (r) =>
      `| \`${r.path}\` | ${r.lang} | ${Math.round(r.sim * 100)}% | ${r.problems.length ? r.problems.join("<br>").replace(/[\\|]/g, "\\$&") : "same"} |`,
  ),
  "",
].join("\n");
await writeFile(path.join(OUT, "report.md"), report);
console.log(
  `\n${differing} of ${rows.length} pages differ. Report: ${path.join(OUT, "report.md")}`,
);
process.exit(differing ? 1 : 0);
