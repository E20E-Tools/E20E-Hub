/** Canonical public origin used by search engines and social previews. */
export const SITE_ORIGIN = "https://www.e20e.tools";

function siteOrigin(): string {
  const address =
    typeof window === "undefined"
      ? process.env["APP_URL"]
      : window.location.origin;
  if (address) {
    const url = URL.parse(address);
    if (url && (url.protocol === "https:" || url.protocol === "http:"))
      return url.origin;
  }
  return SITE_ORIGIN;
}

/** Builds a self-referencing absolute URL without visitor query parameters. */
export function pageUrl(path: string): string {
  const origin = siteOrigin();
  const url = new URL(path, origin);
  if (!path.startsWith("/") || url.origin !== origin)
    throw new Error("Invalid page path");
  return url.toString();
}

export function robotsText(): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /my-requests",
    "Disallow: /reset-password",
    "",
    `Sitemap: ${pageUrl("/sitemap.xml")}`,
    "",
  ].join("\n");
}
