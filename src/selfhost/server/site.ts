/**
 * The site's address and its HTTPS certificate (Docker Compose with the bundled Caddy).
 *
 * Caddy serves HTTPS for any name the app approves ("on-demand TLS": Caddy asks
 * GET /api/selfhost/tls/allowed?domain=<name> before it requests a certificate), so the address
 * can change while the site runs, without editing files or restarting:
 *   - a new installation starts on a temporary name, <ip with dashes>.sslip.io, which points to
 *     this server's IP with no DNS work: a real Let's Encrypt certificate from the first minute
 *   - an administrator sets the real domain in Settings → Application health → Site address;
 *     the app checks its DNS, lets Caddy get the certificate, then moves the site to it
 *   - "New SSL certificate" asks Caddy to drop the stored certificate when it restarts (a file
 *     in a shared folder) and restarts it through its admin API on the internal network
 * Requests that reach the site by another name or over plain HTTP are redirected to the address.
 * The chosen name is kept in selfhost.settings (site:host) and applied to APP_URL in every process.
 */
import { resolve4, resolve6 } from "node:dns/promises";
import { writeFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import tls from "node:tls";
import { resetSelfhostConfig, selfhostConfig } from "./config";
import { db } from "./db";

const HOST_KEY = "site:host";
/**
 * The address the deployment started with (.env APP_URL, before any panel value). A panel
 * address is saved with it and applies only while it is unchanged: a later
 * `setup.sh --address` (a newer, explicit choice) then wins over the panel.
 */
const deploymentUrl = (process.env["APP_URL"] ?? "").trim().replace(/\/+$/, "");
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const HOSTNAME =
  /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

/** The temporary name of an IPv4 address: 5.222.5.198 → 5-222-5-198.sslip.io */
export function temporaryName(ip: string): string {
  return `${ip.replace(/\./g, "-")}.sslip.io`;
}
export function ipOfTemporaryName(name: string): string | null {
  const m = /^(\d{1,3}-\d{1,3}-\d{1,3}-\d{1,3})\.sslip\.io$/.exec(name);
  const ip = m?.[1]?.replace(/-/g, ".");
  return ip && IPV4.test(ip) ? ip : null;
}

/** HTTPS port the site is reached on from outside (443 unless set, e.g. 8443). */
function httpsPort(): string {
  return process.env["PUBLIC_HTTPS_PORT"]?.trim() || "443";
}
export function urlFor(host: string): string {
  return `https://${host}${httpsPort() === "443" ? "" : `:${httpsPort()}`}`;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};
/** The host of the configured address, without the port. */
export function currentHost(): string {
  try {
    return hostOf(selfhostConfig().appUrl);
  } catch {
    return "";
  }
}
const currentIsHttps = () => {
  try {
    return selfhostConfig().appUrl.startsWith("https://");
  } catch {
    return false;
  }
};

type Saved = { host?: string; base?: string; previous?: string[] };
/** Addresses an administrator chose before (their visits redirect to the current one). */
let previous: string[] = [];
let pending: string | null = null;
/** No redirect until the saved address is known: a redirect to the .env one would be wrong. */
let loaded = false;

function applyHost(host: string): void {
  const url = urlFor(host);
  if (process.env["APP_URL"] === url) return;
  process.env["APP_URL"] = url;
  // Names the upstream code derives from the address (set once in register.ts).
  process.env["SUPABASE_URL"] = url;
  process.env["NEWSLETTER_ORIGIN"] = url;
  resetSelfhostConfig();
}

async function readSaved(): Promise<Saved> {
  const rows = await db().unsafe<{ value: string }[]>(
    "select value from selfhost.settings where key = $1",
    [HOST_KEY],
  );
  try {
    return rows[0] ? (JSON.parse(rows[0].value) as Saved) : {};
  } catch {
    return {};
  }
}

/**
 * A Kubernetes install with no address of its own (Helm tunnel.enabled, or an empty appUrl):
 * a cloudflared quick tunnel publishes the site at a random https://<words>.trycloudflare.com
 * name, which changes whenever the tunnel pod restarts. The tunnel's metrics endpoint
 * (SITE_TUNNEL_URL, .../quicktunnel) names it; the app applies it to APP_URL.
 */
const tunnelUrl = () => (process.env["SITE_TUNNEL_URL"] ?? "").trim();
const QUICK_TUNNEL = /\.trycloudflare\.com$/;

/** The quick tunnel's current name, or null while it has none (starting, restarting). */
export async function tunnelHost(): Promise<string | null> {
  const url = tunnelUrl();
  if (!url) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const body = (await r.json()) as { hostname?: unknown };
    const host =
      typeof body.hostname === "string"
        ? body.hostname.trim().toLowerCase()
        : "";
    return HOSTNAME.test(host) && QUICK_TUNNEL.test(host) ? host : null;
  } catch {
    return null;
  }
}

