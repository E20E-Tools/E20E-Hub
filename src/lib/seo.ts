/** Canonical public origin used by search engines and social previews. */
export const SITE_ORIGIN = "https://www.e20e.tools";
export const SITE_ORIGIN_META = "e20e-site-origin";

export function siteOrigin(): string {
  const address =
    typeof document === "undefined"
      ? process.env["APP_URL"]
      : document.querySelector<HTMLMetaElement>(
          `meta[name="${SITE_ORIGIN_META}"]`,
        )?.content;
  const url = address && URL.parse(address);
  return url && (url.protocol === "https:" || url.protocol === "http:")
    ? url.origin
    : SITE_ORIGIN;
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
