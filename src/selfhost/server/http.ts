import type { QuerySpec } from "../supabase-js/spec";
import { selfhostConfig } from "./config";
import { ANON, db, type RequestAuth } from "./db";
import { executeSpec } from "./execute";
import * as auth from "./auth";
import { serveObject, StorageBucket } from "./storage";
import { realtimeStream, type Subscription } from "./realtime";
import { metricsResponse } from "./metrics";
import { adminClaims, diagnosticsResponse, statusResponse } from "./status";
import {
  IntegrationError,
  integrationStates,
  saveIntegrations,
} from "./integrations";
import {
  isPublicKey,
  newBackupKeyPair,
  publicKeyOfPrivate,
} from "./backup-key";
import { sendTestMail } from "./mail";
import { sendTestReleaseMail } from "./alerts";
import { backupDir, backupLink, serveBackupFile } from "./ops";
import { runOffsite, syncOffsiteTarget, testOffsite } from "./offsite";
import {
  JobError,
  maintenance,
  receiveUpload,
  recentJobs,
  requestJob,
} from "./backup-jobs";
import { capabilities } from "./platform";
import { dropDecrypted, stageDecrypted } from "./restore-key";
import {
  DbPasswordError,
  dbPasswordInfo,
  requestDbPassword,
} from "./db-password";
import { actorFrom, recordActivity } from "./audit";
import {
  changeSite,
  requestCertificateRenewal,
  SiteError,
  siteInfo,
  tlsNameAllowed,
} from "./site";
import {
  exportContent,
  importContent,
  MAX_IMPORT_BYTES,
  type ContentFile,
} from "./content-transfer";
import {
  COOKIE as OIDC_COOKIE,
  cookieHeader as oidcCookieHeader,
  finish as oidcFinish,
  oidcSettings,
  readCookie as oidcReadCookie,
  SsoRefused,
  startUrl as oidcStartUrl,
} from "./oidc";

/**
 * HTTP endpoints of the self-hosted backend, served by the app itself under /api/selfhost/*.
 * They replace what the browser used to call on Supabase (Auth, PostgREST, Storage, Realtime).
 */

const PREFIX = "/api/selfhost/";
const MAX_JSON = 1024 * 1024;

const json = (
  body: unknown,
  status = 200,
  extra: Record<string, string> = {},
) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "no-store", ...extra },
  });

function bearer(request: Request): string | undefined {
  const m = /^Bearer\s+(\S+)$/i.exec(
    request.headers.get("authorization") ?? "",
  );
  return m?.[1];
}

async function requestAuth(request: Request): Promise<RequestAuth | "invalid"> {
  const token = bearer(request);
  if (!token) return ANON;
  const claims = await auth.verifiedClaims(token);
  return claims ? { role: "authenticated", claims } : "invalid";
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_JSON) throw new Error("too large");
  const text = await request.text();
  if (text.length > MAX_JSON) throw new Error("too large");
  return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

function crossSite(request: Request): boolean {
  return request.headers.get("sec-fetch-site") === "cross-site";
}

export function clientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip")?.trim() || "unknown-client";
}

/**
 * Behind Caddy/Traefik/ingress-nginx the client address arrives in X-Forwarded-For. Upstream
 * E20E-Hub reads the client IP from `cf-connecting-ip` (Cloudflare) only, so translate the
 * trusted hop into that header and drop any value the client sent itself.
 */
export function withClientIp(request: Request): Request {
  const hops = selfhostConfig().trustProxyHops;
  const behindCloudflare = process.env["TRUST_CLOUDFLARE"] === "true";
  const headers = new Headers(request.headers);
  if (!behindCloudflare) headers.delete("cf-connecting-ip");
  if (!headers.has("cf-connecting-ip") && hops > 0) {
    const chain = (headers.get("x-forwarded-for") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const ip = chain[chain.length - hops];
    if (ip && /^[0-9a-fA-F:.]{2,45}$/.test(ip))
      headers.set("cf-connecting-ip", ip);
  }
  const hasBody = !["GET", "HEAD"].includes(request.method);
  return new Request(request.url, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    signal: request.signal,
    redirect: request.redirect,
    // @ts-expect-error Node needs duplex for streaming request bodies
    duplex: hasBody ? "half" : undefined,
  });
}

