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
 *   - "New SSL certificate" deletes the stored certificate and restarts Caddy (its admin API on
 *     the internal network), which gets a new one on the next visit
 * Requests that reach the site by another name or over plain HTTP are redirected to the address.
 * The chosen name is kept in selfhost.settings (site:host) and applied to APP_URL in every process.
 */
import { resolve4, resolve6 } from "node:dns/promises";
import { readdir, rm } from "node:fs/promises";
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
const IPS_KEY = "site:ips";
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const HOSTNAME =
  /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

const isPrivateIp = (ip: string) =>
  /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(
    ip,
  );

/** The temporary name of an IPv4 address: 5.222.5.198 → 5-222-5-198.sslip.io */
export function temporaryName(ip: string): string {
  return `${ip.replace(/\./g, "-")}.sslip.io`;
}
function ipOfTemporaryName(name: string): string | null {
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

/** The host of the configured address, without the port. */
export function currentHost(): string {
  try {
    return new URL(selfhostConfig().appUrl).hostname;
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

/** Public IPv4 addresses this server was reached at (the Host header of direct visits). */
const serverIps = new Set<string>();
let ipsSaved = "";
let pending: string | null = null;

function applyHost(host: string): void {
  const url = urlFor(host);
  if (process.env["APP_URL"] === url) return;
  process.env["APP_URL"] = url;
  // Names the upstream code derives from the address (set once in register.ts).
  process.env["SUPABASE_URL"] = url;
  process.env["NEWSLETTER_ORIGIN"] = url;
  resetSelfhostConfig();
}

/** Loads the saved address and known IPs (at startup, then every minute). */
export async function loadSite(): Promise<void> {
  try {
    const rows = await db().unsafe<{ key: string; value: string }[]>(
      "select key, value from selfhost.settings where key in ($1, $2)",
      [HOST_KEY, IPS_KEY],
    );
    for (const r of rows) {
      if (r.key === IPS_KEY)
        for (const ip of r.value.split(","))
          if (IPV4.test(ip)) serverIps.add(ip);
      if (r.key === HOST_KEY) {
        const saved = (() => {
          try {
            return JSON.parse(r.value) as { host?: string; base?: string };
          } catch {
            return {};
          }
        })();
        if (
          saved.host &&
          HOSTNAME.test(saved.host) &&
          saved.base === deploymentUrl
        )
          applyHost(saved.host);
      }
    }
    // The temporary name of the installation (setup.sh) names this server's IP.
    const ip = ipOfTemporaryName(currentHost());
    if (ip) serverIps.add(ip);
  } catch (e) {
    if ((e as { code?: string })?.code !== "42P01")
      console.error(
        `[selfhost] could not load the site address: ${(e as Error)?.message ?? e}`,
      );
  }
}

let timer: ReturnType<typeof setInterval> | undefined;
export function startSite(): void {
  void loadSite();
  if (timer) return;
  timer = setInterval(() => void loadSite(), 60_000);
  timer.unref?.();
}

function noteServerIp(host: string): void {
  if (!IPV4.test(host) || isPrivateIp(host) || serverIps.has(host)) return;
  serverIps.add(host);
  const value = [...serverIps].join(",");
  if (value === ipsSaved) return;
  ipsSaved = value;
  void db()
    .unsafe(
      `insert into selfhost.settings (key, value, updated_at) values ($1, $2, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [IPS_KEY, value],
    )
    .catch(() => {});
}

/** Caddy's question before it requests a certificate for `name`. */
export function tlsNameAllowed(name: string): boolean {
  const n = name.toLowerCase();
  if (!n) return false;
  if (n === currentHost() || n === pending) return true;
  const ip = ipOfTemporaryName(n);
  return Boolean(ip && serverIps.has(ip));
}

const NEVER_REDIRECT =
  /^\/(\.well-known\/acme-challenge\/|healthz$|api\/selfhost\/tls\/)/;

/**
 * Visits through Caddy (X-Forwarded-Proto is set) by plain HTTP, or by another name than the
 * configured one, are redirected to the address. Off while the address is http:// (a local
 * test installation) and for calls that do not come through Caddy (cron, health checks).
 */
export function siteRedirect(request: Request): Response | null {
  // Only behind the bundled Caddy: other proxies (Kubernetes ingress behind a cloud load
  // balancer) may say "http" for HTTPS visits, which would loop.
  if (!process.env["CADDY_HOST"]) return null;
  const proto = request.headers.get("x-forwarded-proto");
  if (!proto) return null;
  const url = new URL(request.url);
  const host = (request.headers.get("host") ?? url.host)
    .replace(/:\d+$/, "")
    .toLowerCase();
  noteServerIp(host);
  if (!currentIsHttps() || NEVER_REDIRECT.test(url.pathname)) return null;
  const target = currentHost();
  if (proto === "https" && (host === target || host === pending)) return null;
  return new Response(null, {
    status: 308,
    headers: {
      location: `${selfhostConfig().appUrl}${url.pathname}${url.search}`,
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

/** Does `host` resolve to this server? Lists what it resolves to when not. */
async function dnsCheck(host: string): Promise<void> {
  const v4 = await resolve4(host).catch(() => [] as string[]);
  const v6 = await resolve6(host).catch(() => [] as string[]);
  if (!v4.length && !v6.length)
    throw new SiteError(
      `${host} has no DNS record yet: add an A record pointing to this server`,
    );
  const here = [...serverIps];
  if (here.length && !v4.some((ip) => serverIps.has(ip)))
    throw new SiteError(
      `${host} points to ${[...v4, ...v6].join(", ")}, not to this server (${here.join(", ")})`,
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
    await db().unsafe(
      `insert into selfhost.settings (key, value, updated_at) values ($1, $2, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [HOST_KEY, JSON.stringify({ host, base: deploymentUrl })],
    );
    applyHost(host);
    return { url: urlFor(host), certificate };
  } finally {
    pending = null;
  }
}

/**
 * A new certificate for the current address: the stored one is deleted and Caddy restarted
 * (its admin API, on the internal network only), so it requests a new one right away.
 */
export async function renewCertificate(): Promise<Certificate> {
  const host = currentHost();
  if (!host || !currentIsHttps())
    throw new SiteError("the site has no HTTPS address yet");
  const data = process.env["CADDY_DATA"]?.trim() || "/caddy-data";
  const issuers = path.join(data, "caddy", "certificates");
  for (const issuer of await readdir(issuers).catch(() => [] as string[]))
    await rm(path.join(issuers, issuer, host), {
      recursive: true,
      force: true,
    });
  const admin = process.env["CADDY_ADMIN"]?.trim() || "http://caddy:2019";
  await fetch(`${admin}/stop`, {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined); // the connection closes as Caddy stops
  // Caddy comes back (restart: unless-stopped) and requests a new certificate on this visit.
  let last: Error | undefined;
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    try {
      return await certificateOf(host, 60_000);
    } catch (e) {
      last = e as Error;
    }
  }
  throw new SiteError(
    `Caddy did not come back with a certificate: ${last?.message ?? ""}`,
  );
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
    serverIps: [...serverIps],
    certificate,
    // Without the bundled Caddy (Kubernetes ingress, own proxy) the panel cannot manage it.
    managed: Boolean(process.env["CADDY_ADMIN"] || process.env["CADDY_HOST"]),
  };
}