async function loadTunnel(): Promise<void> {
  const host = await tunnelHost();
  loaded = true;
  if (!host || currentHost() === host) return;
  applyHost(host);
  console.log(
    `[selfhost] site address: ${urlFor(host)} (Cloudflare quick tunnel)`,
  );
}

/** Loads the saved address (at startup, then every minute). */
export async function loadSite(): Promise<void> {
  if (tunnelUrl()) return loadTunnel();
  try {
    const saved = await readSaved();
    if (saved.base === deploymentUrl) {
      if (saved.host && HOSTNAME.test(saved.host)) applyHost(saved.host);
      previous = (saved.previous ?? []).filter((h) => HOSTNAME.test(h));
    } else previous = [];
    loaded = true;
  } catch (e) {
    // 42P01: before the first migrate there is no table and nothing saved.
    if ((e as { code?: string })?.code === "42P01") loaded = true;
    else
      console.error(
        `[selfhost] could not load the site address: ${(e as Error)?.message ?? e}`,
      );
  }
}

let timer: ReturnType<typeof setInterval> | undefined;
export function startSite(): void {
  void loadSite();
  if (timer) return;
  // A tunnel's name changes when its pod restarts: checked more often (an in-cluster call).
  timer = setInterval(() => void loadSite(), tunnelUrl() ? 10_000 : 60_000);
  timer.unref?.();
}

/**
 * Caddy's question before it requests a certificate. Only names an administrator chose: the
 * current address, the one being moved to, earlier ones (so they can redirect) and the address
 * the installation started with. Never a name taken from a visitor's request.
 */
export function tlsNameAllowed(name: string): boolean {
  const n = name.toLowerCase();
  if (!n) return false;
  return (
    n === currentHost() ||
    n === pending ||
    n === hostOf(deploymentUrl) ||
    previous.includes(n)
  );
}

const NEVER_REDIRECT =
  /^\/(\.well-known\/acme-challenge\/|healthz$|api\/selfhost\/tls\/)/;

/** Another TLS-terminating proxy in front of Caddy (Cloudflare, a load balancer). */
const proxyInFront = () =>
  process.env["TRUST_CLOUDFLARE"] === "true" ||
  Number(process.env["TRUST_PROXY_HOPS"] ?? 1) > 1;

/**
 * Visits through the bundled Caddy (X-Forwarded-Proto is set) by plain HTTP, or by another
 * name than the configured one, are sent to the address. 307 and no-store: the address can
 * change at runtime, and browsers keep a 308 forever. Off for a local http:// installation,
 * for calls that do not come through Caddy (cron, health checks), and for plain-HTTP visits
 * when another proxy terminates TLS in front of Caddy (it would loop).
 */