const redirect = (location: string, cookie?: string): Response => {
  const headers = new Headers({
    location,
    "cache-control": "no-store",
    "referrer-policy": "no-referrer",
  });
  if (cookie) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
};

async function oidcStart(url: URL): Promise<Response> {
  const s = oidcSettings();
  if (!s) return json({ message: "Single sign-on is not configured" }, 404);
  const { appUrl } = selfhostConfig();
  const target = auth.safeRedirect(
    url.searchParams.get("redirect_to") || `${appUrl}/admin`,
  );
  try {
    const { url: to, cookie } = await oidcStartUrl(s, target);
    return redirect(to, cookie);
  } catch (e) {
    console.error("[selfhost] SSO start failed:", (e as Error).message);
    return redirect(`${appUrl}/admin?sso_error=unavailable`);
  }
}

async function oidcCallback(request: Request, url: URL): Promise<Response> {
  const s = oidcSettings();
  if (!s) return json({ message: "Single sign-on is not configured" }, 404);
  const { appUrl } = selfhostConfig();
  const clear = oidcCookieHeader("", 0);
  try {
    const who = await oidcFinish(
      s,
      url,
      oidcReadCookie(request.headers.get("cookie"), OIDC_COOKIE),
    );
    const result = await auth.ssoSignIn({
      email: who.email,
      name: who.name,
      emailVerified: who.emailVerified,
      isAdmin: who.isAdmin,
      // Creating accounts for anyone is only safe when the domains are limited.
      autoCreate: s.autoCreate && s.allowedDomains.length > 0,
    });
    if ("error" in result) {
      console.warn(
        `[selfhost] SSO sign-in refused (${result.error}) for a user without an account`,
      );
      return redirect(`${appUrl}/admin?sso_error=${result.error}`, clear);
    }
    return redirect(
      `${who.redirect.split("#")[0]}#${auth.sessionFragment(result.session, "sso")}`,
      clear,
    );
  } catch (e) {
    if (e instanceof SsoRefused) {
      console.warn(`[selfhost] SSO sign-in refused (${e.code})`);
      return redirect(`${appUrl}/admin?sso_error=${e.code}`, clear);
    }
    console.error("[selfhost] SSO sign-in failed:", (e as Error).message);
    return redirect(`${appUrl}/admin?sso_error=failed`, clear);
  }
}

async function health(): Promise<Response> {
  try {
    await db()`select 1`;
    return json({ ok: true, database: "ok" });
  } catch {
    return json({ ok: false, database: "unreachable" }, 503);
  }
}

/**
 * Site content export / import (content-transfer.ts), administrators only. The admin check
 * comes before the body is read; the import body has its own size limit.
 */
async function contentTransfer(
  request: Request,
  route: string,
  method: string,
): Promise<Response> {
  const token = bearer(request);
  const claims = token ? await adminClaims(token) : null;
  if (!claims) return json({ message: "Admins only" }, 403);
  if (route === "content/export") {
    if (method !== "GET") return json({ message: "Method not allowed" }, 405);
    const host = new URL(selfhostConfig().appUrl || request.url).host;
    const file = await exportContent(host);
    await recordActivity(actorFrom(claims), "server.content-export");
    const day = new Date().toISOString().slice(0, 10);
    return new Response(JSON.stringify(file), {
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        "content-disposition": `attachment; filename="ea-hub-content-${day}.json"`,
      },
    });
  }
  if (method !== "POST") return json({ message: "Method not allowed" }, 405);
  if (crossSite(request))
    return json({ message: "Cross-site request refused" }, 403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_IMPORT_BYTES)
    return json({ message: "The file is larger than 64 MB" }, 413);
  const text = await request.text();
  if (text.length > MAX_IMPORT_BYTES)
    return json({ message: "The file is larger than 64 MB" }, 413);
  let pkg: ContentFile;
  try {
    pkg = JSON.parse(text) as ContentFile;
  } catch {
    return json({ message: "Not a JSON file" }, 400);
  }
  try {
    const sub = typeof claims["sub"] === "string" ? claims["sub"] : null;
    const imported = await importContent(pkg, sub);
    await recordActivity(actorFrom(claims), "server.content-import");
    return json({ imported });
  } catch (e) {
    const status = (e as { status?: number }).status;
    if (status === 400) return json({ message: (e as Error).message }, 400);
    throw e;
  }
}

