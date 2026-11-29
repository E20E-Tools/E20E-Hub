// Proves the self-hosted app needs no Supabase: a real browser opens the public pages and the
// admin sign-in, and no request may go to a Supabase host (*.supabase.co / *.supabase.in).
// Run by CI (job "browser-e2e"), which also records the DNS lookups of the containers:
//   E2E_BASE_URL=http://localhost:8080 node selfhost/e2e/no-supabase.e2e.mjs
import { chromium } from "playwright-core";

const BASE = (process.env.E2E_BASE_URL ?? "http://localhost:8080").replace(
  /\/+$/,
  "",
);
const PAGES = [
  "/",
  "/?q=&cat=all",
  "/about",
  "/affiliates",
  "/consultations",
  "/courses",
  "/contact",
  "/product/archone",
  "/terms",
  "/admin",
];
const SUPABASE = /(^|\.)supabase\.(co|in|com|net)$/i;

const browser = await chromium.launch();
const hosts = new Map();
let failed = false;
for (const lang of ["ar", "en"]) {
  const context = await browser.newContext({
    locale: lang === "ar" ? "ar-SA" : "en-US",
  });
  await context.addInitScript((l) => {
    try {
      localStorage.setItem("e20e-language", l);
    } catch {
      /* storage blocked */
    }
  }, lang);
  const page = await context.newPage();
  page.on("request", (r) => {
    let host = "";
    try {
      host = new URL(r.url()).hostname;
    } catch {
      return;
    }
    if (!host) return;
    if (!hosts.has(host)) hosts.set(host, r.url());
  });
  for (const p of PAGES) {
    const res = await page
      .goto(BASE + p, { waitUntil: "networkidle", timeout: 60_000 })
      .catch((e) => e);
    if (res instanceof Error || !res || res.status() >= 500) {
      failed = true;
      console.error(
        `FAIL ${lang} ${p}: ${res instanceof Error ? res.message.split("\n")[0] : res?.status()}`,
      );
    } else console.log(`ok   ${lang} ${p} (${res.status()})`);
    await page.waitForTimeout(1500);
  }
  await context.close();
}
await browser.close();

console.log(
  `hosts the browser contacted: ${[...hosts.keys()].sort().join(", ")}`,
);
for (const [host, url] of hosts)
  if (SUPABASE.test(host)) {
    failed = true;
    console.error(`FAIL request to Supabase: ${url.slice(0, 120)}`);
  }
process.exit(failed ? 1 : 0);
