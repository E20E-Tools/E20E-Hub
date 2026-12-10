/**
 * The first admin account, created in the browser on the first visit: the deployment no longer
 * asks for an account name or a password.
 *
 * Until an admin exists, /admin leads to /setup, a page that asks for an e-mail, a password and
 * the one-time setup code. The code is derived from APP_ENCRYPTION_KEY, so only whoever deployed
 * the site can read it: the setup wizard prints it, `node selfhost/scripts/setup-code.mjs` prints
 * it (the migrate step's log names that command, never the code). Without the code, nobody who finds
 * the new site first can claim it. Once an admin exists the page is closed for good.
 *
 * ADMIN_EMAIL / ADMIN_PASSWORD still create the first admin during the deployment, for
 * automated installs: then this page never shows.
 */
import { hkdfSync, timingSafeEqual } from "node:crypto";
import { allowAttempt, UNKNOWN_CLIENT } from "./auth";
import { hashPassword } from "./crypto";
import { db } from "./db";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32: no I, L, O, U

/**
 * A code chosen by the deployment (SETUP_CODE, at least 16 letters or digits; the Helm chart
 * generates one so the end of the install can show it), grouped like the derived one.
 */
export function chosenSetupCode(
  value = process.env["SETUP_CODE"] ?? "",
): string {
  const code = value.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
  return code.length >= 16 ? code.match(/.{1,4}/g)!.join("-") : "";
}

/** XXXX-XXXX-XXXX-XXXX (80 bits). Empty without APP_ENCRYPTION_KEY. SETUP_CODE wins. */
export function setupCode(root?: string): string {
  if (root === undefined) {
    const chosen = chosenSetupCode();
    if (chosen) return chosen;
    root = process.env["APP_ENCRYPTION_KEY"]?.trim() ?? "";
  }
  if (root.length < 32) return "";
  const bytes = Buffer.from(
    hkdfSync("sha256", root, "ea-hub-selfhost", "first-run-setup-code", 10),
  );
  const bits = [...bytes].map((b) => b.toString(2).padStart(8, "0")).join("");
  let out = "";
  for (let i = 0; i < 80; i += 5)
    out += ALPHABET[Number.parseInt(bits.slice(i, i + 5), 2)];
  return out.match(/.{4}/g)!.join("-");
}

/** What people type: any case, with or without dashes or spaces, O for 0, I/L for 1. */
export function normalizeCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1")
    .replace(/[^0-9A-Z]/g, "");
}

function codeMatches(typed: string): boolean {
  const want = Buffer.from(normalizeCode(setupCode()));
  const got = Buffer.from(normalizeCode(typed));
  return (
    want.length > 0 && got.length === want.length && timingSafeEqual(got, want)
  );
}

let adminExists = false;
let checked: { at: number; value: boolean } | null = null;

/** true while no admin account exists (cached; once an admin exists, for good). */
export async function needsSetup(now = Date.now()): Promise<boolean> {
  if (adminExists) return false;
  if (checked && now - checked.at < 5000) return checked.value;
  let value = false;
  try {
    const rows = await db().unsafe<{ e: boolean }[]>(
      "select exists (select 1 from public.user_roles where role = 'admin') as e",
    );
    adminExists = rows[0]?.e === true;
    value = !adminExists;
  } catch {
    value = false; // no database yet: let the normal pages explain
  }
  checked = { at: now, value };
  return value;
}

/** For tests. */
export function resetSetupCache(): void {
  adminExists = false;
  checked = null;
}

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