export function siteRedirect(request: Request): Response | null {
  // Only behind the bundled Caddy: other proxies (Kubernetes ingress behind a cloud load
  // balancer) may say "http" for HTTPS visits, which would loop.
  if (!process.env["CADDY_HOST"] || !loaded) return null;
  const proto = request.headers.get("x-forwarded-proto");
  if (!proto) return null;
  const url = new URL(request.url);
  if (!currentIsHttps() || NEVER_REDIRECT.test(url.pathname)) return null;
  if (proto !== "https" && proxyInFront()) return null;
  const host = (request.headers.get("host") ?? url.host)
    .replace(/:\d+$/, "")
    .toLowerCase();
  if (proto === "https" && (host === currentHost() || host === pending))
    return null;
  return new Response(null, {
    status: 307,
    headers: {
      location: `${selfhostConfig().appUrl}${url.pathname}${url.search}`,
      "cache-control": "no-store",
    },
  });
}

// ---------- certificate ----------

export type Certificate = {
  subject: string;
  issuer: string;
  validFrom: string;
  validTo: string;
  /** Issued by a public authority (not Caddy's internal one). */
  trusted: boolean;
};

const caddyHost = () => process.env["CADDY_HOST"]?.trim() || "caddy";

/** The certificate Caddy serves for `name` (asks for it first when there is none yet). */
export function certificateOf(
  name: string,
  timeoutMs = 90_000,
): Promise<Certificate> {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({
      host: caddyHost(),
      port: 443,
      servername: name,
      rejectUnauthorized: false,
      timeout: timeoutMs,
    });
    const done = (e?: Error) => {
      socket.destroy();
      if (e) reject(e);
    };
    socket.once("secureConnect", () => {
      const c = socket.getPeerCertificate();
      if (!c || !c.valid_to) return done(new Error("no certificate"));
      const issuer = String(c.issuer?.O ?? c.issuer?.CN ?? "");
      resolve({
        subject: String(c.subject?.CN ?? name),
        issuer,
        validFrom: new Date(c.valid_from).toISOString(),
        validTo: new Date(c.valid_to).toISOString(),
        trusted: !/caddy local authority/i.test(issuer),
      });
      done();
    });
    socket.once("timeout", () => done(new Error("no certificate in time")));
    socket.once("error", (e) => done(e));
  });
}

export class SiteError extends Error {}

/** This server's IPv4 address, as the current address names it or resolves to. */
export async function serverIp(): Promise<string | null> {
  const host = currentHost();
  if (IPV4.test(host)) return host;
  const temp = ipOfTemporaryName(host);
  if (temp) return temp;
  const v4 = await resolve4(host).catch(() => [] as string[]);
  return v4[0] ?? null;
}

/**
 * Does `host` resolve to the same IP as the current address? (The certificate challenge is
 * the real proof; this gives a clear message before it.)
 */
async function dnsCheck(host: string): Promise<void> {
  const v4 = await resolve4(host).catch(() => [] as string[]);
  const v6 = await resolve6(host).catch(() => [] as string[]);
  if (!v4.length && !v6.length)
    throw new SiteError(
      `${host} has no DNS record yet: add an A record pointing to this server`,
    );
  const here = await serverIp();
  if (here && v4.length && !v4.includes(here))
    throw new SiteError(
      `${host} points to ${[...v4, ...v6].join(", ")}, not to this server (${here})`,
    );
}

/**
 * Moves the site to `host`: checks DNS, lets Caddy get the certificate, then saves and applies
 * the address. The old address then redirects to the new one.
 */
