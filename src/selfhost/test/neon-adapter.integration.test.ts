// @vitest-environment node
/**
 * The Neon backend (EAHUB_BACKEND=neon) against a real database prepared by
 * scripts/neon/setup.mjs, through Neon's pooled endpoint (PgBouncer, transaction mode).
 * Adapted from the fork's adapter.integration.test.ts (the routes the Vercel build serves),
 * plus what is Neon-specific: bcrypt accounts copied from Supabase, file bytes in Postgres,
 * the polled realtime log. Runs only when NEON_TEST_DATABASE_URL is set; skipped otherwise.
 * It has its own variable: SELFHOST_TEST_DATABASE_URL is the self-host suite's database,
 * which has no Neon tables (selfhost.realtime_changes), and NEON_DATABASE_URL is the app's
 * own (production) database. Never point it at production: it creates and deletes rows,
 * so it is skipped when it names the same database as NEON_DATABASE_URL.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env["NEON_TEST_DATABASE_URL"]?.trim() || undefined;
const appUrl = process.env["NEON_DATABASE_URL"]?.trim();
/** Host and database name only, so a pooled and a direct URL of one database match. */
const target = (raw: string) => {
  try {
    const u = new URL(raw);
    return `${u.hostname.replace("-pooler.", ".")}/${u.pathname}`;
  } catch {
    return raw;
  }
};
const sameAsApp = !!url && !!appUrl && target(url) === target(appUrl);
const suite = url && !sameAsApp ? describe : describe.skip;
// Each request is a few round trips to the database; allow for a remote one.
const SLOW = { timeout: 60_000 };
const LEGACY_SERVICE_KEY = "legacy-supabase-service-role-key-for-tests";