/**
 * Mail and optional keys from the admin panel (integrations.ts), administrators only.
 *   GET  settings/integrations        which keys are set, where, and non-secret values
 *   POST settings/integrations        { values: { KEY: "text" | "" | null } }
 *   POST settings/integrations/test   sends a test e-mail to the signed-in admin
 *   POST settings/integrations/test-release   the new-release e-mail, as a test, to that admin
 *   POST settings/integrations/backup-keygen  a new backup encryption key pair (shown once)
 *   POST settings/integrations/backup-key     { publicKey, privateKey }: on, if they match
 */
async function integrations(
  request: Request,
  route: string,
  method: string,
): Promise<Response> {
  const token = bearer(request);
  const claims = token ? await adminClaims(token) : null;
  if (!claims) return json({ message: "Admins only" }, 403);
  if (route === "settings/integrations" && method === "GET")
    return json({ settings: await integrationStates() });
  if (method !== "POST") return json({ message: "Method not allowed" }, 405);
  if (crossSite(request))
    return json({ message: "Cross-site request refused" }, 403);
  if (Number(request.headers.get("content-length") ?? 0) > 64 * 1024)
    return json({ message: "Request too large" }, 413);
  if (route === "settings/integrations/test-offsite") {
    try {
      return json(await testOffsite());
    } catch (e) {
      // The storage's own reason (bad key, no such bucket…), without secrets.
      return json(
        { message: String((e as Error)?.message ?? e).slice(0, 300) },
        502,
      );
    }
  }
  if (route === "settings/integrations/test-release") {
    const to = typeof claims["email"] === "string" ? claims["email"] : "";
    if (!to) return json({ message: "Your account has no e-mail" }, 400);
    try {
      const version = await sendTestReleaseMail(to);
      return json({ sent: to, version });
    } catch (e) {
      return json(
        { message: String((e as Error)?.message ?? e).slice(0, 300) },
        502,
      );
    }
  }
  if (
    route === "settings/integrations/backup-keygen" ||
    route === "settings/integrations/backup-key"
  ) {
    if (!capabilities().offsitePanel)
      return json(
        {
          message:
            "Set backup.encryption.publicKey in the Helm values on this platform",
        },
        409,
      );
    if (process.env["BACKUP_PUBLIC_KEY"]?.trim() && route.endsWith("keygen"))
      return json({ message: "Backup encryption is on already" }, 409);
    // A new pair: the private key goes to this admin's browser only, never stored or logged.
    if (route.endsWith("keygen")) return json(newBackupKeyPair());
    let body: { publicKey?: unknown; privateKey?: unknown };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return json({ message: "Not JSON" }, 400);
    }
    const pub = typeof body.publicKey === "string" ? body.publicKey.trim() : "";
    const priv = typeof body.privateKey === "string" ? body.privateKey : "";
    if (!isPublicKey(pub)) return json({ message: "Invalid public key" }, 400);
    if (publicKeyOfPrivate(priv) !== pub)
      return json(
        { message: "The private key does not match: paste the one shown" },
        400,
      );
    try {
      await saveIntegrations({ BACKUP_PUBLIC_KEY: pub });
    } catch (e) {
      if (e instanceof IntegrationError)
        return json({ message: e.message }, 400);
      throw e;
    }
    await recordActivity(actorFrom(claims), "server.backup-encryption", "on");
    return json({ on: true });
  }
  if (route === "settings/integrations/test") {
    const to = typeof claims["email"] === "string" ? claims["email"] : "";
    if (!to) return json({ message: "Your account has no e-mail" }, 400);
    try {
      await sendTestMail(to);
      return json({ sent: to });
    } catch (e) {
      // The SMTP server's own reason (auth failed, connection refused…), without secrets.
      const reason = String((e as Error)?.message ?? e).slice(0, 300);
      return json({ message: reason }, 502);
    }
  }
  let body: { values?: unknown };
  try {
    body = (await request.json()) as { values?: unknown };
  } catch {
    return json({ message: "Not JSON" }, 400);
  }
  // The generic route can only turn backup encryption off: turning it on goes through
  // backup-key, which proves the admin saved the private key.
  const key = (body.values as Record<string, unknown> | null | undefined)?.[
    "BACKUP_PUBLIC_KEY"
  ];
  if (key !== undefined && key !== null && key !== "")
    return json(
      { message: "Turn backup encryption on in Backup encryption" },
      400,
    );
  try {
    const saved = await saveIntegrations(body.values);
    // The key names only, never their values.
    if (saved.length)
      await recordActivity(
        actorFrom(claims),
        "server.mail-and-keys",
        saved.join(", "),
      );
    // A new destination: the backups count as not copied there yet.
    if (saved.some((k) => k.startsWith("OFFSITE_")))
      await syncOffsiteTarget().catch(() => {});
    return json({ saved });
  } catch (e) {
    if (e instanceof IntegrationError) return json({ message: e.message }, 400);
    throw e;
  }
}

