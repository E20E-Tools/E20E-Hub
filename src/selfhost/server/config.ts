import { hkdfSync } from "node:crypto";

export type SelfhostConfig = {
  databaseUrl: string;
  databasePoolSize: number;
  appUrl: string;
  storageDir: string;
  maxUploadBytes: number;
  trustProxyHops: number;
  jwtSecret: Buffer;
  storageSigningKey: Buffer;
  serviceKey: string;
  accessTokenSeconds: number;
  refreshTokenDays: number;
  statementTimeoutMs: number;
};

let cached: SelfhostConfig | undefined;

function derive(root: string, label: string): Buffer {
  return Buffer.from(hkdfSync("sha256", root, "ea-hub-selfhost", label, 32));
}

function rootSecret(): string {
  // Neon: SELFHOST_ROOT_SECRET lets the hosted build keep the app's own APP_ENCRYPTION_KEY
  // root untouched (see src/selfhost/neon/env.ts). Unset in the self-hosted fork.
  const root = (
    process.env["SELFHOST_ROOT_SECRET"] ?? process.env["APP_ENCRYPTION_KEY"]
  )?.trim();
  if (!root || root.length < 32)
    throw new Error("APP_ENCRYPTION_KEY must be set (at least 32 characters)");
  return root;
}

/** The internal value that plays the role of Supabase's service-role key. Never leaves the server. */
export function deriveServiceKey(root = rootSecret()): string {
  return `selfhost_service_${derive(root, "service-key").toString("hex")}`;
}

export function selfhostConfig(): SelfhostConfig {
  if (cached) return cached;
  const root = rootSecret();
  const databaseUrl = process.env["DATABASE_URL"]?.trim();
  if (!databaseUrl) throw new Error("DATABASE_URL is not set");
  const appUrl = (process.env["APP_URL"] ?? "http://localhost:3000")
    .trim()
    .replace(/\/+$/, "");
  cached = {
    databaseUrl,
    databasePoolSize: Math.max(
      2,
      Number(process.env["DATABASE_POOL_SIZE"] ?? 10) || 10,
    ),
    appUrl,
    storageDir: process.env["STORAGE_DIR"]?.trim() || "/data/storage",
    maxUploadBytes:
      Math.max(1, Number(process.env["STORAGE_MAX_UPLOAD_MB"] ?? 10) || 10) *
      1024 *
      1024,
    trustProxyHops: Math.max(
      0,
      Number(process.env["TRUST_PROXY_HOPS"] ?? 1) || 0,
    ),
    jwtSecret: derive(root, "auth-jwt"),
    storageSigningKey: derive(root, "storage-url"),
    // Neon: the existing SUPABASE_SERVICE_ROLE_KEY stays the service key there, because the
    // app also uses it as its encryption root (src/lib/server-keys.server.ts).
    serviceKey:
      process.env["SELFHOST_SERVICE_KEY"]?.trim() || deriveServiceKey(root),
    accessTokenSeconds: 3600,
    refreshTokenDays: 30,
    // Time limit for one visitor or member statement (see asRole in db.ts).
    statementTimeoutMs: Math.max(
      1000,
      Number(process.env["SELFHOST_STATEMENT_TIMEOUT_MS"] ?? 8000) || 8000,
    ),
  };
  return cached;
}

/** Test hook. */
export function resetSelfhostConfig(): void {
  cached = undefined;
}
