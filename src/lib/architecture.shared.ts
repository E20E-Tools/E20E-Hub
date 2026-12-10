/**
 * Live architecture snapshot (admin Settings → Architecture & diagrams). Pure helpers shared by
 * the server (building the snapshot) and the browser (drawing it). Environment values are read
 * as booleans or short labels only: a snapshot never carries a secret.
 */

/** Scheduled jobs. Vercel runs them from vercel.json; a test keeps the two lists equal. */
export const SCHEDULED_JOBS = [
  { path: "/api/public/jobs/newsletter", schedule: "0 6 * * *" },
  { path: "/api/public/jobs/daily-cleanup", schedule: "30 2 * * *" },
  { path: "/api/public/jobs/semantic-index", schedule: "15 3 * * *" },
  { path: "/api/public/jobs/architecture-snapshot", schedule: "0 3 1 * *" },
] as const;

export const SNAPSHOT_SOURCES = ["first-run", "manual", "monthly"] as const;
export type SnapshotSource = (typeof SNAPSHOT_SOURCES)[number];

/** Env var that enables the "Rebuild code diagrams" button (GitHub fine-grained token). */
export const DIAGRAMS_TOKEN_ENV = "GITHUB_DIAGRAMS_TOKEN";
export const DIAGRAMS_WORKFLOW = "architecture-diagrams.yml";
const DEFAULT_REPO = "E20E-Tools/E20E-Hub-Main";

export type CatalogTable = { schema: string; name: string; rows: number };
export type CatalogForeignKey = {
  name: string;
  fromSchema: string;
  fromTable: string;
  fromColumns: string[];
  toSchema: string;
  toTable: string;
  toColumns: string[];
};
export type ArchitectureCatalog = {
  tables: CatalogTable[];
  foreignKeys: CatalogForeignKey[];
  postgres: string | null;
};

export type DeploymentInfo = {
  id: string;
  provider: "vercel" | "self-host";
  environment: string | null;
  region: string | null;
  commit: string | null;
  branch: string | null;
};

export type ConfiguredServices = {
  openai: boolean;
  turnstile: boolean;
  resend: boolean;
  cronSecret: boolean;
  codeDiagrams: boolean;
};

export type ArchitectureSnapshotData = {
  version: 1;
  generatedAt: string;
  backend: "neon" | "supabase";
  deployment: DeploymentInfo;
  services: ConfiguredServices;
  jobs: { path: string; schedule: string }[];
  database: {
    postgres: string | null;
    schemas: { name: string; tables: number }[];
    tables: CatalogTable[];
    foreignKeys: CatalogForeignKey[];
  };
};

export type ArchitectureSnapshot = {
  id: number;
  createdAt: string;
  deploymentId: string;
  source: SnapshotSource;
  data: ArchitectureSnapshotData;
};

type Env = Record<string, string | undefined>;

const has = (env: Env, name: string) => Boolean(env[name]?.trim());

/** A short printable label from the environment (no control characters, bounded). */
function label(value: string | undefined, max = 80): string | null {
  const clean = value
    ?.replace(/[^\x20-\x7E]/g, "")
    .trim()
    .slice(0, max);
  return clean ? clean : null;
}

function commitSha(value: string | undefined): string | null {
  const sha = value?.trim() ?? "";
  return /^[0-9a-f]{7,40}$/i.test(sha) ? sha.toLowerCase() : null;
}

export function backendOf(env: Env): "neon" | "supabase" {
  return env["EAHUB_BACKEND"]?.trim().toLowerCase() === "neon"
    ? "neon"
    : "supabase";
}

/**
 * Identifies the running deployment. Vercel sets VERCEL_DEPLOYMENT_ID per deploy; self-hosted
 * installs may set EAHUB_DEPLOYMENT_ID or a commit (GIT_COMMIT_SHA/SOURCE_COMMIT).
 */
export function deploymentInfo(env: Env): DeploymentInfo {
  const vercel = env["VERCEL"] === "1" || has(env, "VERCEL_DEPLOYMENT_ID");
  const commit = commitSha(
    env["VERCEL_GIT_COMMIT_SHA"] ??
      env["GIT_COMMIT_SHA"] ??
      env["SOURCE_COMMIT"],
  );
  const id =
    label(env["VERCEL_DEPLOYMENT_ID"], 120) ??
    label(env["EAHUB_DEPLOYMENT_ID"], 120) ??
    commit ??
    label(env["EAHUB_VERSION"], 120) ??
    "local";
  return {
    id,
    provider: vercel ? "vercel" : "self-host",
    environment: label(env["VERCEL_ENV"]) ?? label(env["NODE_ENV"]),
    region: label(env["VERCEL_REGION"]) ?? label(env["EAHUB_REGION"]),
    commit,
    branch: label(env["VERCEL_GIT_COMMIT_REF"]) ?? label(env["GIT_BRANCH"]),
  };
}

/** Which external services are configured: booleans only, never the values. */
export function configuredServices(
  env: Env,
  extra: { aiKeyInSettings?: boolean } = {},
): ConfiguredServices {
  return {
    openai: has(env, "OPENAI_API_KEY") || Boolean(extra.aiKeyInSettings),
    turnstile: has(env, "TURNSTILE_SECRET_KEY"),
    resend: has(env, "RESEND_API_KEY"),
    cronSecret: has(env, "CRON_SECRET"),
    codeDiagrams: has(env, DIAGRAMS_TOKEN_ENV),
  };
}