/**
 * The site address and its certificate (site.ts), administrators only.
 *   GET  settings/site          address, temporary or not, certificate and its expiry
 *   POST settings/site          { host } moves the site to that domain (DNS check, certificate)
 *   POST settings/site/renew    a new certificate for the current address (202: Caddy restarts)
 */
async function siteRoutes(
  request: Request,
  route: string,
  method: string,
): Promise<Response> {
  const token = bearer(request);
  const claims = token ? await adminClaims(token) : null;
  if (!claims) return json({ message: "Admins only" }, 403);
  if (route === "settings/site" && method === "GET")
    return json(await siteInfo());
  if (method !== "POST") return json({ message: "Method not allowed" }, 405);
  if (crossSite(request))
    return json({ message: "Cross-site request refused" }, 403);
  try {
    if (route === "settings/site/renew") {
      // 202: Caddy restarts after this answer; GET settings/site shows the new certificate.
      const { previous } = await requestCertificateRenewal();
      await recordActivity(actorFrom(claims), "server.certificate-renew");
      return json({ renewing: true, previous }, 202);
    }
    if (route === "settings/site") {
      const body = (await request.json().catch(() => ({}))) as {
        host?: unknown;
      };
      const host = String(body.host ?? "");
      const changed = await changeSite(host);
      await recordActivity(actorFrom(claims), "server.site-address", host);
      return json(changed);
    }
  } catch (e) {
    if (e instanceof SiteError) return json({ message: e.message }, 400);
    throw e;
  }
  return json({ message: "Not found" }, 404);
}

/**
 * New database passwords (db-password.ts), administrators only. Never returns a password.
 *   GET  settings/db-password   whether the agent runs here, and the last change
 *   POST settings/db-password   { password } asks the agent for new passwords
 */
