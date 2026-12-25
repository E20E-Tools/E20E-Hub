import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/**
 * Daily retention job: expired chats, rate-limit history older than 7 days, and
 * visits/telemetry past their retention days, in bounded batches. The database function
 * logs the result in the admin activity log.
 *
 * Vercel Cron calls it with GET and `Authorization: Bearer $CRON_SECRET` (see vercel.json);
 * POST stays available for other schedulers.
 */
async function runDailyCleanup(request: Request): Promise<Response> {
  const authFailure = await authenticateCronRequest(request);
  if (authFailure) return authFailure;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("run_daily_maintenance", {
    _batch: 5000,
  });
  if (error) {
    console.error("daily cleanup failed", error.code);
    const { SYSTEM_ACTOR_ID } = await import("@/lib/rate-limit.server");
    await supabaseAdmin.from("admin_activity").insert({
      actor_id: SYSTEM_ACTOR_ID,
      actor_email: "system",
      action: "retention.daily_cleanup_failed",
      target: String(error.code ?? "unknown").slice(0, 60),
    });
    return Response.json({ ok: false }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
  // First run of a new deployment: store its architecture snapshot if no admin opened the
  // Architecture tab yet. Never fails the cleanup.
  try {
    const { ensureDeploymentSnapshot } = await import("@/lib/architecture.server");
    await ensureDeploymentSnapshot();
  } catch (snapshotError) {
    console.error(
      "architecture first-run snapshot failed",
      snapshotError instanceof Error ? snapshotError.message : "unknown",
    );
  }
  try {
    await (await import("@/lib/command.server")).sendReports();
  } catch {
    console.error("Command report unavailable");
    return Response.json({ok:false,job:"command-report"},{status:503});
  }
  return Response.json({ ok: true, removed: data }, { headers: { "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/public/jobs/daily-cleanup")({
  server: {
    handlers: {
      GET: ({ request }) => runDailyCleanup(request),
      POST: ({ request }) => runDailyCleanup(request),
    },
  },
});
