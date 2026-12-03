import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { logActivity } from "./admin.functions";
import {
  DIAGRAMS_TOKEN_ENV,
  diagramsDispatchRequest,
  type ArchitectureSnapshot,
} from "./architecture.shared";

type Guarded = import("./admin-guard.server").GuardContext;

async function requireAdmin(context: Guarded) {
  await (await import("./admin-guard.server")).requireAdmin(context);
}

export type ArchitectureStatus = {
  snapshot: ArchitectureSnapshot | null;
  currentDeploymentId: string;
  /** A snapshot was created automatically on this load (first run of the deployment). */
  firstRun: boolean;
  /** Error key when the snapshot could not be built or read (e.g. migration not applied). */
  problem: string | null;
  codeDiagrams: { configured: boolean; envVar: string };
};

export type ArchitectureActionResult =
  | { ok: true; snapshot?: ArchitectureSnapshot }
  | { ok: false; code: "limited" | "failed" | "notConfigured" };

/** Latest snapshot; on the first visit of a new deployment, one is built automatically. */
export const getArchitectureStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArchitectureStatus> => {
    await requireAdmin(context);
    const server = await import("./architecture.server");
    const base = {
      currentDeploymentId: server.currentDeploymentId(),
      codeDiagrams: {
        configured: Boolean(process.env[DIAGRAMS_TOKEN_ENV]?.trim()),
        envVar: DIAGRAMS_TOKEN_ENV,
      },
    };
    let firstRun = false;
    let problem: string | null = null;
    try {
      firstRun = await server.ensureDeploymentSnapshot();
    } catch (error) {
      problem = (error as Error).message;
    }
    try {
      return {
        ...base,
        snapshot: await server.latestArchitectureSnapshot(),
        firstRun,
        problem,
      };
    } catch (error) {
      return {
        ...base,
        snapshot: null,
        firstRun: false,
        problem: (error as Error).message,
      };
    }
  });

async function withinLimit(
  bucket: string,
  userId: string,
  limit: number,
): Promise<boolean> {
  const { checkLimits } = await import("./rate-limit.server");
  const outcome = await checkLimits([
    { bucket, subject: userId, limit, windowSeconds: 3600 },
  ]);
  return outcome === "ok";
}

/** "Update now": rebuilds the live snapshot (6 per hour per admin). */
export const refreshArchitectureSnapshot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArchitectureActionResult> => {
    await requireAdmin(context);
    if (!(await withinLimit("architecture:refresh", context.userId, 6)))
      return { ok: false, code: "limited" };
    try {
      const { saveArchitectureSnapshot } =
        await import("./architecture.server");
      const snapshot = await saveArchitectureSnapshot("manual");
      await logActivity(context, "architecture.refresh");
      return snapshot ? { ok: true, snapshot } : { ok: true };
    } catch {
      return { ok: false, code: "failed" };
    }
  });

/**
 * "Rebuild code diagrams": starts the GitHub Actions workflow that regenerates diagrams/ and
 * opens a pull request. Needs GITHUB_DIAGRAMS_TOKEN; the token is never logged or returned.
 */
export const rebuildCodeDiagrams = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ArchitectureActionResult> => {
    await requireAdmin(context);
    const request = diagramsDispatchRequest(process.env);
    if (!request) return { ok: false, code: "notConfigured" };
    if (!(await withinLimit("architecture:diagrams", context.userId, 3)))
      return { ok: false, code: "limited" };
    try {
      const response = await fetch(request.url, {
        ...request.init,
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status !== 204) {
        console.error("diagrams workflow dispatch failed", response.status);
        return { ok: false, code: "failed" };
      }
    } catch {
      console.error("diagrams workflow dispatch failed");
      return { ok: false, code: "failed" };
    }
    await logActivity(context, "architecture.rebuild-diagrams");
    return { ok: true };
  });