async function dbPasswordRoutes(
  request: Request,
  method: string,
): Promise<Response> {
  const token = bearer(request);
  const claims = token ? await adminClaims(token) : null;
  if (!claims) return json({ message: "Admins only" }, 403);
  if (method === "GET") return json(await dbPasswordInfo());
  if (method !== "POST") return json({ message: "Method not allowed" }, 405);
  if (crossSite(request))
    return json({ message: "Cross-site request refused" }, 403);
  const body = (await request.json().catch(() => ({}))) as {
    password?: unknown;
  };
  // It restarts the site: the admin's password again, not only a session.
  if (
    !(await auth.confirmPassword(
      String(claims["sub"]),
      body.password,
      clientIp(request),
    ))
  )
    return json(
      {
        message:
          "Type your password to confirm (accounts that sign in only with SSO: use the command line).",
      },
      403,
    );
  try {
    const who = typeof claims["email"] === "string" ? claims["email"] : "admin";
    const job = await requestDbPassword(who);
    await recordActivity(actorFrom(claims), "server.db-password-requested");
    return json({ job });
  } catch (e) {
    if (e instanceof DbPasswordError) return json({ message: e.message }, 409);
    throw e;
  }
}

/**
 * Backup tasks for administrators (backup-jobs.ts; Docker Compose only):
 *   GET  backups/jobs     recent tasks and whether a restore is running
 *   POST backups/jobs     { kind: backup | verify | restore | import | update, name?, id?,
 *                           privateKey? (restore of an encrypted backup; never stored) }
 *   POST backups/upload   ?file=database.dump|storage.tar.gz[&id=…] (raw body)
 */
async function backupTasks(
  request: Request,
  route: string,
  method: string,
): Promise<Response> {
  const token = bearer(request);
  const claims = token ? await adminClaims(token) : null;
  if (!claims) return json({ message: "Admins only" }, 403);
  // A Helm install with the chart's updater has the task list for "Update now" only.
  const updateOnly = !capabilities().backupTasks && capabilities().selfUpdate;
  if (!capabilities().backupTasks && !updateOnly)
    return json(
      {
        message:
          "On this platform backups are run by its own tools (see the backup guide).",
      },
      409,
    );
  if (route === "backups/jobs" && method === "GET")
    return json({
      jobs: await recentJobs(),
      maintenance: await maintenance(Date.now(), true),
    });
  if (method !== "POST") return json({ message: "Method not allowed" }, 405);
  if (crossSite(request))
    return json({ message: "Cross-site request refused" }, 403);
  const who = typeof claims["email"] === "string" ? claims["email"] : "admin";
  try {
    if (updateOnly && route !== "backups/jobs")
      return json({ message: "Only updates run from the panel here." }, 409);
    if (route === "backups/upload") return json(await receiveUpload(request));
    const body = (await request.json().catch(() => ({}))) as {
      kind?: unknown;
      name?: unknown;
      id?: unknown;
      password?: unknown;
      privateKey?: unknown;
    };
    if (updateOnly && body.kind !== "update")
      return json({ message: "Only updates run from the panel here." }, 409);
    // Replacing the site's data needs the admin's password again, not only a session.
    if (
      (body.kind === "restore" || body.kind === "import") &&
      !(await auth.confirmPassword(
        String(claims["sub"]),
        body.password,
        clientIp(request),
      ))
    )
      return json(
        {
          message:
            "Type your password to confirm (accounts that sign in only with SSO: use the command line).",
        },
        403,
      );
    // An encrypted backup: decrypted first, so a wrong key fails before anything starts.
    const decrypt =
      body.kind === "restore" &&
      typeof body.privateKey === "string" &&
      body.privateKey.trim() !== "";
    if (decrypt)
      await stageDecrypted(String(body.name), String(body.privateKey));
    const job = await requestJob(
      body.kind,
      body.kind === "import" ? body.id : body.name,
      who,
    ).catch(async (e: unknown) => {
      if (decrypt) await dropDecrypted(String(body.name));
      throw e;
    });
    // Asked for: the task runs on the server afterwards (a restore is recorded again when done).
    await recordActivity(
      actorFrom(claims),
      `server.${String(body.kind)}-requested`,
      typeof body.name === "string" ? body.name : "",
    );
    return json({ job });
  } catch (e) {
    if (e instanceof JobError) return json({ message: e.message }, 400);
    throw e;
  }
}

