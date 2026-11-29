/**
 * Mail (SMTP) and optional keys set from the admin panel (Settings → Application health →
 * Mail and keys), so a site runs first and gets these later without editing .env.
 *
 * Values live in selfhost.settings, each encrypted with APP_ENCRYPTION_KEY (the same AES-GCM
 * scheme as the other stored secrets). The server copies them into process.env, where the
 * mail bridge, semantic search and Turnstile already read them on every use. A value set in
 * .env (or the Helm/Kubernetes secret) always wins: the panel shows it and does not override it.
 * Secret values never go back to the browser, only whether they are set.
 */
import { decryptSecret, encryptSecret } from "@/lib/server-keys.server";
import { db } from "./db";
import {
  installResendBridge,
  resetMailTransport,
  SMTP_PLACEHOLDER,
} from "./mail";

type Field = {
  key: string;
  secret: boolean;
  check?: (v: string) => boolean;
};

export const INTEGRATION_FIELDS: readonly Field[] = [
  {
    key: "SMTP_HOST",
    secret: false,
    check: (v) => /^[A-Za-z0-9.-]{1,253}$/.test(v),
  },
  {
    key: "SMTP_PORT",
    secret: false,
    check: (v) => /^\d{1,5}$/.test(v) && Number(v) > 0 && Number(v) < 65536,
  },
  {
    key: "SMTP_USER",
    secret: false,
    check: (v) => v.length <= 320 && !/[\r\n]/.test(v),
  },
  { key: "SMTP_PASSWORD", secret: true, check: (v) => v.length <= 1024 },
  {
    key: "SMTP_FROM",
    secret: false,
    check: (v) => v.length <= 320 && !/[\r\n]/.test(v) && v.includes("@"),
  },
  {
    key: "OPENAI_API_KEY",
    secret: true,
    check: (v) => /^[\x21-\x7e]{10,512}$/.test(v),
  },
  {
    key: "TURNSTILE_SITE_KEY",
    secret: false,
    check: (v) => /^[\x21-\x7e]{4,256}$/.test(v),
  },
  {
    key: "TURNSTILE_SECRET_KEY",
    secret: true,
    check: (v) => /^[\x21-\x7e]{4,512}$/.test(v),
  },
];
const KEYS = new Set(INTEGRATION_FIELDS.map((f) => f.key));

/** What the deployment itself set (.env / secret), captured before any panel value is applied. */
const fromDeployment: Record<string, string> = {};
for (const f of INTEGRATION_FIELDS) {
  const v = process.env[f.key]?.trim();
  if (v) fromDeployment[f.key] = v;
}

/** Keys this module put into process.env (so a cleared value can be removed again). */
const applied = new Set<string>();

async function readStored(): Promise<Record<string, string>> {
  const rows = await db().unsafe<{ key: string; value: string }[]>(
    "select key, value from selfhost.settings",
  );
  const out: Record<string, string> = {};
  for (const r of rows) {
    if (!KEYS.has(r.key)) continue;
    const plain = (await decryptSecret(r.value)).trim();
    if (plain) out[r.key] = plain;
  }
  return out;
}

function apply(stored: Record<string, string>): void {
  const before = JSON.stringify(
    INTEGRATION_FIELDS.map((f) => process.env[f.key] ?? ""),
  );
  for (const f of INTEGRATION_FIELDS) {
    if (fromDeployment[f.key]) continue;
    const v = stored[f.key];
    if (v) {
      process.env[f.key] = v;
      applied.add(f.key);
    } else if (applied.has(f.key)) {
      delete process.env[f.key];
      applied.delete(f.key);
    }
  }
  // Mail: SMTP_SECURE follows the port unless the deployment set it; the Resend placeholder
  // only says "mail is on" and goes away with the SMTP host.
  if (
    !process.env["SMTP_HOST"]?.trim() &&
    process.env["RESEND_API_KEY"] === SMTP_PLACEHOLDER
  )
    delete process.env["RESEND_API_KEY"];
  const after = JSON.stringify(
    INTEGRATION_FIELDS.map((f) => process.env[f.key] ?? ""),
  );
  if (before !== after) resetMailTransport();
  installResendBridge();
}

let loading: Promise<void> | undefined;
/** Loads the panel values into this process. Safe to call often; failures keep what is set. */
export function loadIntegrations(): Promise<void> {
  loading ??= readStored()
    .then(apply)
    .catch((error) => {
      const msg = (error as Error)?.message ?? String(error);
      // Before the first migrate (or an older database) the table does not exist yet.
      if (!/selfhost\.settings|does not exist/.test(msg))
        console.error(`[selfhost] could not load panel settings: ${msg}`);
    })
    .finally(() => {
      loading = undefined;
    });
  return loading;
}

let timer: ReturnType<typeof setInterval> | undefined;
/** At startup, then every minute: other replicas pick up a change saved on one of them. */
export function startIntegrations(): void {
  void loadIntegrations();
  if (!timer) {
    timer = setInterval(() => void loadIntegrations(), 60_000);
    timer.unref?.();
  }
}

export type IntegrationState = {
  key: string;
  secret: boolean;
  source: "env" | "panel" | null;
  /** Non-secret values only. */
  value: string | null;
};

export async function integrationStates(): Promise<IntegrationState[]> {
  const stored = await readStored();
  return INTEGRATION_FIELDS.map((f) => {
    const source = fromDeployment[f.key]
      ? "env"
      : stored[f.key]
        ? "panel"
        : null;
    const raw = source === "env" ? fromDeployment[f.key] : stored[f.key];
    return {
      key: f.key,
      secret: f.secret,
      source,
      value: f.secret || !raw ? null : raw,
    };
  });
}

export class IntegrationError extends Error {}

/**
 * Saves the given keys: a string sets it, "" or null clears it, a missing key is unchanged.
 * Keys set by the deployment cannot be changed here.
 */
export async function saveIntegrations(values: unknown): Promise<string[]> {
  if (!values || typeof values !== "object" || Array.isArray(values))
    throw new IntegrationError("values must be an object");
  const changes: { key: string; value: string | null }[] = [];
  for (const [key, raw] of Object.entries(values as Record<string, unknown>)) {
    const field = INTEGRATION_FIELDS.find((f) => f.key === key);
    if (!field) throw new IntegrationError(`unknown setting: ${key}`);
    if (raw !== null && typeof raw !== "string")
      throw new IntegrationError(`${key}: must be text`);
    if (fromDeployment[key])
      throw new IntegrationError(
        `${key} is set in the server settings file (.env); change it there`,
      );
    const value = (raw ?? "").trim();
    if (value && field.check && !field.check(value))
      throw new IntegrationError(`${key}: invalid value`);
    changes.push({ key, value: value || null });
  }
  const sql = db();
  await sql.begin(async (tx) => {
    for (const c of changes) {
      if (c.value === null)
        await tx.unsafe("delete from selfhost.settings where key = $1", [
          c.key,
        ]);
      else
        await tx.unsafe(
          `insert into selfhost.settings (key, value, updated_at) values ($1, $2, now())
           on conflict (key) do update set value = excluded.value, updated_at = now()`,
          [c.key, await encryptSecret(c.value)],
        );
    }
  });
  await loadIntegrations();
  return changes.map((c) => c.key);
}
