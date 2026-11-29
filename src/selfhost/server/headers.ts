/**
 * Self-host adjustments to every app response. The upstream Content-Security-Policy allows
 * Supabase (https://*.supabase.co, wss://*.supabase.co); this build never talks to Supabase
 * (CI proves it: selfhost/e2e/no-supabase.e2e.mjs), so those sources are removed.
 */
const SUPABASE_SOURCES = / (?:https|wss):\/\/\*\.supabase\.co(?=[ ;]|$)/g;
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
