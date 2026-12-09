/**
 * Server bootstrap for the self-hosted build. Imported first by src/server.ts.
 * - fills the Supabase-era environment names upstream code reads, from self-host settings
 * - registers the Postgres-backed createClient for server code
 * - bridges Resend API calls to SMTP when SMTP_HOST is set
 * - loads mail and keys saved in the admin panel (integrations.ts)
 */
import { registerServerFactory } from "../supabase-js/index";
import { createServerClient } from "./client";
import { deriveServiceKey, selfhostConfig } from "./config";
import { installResendBridge } from "./mail";
import { startIntegrations } from "./integrations";
import { startAlerts } from "./alerts";
import { startOffsite } from "./offsite";
import { siteRedirect, startSite } from "./site";
import { maintenancePage } from "./backup-jobs";
import { firstRun } from "./first-run";
export { selfhostResponse } from "./headers";
import { clientIp, handleSelfhost, withClientIp } from "./http";
import { countRequest } from "./metrics";
import { robotsText } from "../../lib/seo";

function setDefault(name: string, value: string | undefined) {
  if (value !== undefined && !process.env[name]?.trim())
    process.env[name] = value;
}

const appUrl = (process.env["APP_URL"] ?? "").trim().replace(/\/+$/, "");
setDefault("SUPABASE_URL", appUrl || "http://localhost:3000");
setDefault("SUPABASE_PUBLISHABLE_KEY", "selfhost-anon");
setDefault("POSTGRES_URL", process.env["DATABASE_URL"]);
setDefault("NEWSLETTER_ORIGIN", appUrl || undefined);
// Fresh installs have no data signed with the old Supabase service key.
setDefault("APP_ENCRYPTION_RETIRE_LEGACY", "true");
if (process.env["APP_ENCRYPTION_KEY"]?.trim())
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = deriveServiceKey();
delete process.env["VERCEL"];

registerServerFactory(
  createServerClient as (
    url: string,
    key: string,
    options?: unknown,
  ) => unknown,
);
installResendBridge();
// Mail and keys saved in the admin panel (selfhost.settings), applied when .env leaves them empty.
startIntegrations();
// E-mail alerts to the administrators: missing backups, full disk, new release.
startAlerts();
// Off-server copies of the backups, when set in the admin panel (Docker Compose).
startOffsite();
// The site address set in the admin panel (HTTPS through Caddy), applied to APP_URL.
startSite();

let warned = false;
/** Handles /api/selfhost/* and /healthz; otherwise returns the request with a trusted client IP. */
export async function selfhostFetch(
  request: Request,
): Promise<{ response: Response } | { request: Request }> {
  try {
    selfhostConfig();
  } catch (error) {
    if (!warned) {
      warned = true;
      console.error(
        `[selfhost] configuration error: ${(error as Error).message}`,
      );
    }
  }
  countRequest(request.method.toUpperCase());
  // Translate X-Forwarded-For first: the self-host auth routes rate-limit by client IP too,
  // and must never trust a cf-connecting-ip header sent by the client itself.
  const trusted = withClientIp(request);
  // Plain HTTP or another name than the site address → the address (HTTPS).
  const redirect = siteRedirect(trusted);
  if (redirect) return { response: redirect };
  if (
    (trusted.method === "GET" || trusted.method === "HEAD") &&
    new URL(trusted.url).pathname === "/robots.txt"
  ) {
    return {
      response: new Response(trusted.method === "HEAD" ? null : robotsText(), {
        headers: { "content-type": "text/plain; charset=utf-8" },
      }),
    };
  }
  // While a backup is being restored: a page that reloads itself.
  const paused = await maintenancePage(trusted);
  if (paused) return { response: paused };
  // No admin yet: /admin leads to /setup, where the first admin is created (first-run.ts).
  const setup = await firstRun(trusted, clientIp(trusted));
  if (setup) return { response: setup };
  const response = await handleSelfhost(trusted);
  if (response) return { response: withApiSecurityHeaders(response) };
  return { request: trusted };
}

/**
 * Headers for the self-host API, health and metrics responses (the upstream middleware sets
 * them for pages; stored files set their own sandboxing CSP in storage.ts).
 */
export function withApiSecurityHeaders(response: Response): Response {
  const h = response.headers;
  const set = (name: string, value: string) => {
    if (!h.has(name)) h.set(name, value);
  };
  try {
    set("x-content-type-options", "nosniff");
    set("referrer-policy", "no-referrer");
    set("x-frame-options", "DENY");
    set("strict-transport-security", "max-age=31536000; includeSubDomains");
    set(
      "content-security-policy",
      "default-src 'none'; frame-ancestors 'none'",
    );
    set("cross-origin-resource-policy", "same-origin");
  } catch {
    // Immutable headers (a proxied response): leave them as they are.
  }
  return response;
}
