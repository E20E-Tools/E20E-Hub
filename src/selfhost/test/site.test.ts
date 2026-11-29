// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const saved = new Map<string, string>();
vi.mock("../server/db", () => ({
  db: () => ({
    unsafe: async (q: string, p: string[] = []) => {
      if (q.startsWith("select key, value"))
        return p
          .filter((k) => saved.has(k))
          .map((key) => ({ key, value: saved.get(key)! }));
      if (q.startsWith("insert")) saved.set(p[0]!, p[1]!);
      return [];
    },
  }),
}));

beforeEach(async () => {
  saved.clear();
  vi.resetModules();
  vi.stubEnv(
    "APP_ENCRYPTION_KEY",
    "site-test-root-secret-long-enough-1234567890",
  );
  vi.stubEnv("DATABASE_URL", "postgres://x@localhost/x");
  vi.stubEnv("PUBLIC_HTTPS_PORT", "");
  vi.stubEnv("CADDY_HOST", "caddy");
});
afterEach(() => vi.unstubAllEnvs());

async function load(appUrl: string) {
  vi.stubEnv("APP_URL", appUrl);
  (await import("../server/config")).resetSelfhostConfig();
  return import("../server/site");
}
const visit = (url: string, headers: Record<string, string> = {}) =>
  new Request(url, { headers });

describe("site address", () => {
  it("names an IP's temporary address", async () => {
    const site = await load("https://hub.example.com");
    expect(site.temporaryName("5.222.5.198")).toBe("5-222-5-198.sslip.io");
    vi.stubEnv("PUBLIC_HTTPS_PORT", "8443");
    expect(site.urlFor("hub.example.com")).toBe("https://hub.example.com:8443");
  });

  it("lets Caddy get certificates only for this site's names", async () => {
    const site = await load("https://5-222-5-198.sslip.io");
    await site.loadSite();
    expect(site.tlsNameAllowed("5-222-5-198.sslip.io")).toBe(true);
    expect(site.tlsNameAllowed("1-2-3-4.sslip.io")).toBe(false); // another server's IP
    expect(site.tlsNameAllowed("evil.example.com")).toBe(false);
    // A visit by IP (through Caddy) makes that IP's temporary name allowed.
    site.siteRedirect(
      visit("http://9.9.9.9/", {
        host: "9.9.9.9",
        "x-forwarded-proto": "http",
      }),
    );
    expect(site.tlsNameAllowed("9-9-9-9.sslip.io")).toBe(true);
    // Private addresses never count.
    site.siteRedirect(
      visit("http://10.0.0.5/", {
        host: "10.0.0.5",
        "x-forwarded-proto": "http",
      }),
    );
    expect(site.tlsNameAllowed("10-0-0-5.sslip.io")).toBe(false);
  });

  it("redirects plain HTTP and other names to the HTTPS address", async () => {
    const site = await load("https://hub.example.com");
    const where = (r: Response | null) => r?.headers.get("location") ?? null;
    expect(
      where(
        site.siteRedirect(
          visit("http://5.222.5.198/about?x=1", {
            host: "5.222.5.198",
            "x-forwarded-proto": "http",
          }),
        ),
      ),
    ).toBe("https://hub.example.com/about?x=1");
    expect(
      where(
        site.siteRedirect(
          visit("https://5-222-5-198.sslip.io/", {
            host: "5-222-5-198.sslip.io",
            "x-forwarded-proto": "https",
          }),
        ),
      ),
    ).toBe("https://hub.example.com/");
    // Already right, a certificate challenge, health checks, or not through Caddy: untouched.
    expect(
      site.siteRedirect(
        visit("https://hub.example.com/", {
          host: "hub.example.com",
          "x-forwarded-proto": "https",
        }),
      ),
    ).toBeNull();
    expect(
      site.siteRedirect(
        visit("http://hub.example.com/.well-known/acme-challenge/t", {
          host: "hub.example.com",
          "x-forwarded-proto": "http",
        }),
      ),
    ).toBeNull();
    expect(
      site.siteRedirect(
        visit("http://hub.example.com/healthz", {
          host: "hub.example.com",
          "x-forwarded-proto": "http",
        }),
      ),
    ).toBeNull();
    expect(
      site.siteRedirect(
        visit("http://app:3000/api/public/jobs/x", { host: "app:3000" }),
      ),
    ).toBeNull();
  });

  it("does not redirect a local http:// installation", async () => {
    const site = await load("http://localhost:8080");
    expect(
      site.siteRedirect(
        visit("http://127.0.0.1:8080/", {
          host: "127.0.0.1:8080",
          "x-forwarded-proto": "http",
        }),
      ),
    ).toBeNull();
  });

  it("applies the address saved in the admin panel", async () => {
    saved.set(
      "site:host",
      JSON.stringify({
        host: "hub.example.org",
        base: "https://5-222-5-198.sslip.io",
      }),
    );
    const site = await load("https://5-222-5-198.sslip.io");
    await site.loadSite();
    expect(process.env["APP_URL"]).toBe("https://hub.example.org");
    expect(site.currentHost()).toBe("hub.example.org");
    // The installation's temporary name still identifies this server's IP.
    expect(site.tlsNameAllowed("5-222-5-198.sslip.io")).toBe(false);
  });

  it("lets a later setup.sh --address win over the panel", async () => {
    saved.set(
      "site:host",
      JSON.stringify({
        host: "hub.example.org",
        base: "https://5-222-5-198.sslip.io",
      }),
    );
    const site = await load("https://hub.new-choice.net");
    await site.loadSite();
    expect(site.currentHost()).toBe("hub.new-choice.net");
  });

  it("refuses a move to something that is not a domain", async () => {
    const site = await load("https://hub.example.com");
    await expect(site.changeSite("5.222.5.198")).rejects.toThrow(/domain/);
    await expect(site.changeSite("bad name")).rejects.toThrow(/domain/);
  });

  it("never redirects without the bundled Caddy (Kubernetes ingress)", async () => {
    vi.stubEnv("CADDY_HOST", "");
    const site = await load("https://hub.example.com");
    expect(
      site.siteRedirect(
        visit("http://hub.example.com/", {
          host: "hub.example.com",
          "x-forwarded-proto": "http",
        }),
      ),
    ).toBeNull();
  });
});
