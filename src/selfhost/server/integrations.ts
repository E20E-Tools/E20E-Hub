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
import { isPublicKey, syncBackupKeyFile } from "./backup-key";
import { parseHostKey } from "./ssh-hostkey";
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
  // Off-server backup copies (offsite.ts): any S3-compatible storage.
  {
    key: "OFFSITE_S3_BUCKET",
    secret: false,
    check: (v) => /^[A-Za-z0-9][A-Za-z0-9._-]{1,62}$/.test(v),
  },
  {
    key: "OFFSITE_S3_REGION",
    secret: false,
    check: (v) => /^[a-z0-9-]{1,40}$/.test(v),
  },
  {
    key: "OFFSITE_S3_ENDPOINT",
    secret: false,
    check: (v) => /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?(\/[\w./-]*)?$/.test(v),
  },
  {
    key: "OFFSITE_S3_ACCESS_KEY_ID",
    secret: false,
    check: (v) => /^[!-~]{4,256}$/.test(v),
  },
  {
    key: "OFFSITE_S3_SECRET_ACCESS_KEY",
    secret: true,
    check: (v) => /^[!-~]{4,512}$/.test(v),
  },
  {
    key: "OFFSITE_S3_PREFIX",
    secret: false,
    check: (v) => /^[A-Za-z0-9._/-]{1,200}$/.test(v) && !v.includes(".."),
  },
  // Other destinations through rclone (rclone.ts): SFTP, SMB, WebDAV, a mounted folder (NFS).
  {
    key: "OFFSITE_KIND",
    secret: false,
    check: (v) => /^(s3|sftp|smb|webdav|folder)$/.test(v),
  },
  {
    key: "OFFSITE_REMOTE_HOST",
    secret: false,
    check: (v) => /^[A-Za-z0-9.:-]{1,253}$/.test(v),
  },
  {
    key: "OFFSITE_REMOTE_PORT",
    secret: false,
    check: (v) => /^\d{1,5}$/.test(v) && Number(v) > 0 && Number(v) < 65536,
  },
  {
    key: "OFFSITE_REMOTE_USER",
    secret: false,
    check: (v) => /^[^\s/:\\]{1,256}$/.test(v),
  },
  {
    key: "OFFSITE_REMOTE_PASSWORD",
    secret: true,
    check: (v) => v.length <= 1024 && !/[\r\n]/.test(v),
  },
  {
    key: "OFFSITE_REMOTE_SSH_KEY",
    secret: true,
    check: (v) =>
      v.length <= 16_384 &&
      /^-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]+-----END [A-Z ]*PRIVATE KEY-----$/.test(
        v,
      ),
  },
  {
    key: "OFFSITE_REMOTE_HOST_KEY",
    secret: false,
    check: (v) => parseHostKey(v) !== null,
  },
  {
    key: "OFFSITE_REMOTE_DOMAIN",
    secret: false,
    check: (v) => /^[A-Za-z0-9.-]{1,64}$/.test(v),
  },
  {
    key: "OFFSITE_REMOTE_URL",
    secret: false,
    check: (v) =>
      /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?(\/[\w.~%@+/-]*)?$/.test(v),
  },
  {
    key: "OFFSITE_REMOTE_VENDOR",
    secret: false,
    check: (v) => /^(other|nextcloud|owncloud|sharepoint|fastmail)$/.test(v),
  },
  {
    key: "OFFSITE_REMOTE_PATH",
    secret: false,
    check: (v) =>
      /^[A-Za-z0-9._ /$-]{1,300}$/.test(v) && !v.split("/").includes(".."),
  },
  // Backup encryption (backup-key.ts): only the public key; the panel sets it after the admin
  // proved they saved the private key.
  { key: "BACKUP_PUBLIC_KEY", secret: false, check: isPublicKey },
  // Copies at the destination older than this many days are deleted (offsite.ts); empty: kept.
  {
    key: "OFFSITE_KEEP_DAYS",
    secret: false,
    check: (v) => /^\d{1,4}$/.test(v) && Number(v) >= 7 && Number(v) <= 3650,
  },
];
const KEYS = new Set(INTEGRATION_FIELDS.map((f) => f.key));