suite("Neon backend (live database)", SLOW, () => {
  let createServerClient: typeof import("../server/client").createServerClient;
  let handleNeon: typeof import("../neon/http").handleNeon;
  let admin: ReturnType<typeof createServerClient>;
  let anon: ReturnType<typeof createServerClient>;
  const email = `neon-admin-${Date.now()}@example.com`;
  const password = "correct horse battery";
  let adminId = "";

  const call = (path: string, init: RequestInit = {}) =>
    handleNeon(new Request(`http://app.test/api/selfhost/${path}`, init));
  const signIn = async (who: string, pw: string) => {
    const res = await call("auth/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email: who, password: pw }),
    });
    return {
      status: res!.status,
      body: (await res!.json()) as Record<string, unknown>,
    };
  };

  beforeAll(async () => {
    for (const k of [
      "DATABASE_URL",
      "POSTGRES_URL",
      "APP_ENCRYPTION_KEY",
      "SELFHOST_SERVICE_KEY",
    ])
      delete process.env[k];
    Object.assign(process.env, {
      NEON_DATABASE_URL: url,
      SELFHOST_ROOT_SECRET: "test-root-secret-that-is-long-enough-1234567890",
      SUPABASE_SERVICE_ROLE_KEY: LEGACY_SERVICE_KEY,
      APP_URL: "http://app.test",
      REALTIME_POLL_MS: "300",
      REALTIME_STREAM_SECONDS: "6",
    });
    const { applyNeonEnv } = await import("../neon/env");
    applyNeonEnv();
    const cfg = await import("../server/config");
    cfg.resetSelfhostConfig();
    const { resetBlobStore } = await import("../server/blobs");
    resetBlobStore();
    ({ createServerClient } = await import("../server/client"));
    ({ handleNeon } = await import("../neon/http"));
    admin = createServerClient("x", LEGACY_SERVICE_KEY);
    anon = createServerClient("x", "selfhost-anon");
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    expect(created.error).toBeNull();
    adminId = created.data.user!.id;
    const role = await admin
      .from("user_roles")
      .insert({ user_id: adminId, role: "admin" });
    expect(role.error).toBeNull();
  }, 60_000);

  afterAll(async () => {
    if (adminId) await admin.auth.admin.deleteUser(adminId);
    const { db } = await import("../server/db");
    await db().end({ timeout: 2 });
  }, 60_000);

  it("maps the Vercel environment: pooled URL without prepared statements, POSTGRES_URL forced", () => {
    const db = new URL(process.env["DATABASE_URL"]!);
    expect(db.searchParams.get("prepare")).toBe("false");
    expect(db.searchParams.has("channel_binding")).toBe(false);
    expect(process.env["POSTGRES_URL"]).toBe(process.env["DATABASE_URL"]);
    expect(process.env["STORAGE_BACKEND"]).toBe("postgres");
    // The Supabase service key stays (the app's encryption root) and is the service key.
    expect(process.env["SUPABASE_SERVICE_ROLE_KEY"]).toBe(LEGACY_SERVICE_KEY);
  });

  it("reads, filters, counts and orders like PostgREST", async () => {
    const id = `neon-test-${Date.now()}`;
    const ins = await admin
      .from("products")
      .insert({ id, name: "Adapter test", category: "architecture" })
      .select("id, name")
      .single();
    expect(ins.error).toBeNull();
    expect(ins.data).toEqual({ id, name: "Adapter test" });
    const head = await admin
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("id", id);
    expect(head.count).toBe(1);
    const or = await admin
      .from("products")
      .select("id")
      .or(`id.eq.${id},name.ilike.*nothing-matches*`);
    expect(or.data).toEqual([{ id }]);
    const single = await admin
      .from("products")
      .select("id")
      .eq("id", "missing")
      .single();
    expect(single.error?.code).toBe("PGRST116");
    const upd = await admin
      .from("products")
      .update({ name: "Renamed" })
      .eq("id", id)
      .select("name");
    expect(upd.data).toEqual([{ name: "Renamed" }]);
    expect(
      (await admin.from("products").delete().in("id", [id])).error,
    ).toBeNull();
  });

  it("enforces RLS for anon, also through the HTTP route", async () => {
    const write = await anon
      .from("products")
      .insert({ id: "anon-write", name: "x", category: "architecture" });
    expect(write.error?.code).toBe("42501");
    const res = await call("rest", {
      method: "POST",
      body: JSON.stringify({
        spec: {
          schema: "public",
          table: "live_chats",
          action: "select",
          columns: "id",
          returning: false,
          filters: [],
          order: [],
        },
      }),
    });
    const body = (await res!.json()) as {
      data: unknown;
      error: { code: string } | null;
    };
    expect(
      body.error?.code === "42501" ||
        (Array.isArray(body.data) && body.data.length === 0),
    ).toBe(true);
  });

  it("leaves no public view readable past RLS (every view has security_invoker)", async () => {
    const { db } = await import("../server/db");
    const rows = await db()`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'v'
        and not coalesce('security_invoker=true' = any(c.reloptions), false)
        and (has_table_privilege('anon', c.oid, 'SELECT')
          or has_table_privilege('authenticated', c.oid, 'SELECT'))`;
    expect(rows.map((r) => r["relname"])).toEqual([]);
  });

  it("finds no pending migration once setup has run", async () => {
    const { readMigrationStatus } =
      await import("@/lib/migration-status.server");
    expect((await readMigrationStatus())?.pending).toEqual([]);
  });

  it("limits how long a visitor's or member's statement may run", async () => {
    const { asRole, ANON } = await import("../server/db");
    const limit = (auth: typeof ANON) =>
      asRole(auth, async (tx) => {
        const rows = await tx.unsafe(
          "select current_setting('statement_timeout') as t",
        );
        return (rows[0] as unknown as { t: string }).t;
      });
    expect(await limit(ANON)).toBe("8s");
    expect(
      await limit({ role: "authenticated", claims: { role: "authenticated" } }),
    ).toBe("8s");
  });

  it("keeps the Archy feedback totals view behind RLS for visitors", async () => {
    const chat = await admin
      .from("live_chats")
      .insert({
        visitor_id: crypto.randomUUID(),
        visitor_email: `neon-feedback-${Date.now()}@example.com`,
      })
      .select("id")
      .single();
    expect(chat.error).toBeNull();
    const chatId = (chat.data as { id: string }).id;
    try {
      const rated = await admin.from("live_chat_messages").insert({
        chat_id: chatId,
        sender: "ai",
        body: "neon feedback test",
        reply_source: "neon-test",
        reply_language: "en",
        helpful: true,
      });
      expect(rated.error).toBeNull();
      const all = await admin
        .from("archy_feedback_totals")
        .select("*")
        .eq("reply_source", "neon-test");
      expect(all.data).toHaveLength(1);
      const visitor = await anon
        .from("archy_feedback_totals")
        .select("*")
        .eq("reply_source", "neon-test");
      expect(
        visitor.error?.code === "42501" ||
          (Array.isArray(visitor.data) && visitor.data.length === 0),
      ).toBe(true);
    } finally {
      await admin.from("live_chats").delete().eq("id", chatId);
    }
  });

  it("runs rpc with the caller's role (the DB-backed rate limiter)", async () => {
    const limited = await admin.rpc("consume_rate_limit", {
      _bucket: "neon-test",
      _subject: `s-${Date.now()}`,
      _limit: 1,
      _window_seconds: 60,
    });
    expect(limited).toMatchObject({ data: true, error: null });
    const denied = await anon.rpc("consume_rate_limit", {
      _bucket: "neon-test",
      _subject: "x",
      _limit: 1,
      _window_seconds: 60,
    });
    expect(denied.error?.code).toBe("42501");
  });

  it("signs in, verifies, refreshes and signs out", async () => {
    const login = await signIn(email.toUpperCase(), password);
    expect(login.status).toBe(200);
    const session = login.body as {
      access_token: string;
      refresh_token: string;
      user: { id: string };
    };
    expect(session.user.id).toBe(adminId);
    const user = createServerClient("x", "selfhost-anon", {
      global: { headers: { Authorization: `Bearer ${session.access_token}` } },
    });
    expect(
      (await user.rpc("has_role", { _user_id: adminId, _role: "admin" })).data,
    ).toBe(true);
    expect((await signIn(email, "wrong password!")).status).toBe(400);
    const refreshed = await call("auth/token?grant_type=refresh_token", {
      method: "POST",
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    expect(refreshed!.status).toBe(200);
    const next = (await refreshed!.json()) as { access_token: string };
    await call("auth/logout", {
      method: "POST",
      headers: { authorization: `Bearer ${next.access_token}` },
    });
    expect((await admin.auth.getUser(next.access_token)).data.user).toBeNull();
  });

  it("signs in a bcrypt account copied from Supabase and stores scrypt instead", async () => {
    const bcrypt = await import("bcryptjs");
    const { db } = await import("../server/db");
    const copied = `neon-bcrypt-${Date.now()}@example.com`;
    const secret = "supabase era password";
    // GoTrue writes $2a$; bcryptjs writes $2b$ (same algorithm for these passwords).
    const hash = (await bcrypt.hash(secret, 10)).replace(/^\$2b\$/, "$2a$");
    expect(hash.startsWith("$2a$10$")).toBe(true);
    const [row] = await db().unsafe<{ id: string }[]>(
      "insert into auth.users (email, encrypted_password, email_confirmed_at) values ($1, $2, now()) returning id",
      [copied, hash],
    );
    try {
      expect((await signIn(copied, "not the password")).status).toBe(400);
      const ok = await signIn(copied, secret);
      expect(ok.status).toBe(200);
      const [after] = await db().unsafe<{ encrypted_password: string }[]>(
        "select encrypted_password from auth.users where id = $1",
        [row!.id],
      );
      expect(after!.encrypted_password).toMatch(/^scrypt\$/);
      expect((await signIn(copied, secret)).status).toBe(200);
    } finally {
      await admin.auth.admin.deleteUser(row!.id);
    }
  });

  it("stores file bytes in Postgres, with storage RLS and signed links", async () => {
    const bucket = admin.storage.from("library-assets");
    const key = `tests/neon-${Date.now()}.txt`;
    const up = await bucket.upload(
      key,
      new Blob(["hi from neon"], { type: "text/plain" }),
      {
        upsert: true,
      },
    );
    expect(up.error).toBeNull();
    const { db } = await import("../server/db");
    const stored = await db().unsafe<{ n: number }[]>(
      "select length(data)::int as n from selfhost.object_bytes where bucket_id = 'library-assets' and name = $1",
      [key],
    );
    expect(stored[0]?.n).toBe(12);
    // Metadata is a JSON object (as Supabase stores it), not a JSON string.
    const meta = await db().unsafe<{ t: string; mime: string | null }[]>(
      "select jsonb_typeof(metadata) as t, metadata ->> 'mimetype' as mime from storage.objects where bucket_id = 'library-assets' and name = $1",
      [key],
    );
    expect(meta[0]).toEqual({ t: "object", mime: "text/plain" });
    const users = await db().unsafe<{ a: string; u: string }[]>(
      "select jsonb_typeof(raw_app_meta_data) as a, jsonb_typeof(raw_user_meta_data) as u from auth.users where id = $1",
      [adminId],
    );
    expect(users[0]).toEqual({ a: "object", u: "object" });
    const signed = await bucket.createSignedUrl(key, 60);
    const href = new URL(signed.data!.signedUrl, "http://app.test");
    const res = await handleNeon(new Request(href));
    expect(res!.status).toBe(200);
    expect(await res!.text()).toBe("hi from neon");
    const tampered = await handleNeon(
      new Request(href.href.replace("neon-", "other-")),
    );
    expect(tampered!.status).toBe(400);
    const anonSign = await anon.storage
      .from("library-assets")
      .createSignedUrl(key, 60);
    expect(anonSign.data).toBeNull();
    const down = await bucket.download(key);
    expect(await down.data!.text()).toBe("hi from neon");
    expect((await bucket.remove([key])).data).toHaveLength(1);
    const gone = await db().unsafe(
      "select 1 from selfhost.object_bytes where name = $1",
      [key],
    );
    expect(gone).toHaveLength(0);
  });

  it("delivers realtime inserts over the HTTP route, read again as the subscriber", async () => {
    const login = await signIn(email, password);
    const token = (login.body as { access_token: string }).access_token;
    const abort = new AbortController();
    const res = await call("realtime", {
      method: "POST",
      signal: abort.signal,
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({
        subscriptions: [
          { id: 3, event: "*", schema: "public", table: "live_chats" },
        ],
      }),
    });
    expect(res!.headers.get("content-type")).toMatch(/text\/event-stream/);
    const reader = res!.body!.pipeThrough(new TextDecoderStream()).getReader();
    let text = "";
    while (!text.includes("event: ready"))
      text += (await reader.read()).value ?? "";
    const visitor = crypto.randomUUID();
    const ins = await admin
      .from("live_chats")
      .insert({ visitor_id: visitor, visitor_email: "rt@example.com" });
    expect(ins.error).toBeNull();
    const deadline = Date.now() + 5000;
    while (!text.includes(visitor) && Date.now() < deadline) {
      const { value, done } = await reader.read();
      if (done) break;
      text += value ?? "";
    }
    expect(text).toContain(visitor);
    // The stream ends by itself (the browser reconnects); a new one replays the recent change.
    for (;;) {
      const { done } = await reader.read();
      if (done) break;
    }
    abort.abort();
    const { realtimeStream } = await import("../neon/realtime");
    const { SERVICE } = await import("../server/db");
    const again = realtimeStream(
      [{ id: 9, event: "INSERT", schema: "public", table: "live_chats" }],
      SERVICE,
      new AbortController().signal,
      async () => true,
    );
    const replay = await new Response(again.body).text();
    expect(replay).toContain(visitor);
    await admin.from("live_chats").delete().eq("visitor_id", visitor);
  });

  it("anon receives no realtime rows it may not read", async () => {
    const { realtimeStream } = await import("../neon/realtime");
    const { ANON } = await import("../server/db");
    const visitor = crypto.randomUUID();
    await admin
      .from("live_chats")
      .insert({ visitor_id: visitor, visitor_email: "x@example.com" });
    const text = await new Response(
      realtimeStream(
        [{ id: 1, event: "*", schema: "public", table: "live_chats" }],
        ANON,
        new AbortController().signal,
        async () => true,
      ).body,
    ).text();
    expect(text).toContain("event: ready");
    expect(text).not.toContain(visitor);
    await admin.from("live_chats").delete().eq("visitor_id", visitor);
  });

  it("embeds a many-to-one relation with !inner and an embedded filter", async () => {
    const chat = await admin
      .from("live_chats")
      .insert({
        visitor_id: crypto.randomUUID(),
        visitor_email: "v@example.com",
      })
      .select("id, visitor_id")
      .single();
    expect(chat.error).toBeNull();
    const c = chat.data as { id: string; visitor_id: string };
    const msg = await admin
      .from("live_chat_messages")
      .insert({ chat_id: c.id, sender: "ai", body: "hello" })
      .select("id")
      .single();
    const m = msg.data as { id: string };
    const hit = await admin
      .from("live_chat_messages")
      .select("chat_id,live_chats!inner(visitor_id)")
      .eq("id", m.id)
      .eq("live_chats.visitor_id", c.visitor_id)
      .maybeSingle();
    expect(hit.data).toEqual({
      chat_id: c.id,
      live_chats: { visitor_id: c.visitor_id },
    });
    await admin.from("live_chats").delete().eq("id", c.id);
  });

  it("the app's direct postgres code (newsletter, team trials) reaches the same database", async () => {
    const postgres = (await import("postgres")).default;
    const sql = postgres(process.env["POSTGRES_URL"]!, {
      prepare: false,
      max: 1,
    });
    try {
      const [row] =
        await sql`select to_regclass('ea_trials.invitations') is not null as ok`;
      expect(row!["ok"]).toBe(true);
    } finally {
      await sql.end();
    }
  });
});