const NAME = /^[A-Za-z0-9_$]{1,63}$/;
const names = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string" && NAME.test(v))
    : [];

/** Validates the database function's JSON before it is stored or drawn. */
export function parseCatalog(value: unknown): ArchitectureCatalog {
  const raw = (value ?? {}) as Record<string, unknown>;
  const tables = (Array.isArray(raw["tables"]) ? raw["tables"] : [])
    .map((t) => t as Record<string, unknown>)
    .filter(
      (t) =>
        typeof t["schema"] === "string" &&
        NAME.test(t["schema"]) &&
        typeof t["name"] === "string" &&
        NAME.test(t["name"]),
    )
    .map((t) => ({
      schema: t["schema"] as string,
      name: t["name"] as string,
      // reltuples is -1 for a table that was never analysed: unknown, shown as 0.
      rows: Math.max(0, Math.round(Number(t["rows"]) || 0)),
    }));
  const foreignKeys = (
    Array.isArray(raw["foreignKeys"]) ? raw["foreignKeys"] : []
  )
    .map((k) => k as Record<string, unknown>)
    .filter((k) =>
      ["name", "fromSchema", "fromTable", "toSchema", "toTable"].every(
        (f) => typeof k[f] === "string" && NAME.test(k[f] as string),
      ),
    )
    .map((k) => ({
      name: k["name"] as string,
      fromSchema: k["fromSchema"] as string,
      fromTable: k["fromTable"] as string,
      fromColumns: names(k["fromColumns"]),
      toSchema: k["toSchema"] as string,
      toTable: k["toTable"] as string,
      toColumns: names(k["toColumns"]),
    }));
  return {
    tables,
    foreignKeys,
    postgres: label(
      typeof raw["postgres"] === "string" ? raw["postgres"] : undefined,
      40,
    ),
  };
}

export function buildSnapshotData(input: {
  catalog: ArchitectureCatalog;
  env: Env;
  now: Date;
  aiKeyInSettings?: boolean;
}): ArchitectureSnapshotData {
  const { catalog, env } = input;
  const schemas = new Map<string, number>();
  for (const t of catalog.tables)
    schemas.set(t.schema, (schemas.get(t.schema) ?? 0) + 1);
  return {
    version: 1,
    generatedAt: input.now.toISOString(),
    backend: backendOf(env),
    deployment: deploymentInfo(env),
    services: configuredServices(
      env,
      input.aiKeyInSettings === undefined
        ? {}
        : { aiKeyInSettings: input.aiKeyInSettings },
    ),
    jobs: SCHEDULED_JOBS.map((j) => ({ ...j })),
    database: {
      postgres: catalog.postgres,
      schemas: [...schemas].map(([name, tables]) => ({ name, tables })),
      tables: catalog.tables,
      foreignKeys: catalog.foreignKeys,
    },
  };
}

/** True when the running deployment has no snapshot yet (first run of a new deploy). */
export function needsFirstRun(
  existingForDeployment: number,
  deploymentId: string,
): boolean {
  return deploymentId.length > 0 && existingForDeployment === 0;
}

const entity = (schema: string, table: string) =>
  (schema === "public" ? table : `${schema}__${table}`).replace(
    /[^A-Za-z0-9_]/g,
    "_",
  );

/**
 * Mermaid ER diagram of the tables that take part in a real foreign key. Every identifier is
 * re-checked against a strict pattern, so catalog text can never inject Mermaid syntax.
 */
export function erDiagram(data: ArchitectureSnapshotData): string {
  const lines = ["erDiagram"];
  for (const fk of data.database.foreignKeys) {
    const from = entity(fk.fromSchema, fk.fromTable);
    const to = entity(fk.toSchema, fk.toTable);
    const via =
      fk.fromColumns.join(", ").replace(/[^A-Za-z0-9_, ]/g, "") || fk.name;
    lines.push(`  ${to} ||--o{ ${from} : "${via.slice(0, 60)}"`);
  }
  if (lines.length === 1) lines.push("  NO_FOREIGN_KEYS {}");
  return lines.join("\n");
}

/** The GitHub workflow_dispatch call for the code diagrams, or null without a token. */
export function diagramsDispatchRequest(
  env: Env,
): { url: string; init: RequestInit } | null {
  const token = env[DIAGRAMS_TOKEN_ENV]?.trim();
  if (!token) return null;
  const repoEnv = env["GITHUB_DIAGRAMS_REPO"]?.trim();
  const repo =
    repoEnv && /^[\w.-]+\/[\w.-]+$/.test(repoEnv) ? repoEnv : DEFAULT_REPO;
  const refEnv = env["GITHUB_DIAGRAMS_REF"]?.trim();
  const ref = refEnv && /^[\w./-]{1,100}$/.test(refEnv) ? refEnv : "main";
  return {
    url: `https://api.github.com/repos/${repo}/actions/workflows/${DIAGRAMS_WORKFLOW}/dispatches`,
    init: {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        "User-Agent": "ea-hub-architecture",
      },
      body: JSON.stringify({ ref }),
      redirect: "error",
    },
  };
}
