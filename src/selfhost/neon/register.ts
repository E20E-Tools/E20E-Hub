/**
 * Server bootstrap of the Neon backend (EAHUB_BACKEND=neon), the Vercel counterpart of the
 * fork's src/selfhost/server/register.ts. Imported only by src/selfhost/neon/server.ts, which
 * vite.config.ts uses as the server entry when the flag is set; the default build never
 * contains this code.
 *  - maps the hosted environment to the adapter's settings (env.ts)
 *  - registers the Postgres-backed createClient for server code
 *  - answers /api/selfhost/* (http.ts)
 */
import { registerServerFactory } from "../supabase-js/index";
import { createServerClient } from "../server/client";
import { deriveServiceKey, selfhostConfig } from "../server/config";
export { selfhostResponse } from "../server/headers";
import { applyNeonEnv } from "./env";
import { handleNeon } from "./http";

// The build decides the backend; the runtime flag should agree (same Vercel variable).
if (process.env["EAHUB_BACKEND"]?.trim().toLowerCase() !== "neon")
  console.warn(
    "[selfhost] this build uses the Neon backend but EAHUB_BACKEND is not 'neon' at runtime",
  );

let envError: Error | undefined;
try {
  applyNeonEnv();
  // A fresh database without a Supabase past: the internal service key is derived.
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]?.trim())
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = deriveServiceKey();
} catch (error) {
  envError = error as Error;
}

registerServerFactory(
  createServerClient as (
    url: string,
    key: string,
    options?: unknown,
  ) => unknown,
);

let warned = false;
/** Handles /api/selfhost/*; otherwise returns null and the app answers. */
export async function neonFetch(request: Request): Promise<Response | null> {
  try {
    if (envError) throw envError;
    selfhostConfig();
  } catch (error) {
    if (!warned) {
      warned = true;
      console.error(
        `[selfhost] configuration error: ${(error as Error).message}`,
      );
    }
  }
  const response = await handleNeon(request);
  return response ? withApiSecurityHeaders(response) : null;
}

/** Same headers as the fork's register.ts sets on the self-host API responses. */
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
    // Immutable headers: leave them as they are.
  }
  return response;
}