export async function handleSelfhost(
  request: Request,
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname === "/healthz" || url.pathname === "/api/selfhost/health")
    return health();
  if (url.pathname === "/metrics" && request.method === "GET")
    return metricsResponse(request);
  if (!url.pathname.startsWith(PREFIX)) return null;
  const route = url.pathname.slice(PREFIX.length);
  const method = request.method.toUpperCase();
  try {
    // ---------- storage files (GET, signed or public) ----------
    if (method === "GET" && route.startsWith("storage/object/sign/"))
      return await serveObject(
        url,
        "sign",
        route.slice("storage/object/sign/".length),
      );
    if (method === "GET" && route.startsWith("storage/object/public/"))
      return await serveObject(
        url,
        "public",
        route.slice("storage/object/public/".length),
      );

    // ---------- recovery link from the email ----------
    if (method === "GET" && route === "auth/verify") {
      const target = await auth.verifyRecovery(
        url.searchParams.get("token") ?? "",
        url.searchParams.get("redirect_to") ?? undefined,
      );
      return new Response(null, {
        status: 303,
        headers: {
          location: target,
          "cache-control": "no-store",
          "referrer-policy": "no-referrer",
        },
      });
    }

    // ---------- single sign-on (OpenID Connect) ----------
    if (method === "GET" && route === "auth/settings") {
      const s = oidcSettings();
      return json({
        sso: s ? { enabled: true, label: s.label } : { enabled: false },
      });
    }
    if (method === "GET" && route === "status") return statusResponse(request);
    if (method === "GET" && route === "diagnostics")
      return diagnosticsResponse(request);
    if (route === "content/export" || route === "content/import")
      return await contentTransfer(request, route, method);
    if (
      route === "settings/integrations" ||
      route === "settings/integrations/test" ||
      route === "settings/integrations/test-release" ||
      route === "settings/integrations/backup-keygen" ||
      route === "settings/integrations/backup-key" ||
      route === "settings/integrations/test-offsite"
    )
      return await integrations(request, route, method);
    // Caddy asks before it requests a certificate for a name (on-demand TLS).
    if (route === "tls/allowed" && method === "GET")
      return tlsNameAllowed(url.searchParams.get("domain") ?? "")
        ? new Response("ok")
        : new Response("not this site", { status: 403 });
    if (route.startsWith("settings/site"))
      return await siteRoutes(request, route, method);
    if (route === "settings/db-password")
      return await dbPasswordRoutes(request, method);
    // Backups: an admin asks for a link (POST), the browser downloads it (GET, signed).
    if (route === "backups/link" && method === "POST") {
      const token = bearer(request);
      const claims = token ? await adminClaims(token) : null;
      if (!claims) return json({ message: "Admins only" }, 403);
      if (crossSite(request))
        return json({ message: "Cross-site request refused" }, 403);
      const body = (await request.json().catch(() => ({}))) as {
        name?: unknown;
        file?: unknown;
      };
      const name = String(body.name ?? "");
      const file = String(body.file ?? "");
      const link = backupLink(name, file);
      if (!link) return json({ message: "Not found" }, 404);
      await recordActivity(
        actorFrom(claims),
        "server.backup-download",
        `${name}/${file}`,
      );
      return json({ url: link });
    }
    // Copy backups off the server now instead of at the next hourly round.
    if (route === "backups/offsite" && method === "POST") {
      const token = bearer(request);
      const claims = token ? await adminClaims(token) : null;
      if (!claims) return json({ message: "Admins only" }, 403);
      if (crossSite(request))
        return json({ message: "Cross-site request refused" }, 403);
      if (!backupDir())
        return json(
          {
            message:
              "Here the backup job copies backups off the server (Helm: backup.offsite).",
          },
          409,
        );
      try {
        const result = await runOffsite();
        await recordActivity(actorFrom(claims), "server.offsite-copy");
        return json(result);
      } catch (e) {
        return json(
          { message: String((e as Error)?.message ?? e).slice(0, 300) },
          502,
        );
      }
    }
    if (route === "backups/jobs" || route === "backups/upload")
      return await backupTasks(request, route, method);
    if (route === "backups/download" && method === "GET")
      return await serveBackupFile(url);
    if (method === "GET" && route === "auth/oidc/start") return oidcStart(url);
    if (method === "GET" && route === "auth/oidc/callback")
      return oidcCallback(request, url);

    if (
      method !== "POST" &&
      !(method === "GET" && route === "auth/user") &&
      !(method === "PUT" && route === "auth/user")
    )
      return json({ message: "Method not allowed" }, 405);
    if (method !== "GET" && crossSite(request))
      return json({ message: "Cross-site request refused" }, 403);

    switch (route) {
      case "auth/token": {
        const body = await readJson(request);
        const grant = url.searchParams.get("grant_type") ?? body["grant_type"];
        const r =
          grant === "refresh_token"
            ? await auth.refreshSession(String(body["refresh_token"] ?? ""))
            : await auth.signInWithPassword(
                String(body["email"] ?? ""),
                String(body["password"] ?? ""),
                clientIp(request),
              );
        if (r.error)
          return json(
            {
              error: r.error.code,
              code: r.error.code,
              message: r.error.message,
            },
            r.error.status,
          );
        return json(r.session);
      }
      case "auth/logout": {
        const token = bearer(request);
        const scope = url.searchParams.get("scope");
        if (token)
          await auth.signOut(
            token,
            scope === "global" || scope === "others" ? scope : "local",
          );
        return new Response(null, { status: 204 });
      }
      case "auth/recover": {
        const body = await readJson(request);
        await auth.sendRecovery(
          String(body["email"] ?? ""),
          (body["redirect_to"] as string) || undefined,
          clientIp(request),
        );
        return json({});
      }
      case "auth/user": {
        const token = bearer(request);
        if (!token)
          return json(
            { code: "session_not_found", message: "Auth session missing!" },
            401,
          );
        if (method === "PUT") {
          const body = await readJson(request);
          const r = await auth.updateOwnUser(token, {
            password:
              typeof body["password"] === "string"
                ? body["password"]
                : undefined,
            data: body["data"] as Record<string, unknown> | undefined,
          });
          return r.error
            ? json(
                { code: r.error.code, message: r.error.message },
                r.error.status,
              )
            : json(r.user);
        }
        const r = await auth.userFromToken(token);
        return r.error
          ? json(
              { code: r.error.code, message: r.error.message },
              r.error.status,
            )
          : json(r.user);
      }
    }

    const who = await requestAuth(request);
    if (who === "invalid")
      return json({ code: "PGRST301", message: "JWT expired or invalid" }, 401);

    switch (route) {
      case "rest": {
        const body = await readJson(request);
        const spec = body["spec"] as QuerySpec;
        if (!spec || typeof spec !== "object")
          return json({ message: "Missing spec" }, 400);
        const result = await executeSpec({ ...spec, schema: "public" }, who);
        return json(result, 200);
      }
      case "storage/sign": {
        const body = await readJson(request);
        const bucket = new StorageBucket(String(body["bucket"] ?? ""), who);
        const r = await bucket.createSignedUrl(
          String(body["path"] ?? ""),
          Number(body["expiresIn"] ?? 60),
          {
            download: body["download"] as boolean | string | undefined,
          },
        );
        return json(r, 200);
      }
      case "realtime": {
        const body = await readJson(request);
        const subs = Array.isArray(body["subscriptions"])
          ? (body["subscriptions"] as Subscription[])
          : [];
        const token = bearer(request);
        return realtimeStream(subs, who, request.signal, async () =>
          token ? Boolean(await auth.verifiedClaims(token)) : true,
        );
      }
    }
    return json({ message: "Not found" }, 404);
  } catch (error) {
    if (
      error instanceof SyntaxError ||
      (error as Error)?.message === "too large"
    )
      return json({ message: "Invalid request body" }, 400);
    console.error(
      "[selfhost] request failed",
      (error as Error)?.message ?? error,
    );
    return json({ message: "Server error" }, 500);
  }
}
