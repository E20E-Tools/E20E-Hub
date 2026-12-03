// Server-only: builds and stores architecture snapshots with the service role.
import {
  buildSnapshotData,
  deploymentInfo,
  needsFirstRun,
  parseCatalog,
  SNAPSHOT_SOURCES,
  type ArchitectureSnapshot,
  type ArchitectureSnapshotData,
  type SnapshotSource,
} from "./architecture.shared";

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

export function currentDeploymentId(): string {
  return deploymentInfo(process.env).id;
}

export async function buildArchitectureSnapshot(): Promise<ArchitectureSnapshotData> {
  const db = await admin();
  const [catalog, ai] = await Promise.all([
    db.rpc("architecture_catalog"),
    db
      .from("ai_assistant_settings")
      .select("api_key")
      .eq("id", true)
      .maybeSingle(),
  ]);
  if (catalog.error) throw new Error("architectureCatalogFailed");
  const apiKey = (ai.data as { api_key?: unknown } | null)?.api_key;
  return buildSnapshotData({
    catalog: parseCatalog(catalog.data),
    env: process.env,
    now: new Date(),
    aiKeyInSettings: typeof apiKey === "string" && apiKey.trim() !== "",
  });
}

type Row = {
  id: number;
  created_at: string;
  deployment_id: string;
  source: string;
  data: unknown;
};

export function toSnapshot(row: Row): ArchitectureSnapshot {
  return {
    id: row.id,
    createdAt: row.created_at,
    deploymentId: row.deployment_id,
    source: (SNAPSHOT_SOURCES as readonly string[]).includes(row.source)
      ? (row.source as SnapshotSource)
      : "manual",
    data: row.data as ArchitectureSnapshotData,
  };
}

/** Builds a snapshot of the running system and stores it (the table keeps the newest 24). */
export async function saveArchitectureSnapshot(
  source: SnapshotSource,
): Promise<ArchitectureSnapshot | null> {
  const data = await buildArchitectureSnapshot();
  const db = await admin();
  const { data: row, error } = await db
    .from("architecture_snapshots")
    .insert({
      deployment_id: data.deployment.id,
      source,
      data: data as never,
    })
    .select("id,created_at,deployment_id,source,data")
    .single();
  // 23505: another request stored this deployment's first-run snapshot a moment earlier.
  if (error?.code === "23505" && source === "first-run") return null;
  if (error || !row) throw new Error("architectureSaveFailed");
  return toSnapshot(row as Row);
}

/** First run of a deployment: stores a snapshot when this deployment has none yet. */
export async function ensureDeploymentSnapshot(): Promise<boolean> {
  const db = await admin();
  const deploymentId = currentDeploymentId();
  const { count, error } = await db
    .from("architecture_snapshots")
    .select("id", { count: "exact", head: true })
    .eq("deployment_id", deploymentId);
  if (error) throw new Error("architectureLoadFailed");
  if (!needsFirstRun(count ?? 0, deploymentId)) return false;
  return (await saveArchitectureSnapshot("first-run")) !== null;
}

export async function latestArchitectureSnapshot(): Promise<ArchitectureSnapshot | null> {
  const db = await admin();
  const { data, error } = await db
    .from("architecture_snapshots")
    .select("id,created_at,deployment_id,source,data")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("architectureLoadFailed");
  return data ? toSnapshot(data as Row) : null;
}