export async function changeSite(
  input: string,
): Promise<{ url: string; certificate: Certificate }> {
  const host = input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[/:].*$/, "");
  if (!HOSTNAME.test(host) || IPV4.test(host))
    throw new SiteError("enter a domain name such as hub.example.com");
  await dnsCheck(host);
  pending = host;
  try {
    const certificate = await certificateOf(host).catch((e: Error) => {
      throw new SiteError(
        `no certificate for ${host} (${e.message}): ports 80 and 443 must reach this server`,
      );
    });
    const before = currentHost();
    const earlier = [before, ...previous]
      .filter((h) => h && h !== host && HOSTNAME.test(h))
      .slice(0, 10);
    await db().unsafe(
      `insert into selfhost.settings (key, value, updated_at) values ($1, $2, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [
        HOST_KEY,
        JSON.stringify({ host, base: deploymentUrl, previous: earlier }),
      ],
    );
    previous = earlier;
    applyHost(host);
    return { url: urlFor(host), certificate };
  } finally {
    pending = null;
  }
}

/**
 * Asks Caddy to stop through its admin API: `unix:/path` (the compose socket, reachable only by
 * the app and Caddy) or an http:// address. The connection may close or answer oddly as Caddy
 * stops, so errors are ignored: the certificate check afterwards is what counts.
 */
export function stopCaddy(admin: string): Promise<void> {
  if (!admin.startsWith("unix:"))
    return fetch(`${admin}/stop`, {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
    })
      .then((r) => r.body?.cancel())
      .catch(() => undefined);
  return new Promise((resolve) => {
    const req = http.request(
      {
        socketPath: admin.slice("unix:".length),
        path: "/stop",
        method: "POST",
        headers: { host: "localhost" },
        timeout: 10_000,
      },
      (res) => {
        res.resume();
        res.on("end", () => resolve());
        res.on("error", () => resolve());
      },
    );
    req.on("timeout", () => req.destroy());
    req.on("error", () => resolve());
    req.end();
  });
}

/**
 * Asks for a new certificate for the current address: the stored one is deleted and Caddy
 * restarted (its admin API, a unix socket only the app can reach), so it requests a new one
 * on the next visit.
 *
 * The administrator's request itself passes through Caddy, and Caddy waits for open requests
 * before it stops. So this returns at once, with the start date of the current certificate,
 * and Caddy is stopped a second later, once the answer has left. The caller then reads
 * `GET settings/site` until the certificate differs.
 */
export async function requestCertificateRenewal(): Promise<{
  previous: string | null;
}> {
  const host = currentHost();
  if (!host || !currentIsHttps())
    throw new SiteError("the site has no HTTPS address yet");
  // Caddy removes it when it starts (deploy/compose/caddy-start.sh): the app never reads
  // Caddy's stored certificates and keys.
  const control = process.env["CADDY_CONTROL"]?.trim() || "/caddy-control";
  await writeFile(path.join(control, "renew"), `${host}\n`).catch(
    (e: Error) => {
      throw new SiteError(
        `cannot ask Caddy for a new certificate: ${e.message}`,
      );
    },
  );
  const before = await certificateOf(host, 15_000).catch(() => null);
  // Caddy comes back by itself (restart: unless-stopped).
  setTimeout(() => {
    void stopCaddy(process.env["CADDY_ADMIN"]?.trim() || "http://caddy:2019");
  }, 1000);
  return { previous: before?.validFrom ?? null };
}

/**
 * The certificate the bundled Caddy serves for the site's own HTTPS address, for the expiry
 * alert (alerts.ts). null without the bundled Caddy (Kubernetes ingress, own proxy, tunnel),
 * without an HTTPS address, or when Caddy cannot be reached right now.
 */
export async function siteCertificate(): Promise<{
  host: string;
  certificate: Certificate;
} | null> {
  if (!(process.env["CADDY_ADMIN"] || process.env["CADDY_HOST"])) return null;
  if (tunnelUrl()) return null;
  const host = currentHost();
  if (!host || !currentIsHttps()) return null;
  const certificate = await certificateOf(host, 15_000).catch(() => null);
  return certificate ? { host, certificate } : null;
}

export async function siteInfo(): Promise<Record<string, unknown>> {
  const host = currentHost();
  const https = currentIsHttps();
  const certificate =
    https && host ? await certificateOf(host, 15_000).catch(() => null) : null;
  return {
    url: selfhostConfig().appUrl,
    host,
    https,
    temporary: Boolean(ipOfTemporaryName(host)),
    /** A Cloudflare quick tunnel (Helm tunnel.enabled): a random name that can change. */
    tunnel: Boolean(tunnelUrl()),
    serverIp: await serverIp(),
    certificate,
    // Without the bundled Caddy (Kubernetes ingress, own proxy) the panel cannot manage it.
    managed: Boolean(process.env["CADDY_ADMIN"] || process.env["CADDY_HOST"]),
  };
}
