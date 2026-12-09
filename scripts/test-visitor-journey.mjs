import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:4175");
assert(
  ["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname),
  "Run against a disposable local database; this test submits a request.",
);

const browser = await chromium.launch({
  executablePath: process.env["CHROMIUM_EXECUTABLE_PATH"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await page.goto(new URL("/?lang=ar", origin).href, {
    waitUntil: "networkidle",
  });
  await page
    .locator("html[lang='ar'][dir='rtl']")
    .waitFor({ state: "attached" });
  await page
    .getByRole("link", { name: "استعرض الأدوات المتاحة" })
    .press("Enter");
  await page.waitForURL((url) => url.hash === "#catalog");
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );

  const compareButtons = page
    .locator("#catalog")
    .getByRole("button", { name: /^قارن:/ });
  await compareButtons.nth(1).press("Enter");
  await compareButtons.nth(0).press("Enter");
  await page
    .locator("#catalog")
    .getByRole("link", { name: "قارن", exact: true })
    .press("Enter");
  await page.waitForURL("**/compare?**");
  const table = page.getByRole("table");
  await table.waitFor();
  assert.equal(await table.getByRole("columnheader").count(), 3);
  const selected = new URL(page.url()).searchParams.get("ids")?.split(",")[0];
  assert(selected, "comparison carries the selected product IDs");

  const request = new URL("/request", origin);
  request.searchParams.set("type", "general");
  request.searchParams.set("product", selected);
  await page.goto(request.href, { waitUntil: "networkidle" });
  await page.locator("#request-name").fill("مختبر رحلة الزائر");
  await page.locator("#request-email").fill("visitor@example.test");
  await page
    .locator("#request-need")
    .fill(
      "طلب تجريبي للتحقق من سير المقارنة وإرسال الطلب في قاعدة اختبار محلية.",
    );
  await page
    .getByRole("button", { name: "مراجعة الطلب", exact: true })
    .press("Enter");
  const confirm = page.getByRole("button", {
    name: "تأكيد وإرسال مرة واحدة",
    exact: true,
  });
  try {
    await confirm.press("Enter", { timeout: 10_000 });
  } catch (error) {
    const formStatus = await page.locator("form").evaluate((form) => ({
      error: form.querySelector("[role=alert]")?.textContent,
      invalid: [...form.querySelectorAll(":invalid")].map((field) => field.id),
    }));
    throw new Error(
      `Request review did not open: ${JSON.stringify(formStatus)}`,
      { cause: error },
    );
  }
  await page
    .getByRole("button", { name: "نسخ رقم الطلب", exact: true })
    .waitFor();
  console.log(
    "Arabic mobile journey passed: catalog, comparison and request receipt.",
  );
} finally {
  await browser.close();
}
