// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const saved = new Map<string, string>();
vi.mock("../server/db", () => ({
  db: () => ({
    unsafe: async (q: string, p: string[] = []) => {
      if (q.startsWith("select value"))
        return saved.has(p[0]!) ? [{ value: saved.get(p[0]!)! }] : [];
      if (q.startsWith("insert")) saved.set(p[0]!, p[1]!);
      return [];
    },
  }),
}));

beforeEach(() => {
  saved.clear();
  vi.resetModules();
  vi.stubEnv(
    "APP_ENCRYPTION_KEY",
    "site-test-root-secret-long-enough-1234567890",
  );
  vi.stubEnv("DATABASE_URL", "postgres://x@localhost/x");
  vi.stubEnv("PUBLIC_HTTPS_PORT", "");
  vi.stubEnv("CADDY_HOST", "caddy");
  vi.stubEnv("TRUST_CLOUDFLARE", "");
  vi.stubEnv("TRUST_PROXY_HOPS", "");
});
afterEach(() => vi.unstubAllEnvs());

async function load(appUrl: string) {
  vi.stubEnv("APP_URL", appUrl);
  (await import("../server/config")).resetSelfhostConfig();
  const site = await import("../server/site");
  await site.loadSite();
  return site;
}
const visit = (url: string, host: string, proto?: string) =>
  new Request(url, {
    headers: proto ? { host, "x-forwarded-proto": proto } : { host },
  });
const where = (r: Response | null) => r?.headers.get("location") ?? null;

describe("site address", () => {
  it("names an IP's temporary address", async () => {
    const site = await load("https://hub.example.com");
    expect(site.temporaryName("5.222.5.198")).toBe("5-222-5-198.sslip.io");
    vi.stubEnv("PUBLIC_HTTPS_PORT", "8443");
    expect(site.urlFor("hub.example.com")).toBe("https://hub.example.com:8443");
  });

  it("lets Caddy get certificates only for names an administrator chose", async () => {
    const site = await load("https://5-222-5-198.sslip.io");
    expect(site.tlsNameAllowed("5-222-5-198.sslip.io")).toBe(true);
    expect(site.tlsNameAllowed("1-2-3-4.sslip.io")).toBe(false);
    expect(site.tlsNameAllowed("evil.example.com")).toBe(false);
    // A visitor's Host header never adds a name.
    site.siteRedirect(visit("http://9.9.9.9/", "9.9.9.9", "http"));
    expect(site.tlsNameAllowed("9-9-9-9.sslip.io")).toBe(false);
  });

  it("sends plain HTTP and other names to the HTTPS address, without caching", async () => {
    const site = await load("https://hub.example.com");
    const r = site.siteRedirect(
      visit("http://5.222.5.198/about?x=1", "5.222.5.198", "http"),
    );
    expect(r?.status).toBe(307);
    expect(r?.headers.get("cache-control")).toBe("no-store");
    expect(where(r)).toBe("https://hub.example.com/about?x=1");
    expect(
      where(
        site.siteRedirect(
          visit("https://old.example.com/", "old.example.com", "https"),
        ),
      ),
    ).toBe("https://hub.example.com/");
    // Already right, a certificate challenge, health checks, or not through Caddy: untouched.
    expect(
      site.siteRedirect(
        visit("https://hub.example.com/", "hub.example.com", "https"),
      ),
    ).toBeNull();
    expect(
      site.siteRedirect(
        visit(
          "http://hub.example.com/.well-known/acme-challenge/t",
          "hub.example.com",
          "http",
        ),
      ),
    ).toBeNull();
    expect(
      site.siteRedirect(
        visit("http://hub.example.com/healthz", "hub.example.com", "http"),
      ),
    ).toBeNull();
    expect(
      site.siteRedirect(visit("http://app:3000/api/public/jobs/x", "app:3000")),
    ).toBeNull();
  });

  it("does not send plain HTTP to HTTPS behind another TLS proxy (Cloudflare)", async () => {
    vi.stubEnv("TRUST_CLOUDFLARE", "true");
    const site = await load("https://hub.example.com");
    expect(
      site.siteRedirect(
        visit("http://hub.example.com/", "hub.example.com", "http"),
      ),
    ).toBeNull();
  });

  it("does not redirect before the saved address is known", async () => {
    vi.stubEnv("APP_URL", "https://hub.example.com");
    (await import("../server/config")).resetSelfhostConfig();
    const site = await import("../server/site");
    expect(
      site.siteRedirect(
        visit("http://x.example.com/", "x.example.com", "http"),
      ),
    ).toBeNull();
  });

  it("does not redirect a local http:// installation", async () => {
    const site = await load("http://localhost:8080");
    expect(
      site.siteRedirect(
        visit("http://127.0.0.1:8080/", "127.0.0.1:8080", "http"),
      ),
    ).toBeNull();
  });

  it("applies the panel address and keeps earlier ones allowed, so they redirect", async () => {
    saved.set(
      "site:host",
      JSON.stringify({
        host: "hub.example.org",
        base: "https://5-222-5-198.sslip.io",
        previous: ["5-222-5-198.sslip.io"],
      }),
    );
    const site = await load("https://5-222-5-198.sslip.io");
    expect(process.env["APP_URL"]).toBe("https://hub.example.org");
    expect(site.currentHost()).toBe("hub.example.org");
    expect(site.tlsNameAllowed("5-222-5-198.sslip.io")).toBe(true);
    expect(site.tlsNameAllowed("hub.example.org")).toBe(true);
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
    expect(site.currentHost()).toBe("hub.new-choice.net");
    expect(site.tlsNameAllowed("hub.example.org")).toBe(false);
  });

  it("never redirects without the bundled Caddy (Kubernetes ingress)", async () => {
    vi.stubEnv("CADDY_HOST", "");
    const site = await load("https://hub.example.com");
    expect(
      site.siteRedirect(
        visit("http://hub.example.com/", "hub.example.com", "http"),
      ),
    ).toBeNull();
  });

  it("refuses a move to something that is not a domain", async () => {
    const site = await load("https://hub.example.com");
    await expect(site.changeSite("5.222.5.198")).rejects.toThrow(/domain/);
    await expect(site.changeSite("bad name")).rejects.toThrow(/domain/);
  });

  it("takes the address of a Cloudflare quick tunnel (Kubernetes without a domain)", async () => {
    vi.stubEnv("CADDY_HOST", "");
    vi.stubEnv("SITE_TUNNEL_URL", "http://ea-hub-tunnel:2000/quicktunnel");
    let answer: unknown = { hostname: "" };
    const fetchMock = vi.fn(async () => Response.json(answer));
    vi.stubGlobal("fetch", fetchMock);
    try {
      // Not ready yet: the deployment's placeholder stays.
      const site = await load("http://ea-hub:80");
      const { selfhostConfig } = await import("../server/config");
      expect(selfhostConfig().appUrl).toBe("http://ea-hub:80");
      answer = { hostname: "Velvet-Paid-Words.trycloudflare.com" };
      await site.loadSite();
      expect(selfhostConfig().appUrl).toBe(
        "https://velvet-paid-words.trycloudflare.com",
      );
      expect(process.env["SUPABASE_URL"]).toBe(
        "https://velvet-paid-words.trycloudflare.com",
      );
      // Only a quick-tunnel name is taken.
      answer = { hostname: "evil.example.com" };
      await site.loadSite();
      expect(selfhostConfig().appUrl).toBe(
        "https://velvet-paid-words.trycloudflare.com",
      );
      expect(fetchMock).toHaveBeenCalledWith(
        "http://ea-hub-tunnel:2000/quicktunnel",
        expect.anything(),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