function page(body: string, status = 200): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>E20E-Hub setup</title>
<style>body{font-family:system-ui,sans-serif;background:#f6f7f9;color:#1f2328;margin:0;display:grid;place-items:center;min-height:100vh}
main{background:#fff;border:1px solid #d8dee4;border-radius:12px;max-width:26rem;width:calc(100% - 2rem);padding:1.75rem;box-sizing:border-box}
h1{font-size:1.35rem;margin:0 0 .25rem}p{color:#57606a;line-height:1.5;margin:.25rem 0 1rem}
label{display:block;font-weight:600;font-size:.9rem;margin:.9rem 0 .3rem}
input{width:100%;box-sizing:border-box;padding:.6rem .7rem;border:1px solid #d0d7de;border-radius:8px;font-size:1rem}
button,.button{margin-top:1.25rem;width:100%;padding:.7rem;border:0;border-radius:8px;background:#1f6feb;color:#fff;font-size:1rem;font-weight:600;cursor:pointer;display:block;text-align:center;text-decoration:none}
.error{background:#ffebe9;border:1px solid #ff8182;color:#82071e;border-radius:8px;padding:.6rem .8rem}
.hint{font-size:.8rem;color:#6e7781;margin-top:.3rem}[dir=rtl]{text-align:right}</style></head>
<body><main>${body}</main></body></html>`;
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}

function form(error = "", email = ""): Response {
  return page(
    `<h1>Create the admin account</h1>
<p>This site has no administrator yet. Choose the e-mail and password you will sign in with.</p>
<p dir="rtl" lang="ar">Ø£Ù†Ø´Ø¦ Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø¯ÙŠØ±: Ø§Ø®ØªØ± Ø§Ù„Ø¨Ø±ÙŠØ¯ ÙˆÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ù„Ø°ÙŠÙ† Ø³ØªØ¯Ø®Ù„ Ø¨Ù‡Ù…Ø§.</p>
${error ? `<p class="error" role="alert">${esc(error)}</p>` : ""}
<form method="post" action="/setup">
<label for="code">Setup code</label>
<input id="code" name="code" autocomplete="off" spellcheck="false" required placeholder="XXXX-XXXX-XXXX-XXXX">
<p class="hint">Shown at the end of the setup wizard, in the install notes (Helm, Rancher), or with
<code>node selfhost/scripts/setup-code.mjs</code> in the app container.</p>
<label for="email">E-mail</label>
<input id="email" name="email" type="email" autocomplete="username" required value="${esc(email)}">
<label for="password">Password (at least 10 characters)</label>
<input id="password" name="password" type="password" autocomplete="new-password" minlength="10" required>
<label for="confirm">Password again</label>
<input id="confirm" name="confirm" type="password" autocomplete="new-password" minlength="10" required>
<button type="submit">Create the admin account</button>
</form>`,
    error ? 400 : 200,
  );
}

const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
/** The original project's contact address, the column default: never a customer's. */
const UPSTREAM_CONTACT = "ea@e20e.tools";

/**
 * /setup (GET: the form, POST: create the admin) and /admin â†’ /setup while there is no admin.
 * null: not a first-run request.
 */
export async function firstRun(
  request: Request,
  clientIp: string,
): Promise<Response | null> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const isSetup = url.pathname === "/setup";
  const isAdmin =
    method === "GET" &&
    (url.pathname === "/admin" || url.pathname.startsWith("/admin/"));
  if (!isSetup && !isAdmin) return null;
  if (!(await needsSetup())) {
    if (!isSetup) return null;
    return new Response(null, {
      status: 303,
      headers: { location: "/admin", "cache-control": "no-store" },
    });
  }
  if (isAdmin)
    return new Response(null, {
      status: 303,
      headers: { location: "/setup", "cache-control": "no-store" },
    });
  if (method === "GET" || method === "HEAD") return form();
  if (method !== "POST") return new Response(null, { status: 405 });

  // Only a form posted from this site.
  const origin = request.headers.get("origin");
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && origin !== "null" && new URL(origin).host !== url.host)
  )
    return page(
      "<h1>Refused</h1><p>The form must be sent from this site.</p>",
      403,
    );
  const tooMany = () =>
    form("Too many attempts. Wait a quarter of an hour and try again.");
  // 10 tries per client address and quarter of an hour. Without a known address (no proxy
  // header) all visitors would share that limit, and one of them could keep the right code
  // out: then only wrong codes count. The code itself (80 bits) is what stops guessing.
  const known = clientIp !== UNKNOWN_CLIENT;
  if (known && !(await allowAttempt("selfhost-setup-ip", clientIp, 10, 900)))
    return tooMany();
  let fields: FormData;
  try {
    fields = await request.formData();
  } catch {
    return form("The form could not be read. Try again.");
  }
  const get = (k: string) => String(fields.get(k) ?? "");
  const email = get("email").trim().toLowerCase();
  const password = get("password");
  if (!codeMatches(get("code"))) {
    if (!known && !(await allowAttempt("selfhost-setup-ip", clientIp, 10, 900)))
      return tooMany();
    return form("The setup code is not right.", email);
  }
  if (!EMAIL.test(email) || email.length > 254)
    return form("That is not a valid e-mail address.", email);
  if (password.length < 10 || password.length > 256)
    return form("The password must have at least 10 characters.", email);
  if (password !== get("confirm"))
    return form("The two passwords do not match.", email);

  const hash = await hashPassword(password);
  const created = await db().begin(async (tx) => {
    // One at a time, and only while there is still no admin.
    await tx.unsafe(
      "select pg_advisory_xact_lock(hashtext('ea-hub-first-admin'))",
    );
    const admin = await tx.unsafe<{ e: boolean }[]>(
      "select exists (select 1 from public.user_roles where role = 'admin') as e",
    );
    if (admin[0]?.e) return false;
    const rows = await tx.unsafe<{ id: string }[]>(
      `insert into auth.users (email, encrypted_password, email_confirmed_at, raw_app_meta_data)
       values ($1, $2, now(), '{"provider":"email","providers":["email"]}'::jsonb)
       on conflict do nothing returning id`,
      [email, hash],
    );
    let id = rows[0]?.id;
    if (!id) {
      // An account with this e-mail exists already (a sign-up): it becomes the admin, with
      // the password chosen here.
      const found = await tx.unsafe<{ id: string }[]>(
        "select id from auth.users where lower(email) = $1 and deleted_at is null",
        [email],
      );
      id = found[0]?.id;
      if (!id) throw new Error("could not create the admin account");
      await tx.unsafe(
        "update auth.users set encrypted_password = $2, email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = $1",
        [id, hash],
      );
    }
    await tx.unsafe(
      "insert into public.user_roles (user_id, role) values ($1, 'admin') on conflict do nothing",
      [id],
    );
    // Contact-form messages reach the admin, unless the deployment chose an address
    // (CONTACT_EMAIL): an empty address, or the original project's default, is replaced.
    if (!process.env["CONTACT_EMAIL"]?.trim()) {
      const columns = await tx.unsafe<{ column_name: string }[]>(
        `select column_name from information_schema.columns
         where table_schema = 'public' and table_name = 'contact_settings'
           and column_name in ('recipient_email', 'public_email')`,
      );
      for (const { column_name: c } of columns)
        await tx.unsafe(
          `update public.contact_settings set ${c === "public_email" ? "public_email" : "recipient_email"} = $1
           where coalesce(${c === "public_email" ? "public_email" : "recipient_email"}, '') in ('', $2)`,
          [email, UPSTREAM_CONTACT],
        );
    }
    return true;
  });
  checked = null;
  if (!created)
    return form("An admin account exists already: sign in instead.");
  adminExists = true;
  console.log(
    `[selfhost] first admin account created in the browser: ${email}`,
  );
  return page(
    `<h1>The admin account is ready</h1>
<p>Sign in with ${esc(email)} and the password you chose.</p>
<a class="button" href="/admin">Sign in</a>`,
  );
}