/** process.env as the deployment started it (.env / Helm secret), before any panel value. */
const original: Record<string, string | undefined> = {};
const SENDERS = ["NOTIFY_FROM", "NEWSLETTER_FROM"] as const;
for (const k of [...KEYS, "SMTP_SECURE", ...SENDERS])
  original[k] = process.env[k];

const isSmtp = (key: string) => key.startsWith("SMTP_");
/**
 * Keys the deployment decides, so the panel cannot change them. The SMTP settings count as one
 * group, owned by the deployment only when it set SMTP_HOST: docker-compose always passes
 * SMTP_PORT=587, which must not lock the port of a mail server entered in the panel.
 */
function fromDeployment(key: string): string | undefined {
  if (isSmtp(key) && !original["SMTP_HOST"]?.trim()) return undefined;
  return original[key]?.trim() || undefined;
}

function restore(key: string): void {
  const v = original[key];
  if (v === undefined) delete process.env[key];
  else process.env[key] = v;
}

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

const snapshot = () =>
  JSON.stringify(
    [...KEYS, "SMTP_SECURE", ...SENDERS].map((k) => process.env[k] ?? ""),
  );

function apply(stored: Record<string, string>): void {
  const before = snapshot();
  const panelSmtp =
    !fromDeployment("SMTP_HOST") && Boolean(stored["SMTP_HOST"]);
  for (const f of INTEGRATION_FIELDS) {
    if (fromDeployment(f.key)) continue;
    const v = stored[f.key];
    if (v && (!isSmtp(f.key) || panelSmtp)) process.env[f.key] = v;
    else restore(f.key);
  }
  if (panelSmtp) {
    // TLS from the port (465 = implicit TLS, else STARTTLS when offered).
    process.env["SMTP_SECURE"] =
      process.env["SMTP_PORT"] === "465" ? "true" : "false";
  } else restore("SMTP_SECURE");
  // Customer notices and the newsletter need a sender address: use the mail sender when
  // the deployment left NOTIFY_FROM / NEWSLETTER_FROM empty.
  const sender = senderAddress();
  for (const k of SENDERS) {
    if (original[k]?.trim()) continue;
    if (process.env["SMTP_HOST"]?.trim() && sender) process.env[k] = sender;
    else restore(k);
  }
  // The Resend placeholder only says "mail is on"; it goes away with the SMTP host.
  if (
    !process.env["SMTP_HOST"]?.trim() &&
    process.env["RESEND_API_KEY"] === SMTP_PLACEHOLDER
  )
    delete process.env["RESEND_API_KEY"];
  if (before !== snapshot()) resetMailTransport();
  installResendBridge();
  // The backup services read the encryption key from the shared uploads folder (Compose).
  void syncBackupKeyFile();
}

/** SMTP_FROM, else "E20E-Hub <user>" when the SMTP user is an e-mail address. */
function senderAddress(): string {
  const from = process.env["SMTP_FROM"]?.trim();
  if (from) return from;
  const user = process.env["SMTP_USER"]?.trim() ?? "";
  return user.includes("@") ? `E20E-Hub <${user}>` : "";
}

let loading: Promise<void> | undefined;
/** Loads the panel values into this process. Safe to call often; failures keep what is set. */
export function loadIntegrations(): Promise<void> {
  loading ??= readStored()
    .then(apply)
    .catch((error) => {
      // 42P01: before the first migrate (or an older database) the table is not there yet.
      if ((error as { code?: string })?.code !== "42P01")
        console.error(
          `[selfhost] could not load panel settings: ${(error as Error)?.message ?? error}`,
        );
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
    const source = fromDeployment(f.key)
      ? "env"
      : stored[f.key]
        ? "panel"
        : null;
    const raw = source === "env" ? fromDeployment(f.key) : stored[f.key];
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
    if (fromDeployment(key))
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
  // A load that started before the commit would apply the old values: wait for it, then
  // load again so this save is in use when the request returns.
  if (loading) await loading;
  await loadIntegrations();
  // The backup services must see a new key (or none) as soon as the request returns.
  if (changes.some((c) => c.key === "BACKUP_PUBLIC_KEY"))
    await syncBackupKeyFile();
  return changes.map((c) => c.key);
}
