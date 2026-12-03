import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

const noStore = { "Cache-Control": "no-store" };

/**
 * Monthly architecture snapshot (admin Settings → Architecture & diagrams): tables, real
 * foreign keys, backend, deployment and configured services of the running system.
 *
 * Vercel Cron calls it with GET and `Authorization: Bearer $CRON_SECRET` (see vercel.json);
 * POST stays available for other schedulers.
 */
async function runArchitectureSnapshot(request: Request): Promise<Response> {
  const authFailure = await authenticateCronRequest(request);
  if (authFailure) return authFailure;
  try {
    const { saveArchitectureSnapshot } =
      await import("@/lib/architecture.server");
    const snapshot = await saveArchitectureSnapshot("monthly");
    return Response.json(
      { ok: true, id: snapshot?.id ?? null },
      { headers: noStore },
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    console.error("architecture snapshot failed", reason);
    return Response.json({ ok: false }, { status: 500, headers: noStore });
  }
}

export const Route = createFileRoute("/api/public/jobs/architecture-snapshot")(
  {
    server: {
      handlers: {
        GET: ({ request }) => runArchitectureSnapshot(request),
        POST: ({ request }) => runArchitectureSnapshot(request),
      },
    },
  },
);
