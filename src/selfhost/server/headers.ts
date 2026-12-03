/**
 * Self-host adjustments to every app response. The upstream Content-Security-Policy allows
 * Supabase (https://*.supabase.co, wss://*.supabase.co, plus the project origin when
 * SUPABASE_URL is still set, e.g. kept for a rollback); this build never talks to Supabase
 * (CI proves it: selfhost/e2e/no-supabase.e2e.mjs), so every *.supabase.co source is removed.
 */
const SUPABASE_SOURCES =
  / (?:https|wss):\/\/(?:\*|[a-z0-9-]+)\.supabase\.(?:co|in)(?=[ ;]|$)/gi;
export function selfhostResponse(response: Response): Response {
  let changed: Headers | undefined;
  for (const name of [
    "content-security-policy",
    "content-security-policy-report-only",
  ]) {
    const value = response.headers.get(name);
    if (!value?.includes("supabase.co")) continue;
    changed ??= new Headers(response.headers);
    changed.set(name, value.replace(SUPABASE_SOURCES, ""));
  }
  if (!changed) return response;
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: changed,
  });
}
