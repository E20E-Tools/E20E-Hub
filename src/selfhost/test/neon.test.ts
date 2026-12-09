// @vitest-environment node
import { describe, expect, it } from "vitest";
import { applyNeonEnv, runtimeDatabaseUrl } from "../neon/env";
import { needsRehash, verifyPassword } from "../server/crypto";
import {
  columnPlan,
  storageRequest,
  topoOrder,
} from "../../../scripts/neon/copy-from-supabase.mjs";
import { adminUrl } from "../../../scripts/neon/setup.mjs";

const POOLED =
  "postgresql://u:" +
  "p@ep-x-pooler.c-1.us-east-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require";

describe("Neon environment mapping", () => {
  it("turns off prepared statements and drops channel_binding for the pooler", () => {
    const url = new URL(runtimeDatabaseUrl(POOLED));
    expect(url.searchParams.get("prepare")).toBe("false");
    expect(url.searchParams.has("channel_binding")).toBe(false);
    expect(url.searchParams.get("sslmode")).toBe("require");
    expect(
      new URL(
        runtimeDatabaseUrl("postgres://u:" + "p@db.example/x"),
      ).searchParams.get("sslmode"),
    ).toBe("require");
    expect(
      new URL(
        runtimeDatabaseUrl("postgres://u:p@localhost/x"),
      ).searchParams.has("sslmode"),
    ).toBe(false);
  });

  it("forces POSTGRES_URL to Neon and keeps the Supabase service key as the app's root", () => {
    const env: Record<string, string | undefined> = {
      NEON_DATABASE_URL: POOLED,
      POSTGRES_URL: "postgres://supabase-pooler/postgres",
      SUPABASE_URL: "https://abc.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "legacy-key",
      VERCEL_ENV: "production",
      VERCEL_PROJECT_PRODUCTION_URL: "www.example.org",
    };
    applyNeonEnv(env);
    expect(env["POSTGRES_URL"]).toBe(env["DATABASE_URL"]);
    expect(env["DATABASE_URL"]).toContain("prepare=false");
    expect(env["STORAGE_BACKEND"]).toBe("postgres");
    expect(env["DATABASE_POOL_SIZE"]).toBe("3");
    expect(env["APP_URL"]).toBe("https://www.example.org");
    expect(env["SUPABASE_URL"]).toBe("https://abc.supabase.co");
    expect(env["SUPABASE_SERVICE_ROLE_KEY"]).toBe("legacy-key");
    expect(env["SELFHOST_SERVICE_KEY"]).toBe("legacy-key");
  });

  it("uses the deployment address on previews and an explicit APP_URL first", () => {
    const preview: Record<string, string | undefined> = {
      NEON_DATABASE_URL: POOLED,
      VERCEL_ENV: "preview",
      VERCEL_BRANCH_URL: "app-git-x.vercel.app",
    };
    applyNeonEnv(preview);
    expect(preview["APP_URL"]).toBe("https://app-git-x.vercel.app");
    const fixed: Record<string, string | undefined> = {
      NEON_DATABASE_URL: POOLED,
      APP_URL: "https://site.example/",
      VERCEL_URL: "other.vercel.app",
    };
    applyNeonEnv(fixed);
    expect(fixed["APP_URL"]).toBe("https://site.example");
  });

  it("refuses to start without a database", () => {
    expect(() => applyNeonEnv({})).toThrow(/NEON_DATABASE_URL/);
  });
});

describe("passwords copied from Supabase", () => {
  // bcrypt (cost 4 to keep the test fast) of "supabase era password", GoTrue's $2a$ form.
  it("verifies bcrypt hashes and asks for a rehash", async () => {
    const bcrypt = await import("bcryptjs");
    const hash = (await bcrypt.hash("supabase era password", 4)).replace(
      /^\$2b\$/,
      "$2a$",
    );
    expect(needsRehash(hash)).toBe(true);
    expect(await verifyPassword("supabase era password", hash)).toBe(true);
    expect(await verifyPassword("something else", hash)).toBe(false);
    expect(needsRehash("scrypt$16384$8$1$c2FsdA==$aGFzaA==")).toBe(false);
    expect(needsRehash(null)).toBe(false);
    expect(await verifyPassword("x", "$2a$10$tooShort")).toBe(false);
  });
});

describe("copy-from-supabase helpers", () => {
  it("orders tables so referenced ones come first, allowing self references", () => {
    const order = topoOrder(
      [
        "public.user_roles",
        "auth.users",
        "public.chats",
        "public.messages",
        "storage.objects",
        "storage.buckets",
      ],
      [
        { from: "public.user_roles", to: "auth.users" },
        { from: "public.messages", to: "public.chats" },
        { from: "public.messages", to: "public.messages" },
        { from: "storage.objects", to: "storage.buckets" },
        { from: "public.chats", to: "not.copied" },
      ],
    );
    const at = (t: string) => order.indexOf(t);
    expect(at("auth.users")).toBeLessThan(at("public.user_roles"));
    expect(at("public.chats")).toBeLessThan(at("public.messages"));
    expect(at("storage.buckets")).toBeLessThan(at("storage.objects"));
    expect(() =>
      topoOrder(
        ["a.x", "a.y"],
        [
          { from: "a.x", to: "a.y" },
          { from: "a.y", to: "a.x" },
        ],
      ),
    ).toThrow(/cycle/);
  });

  it("copies the shared writable columns only", () => {
    const plan = columnPlan(
      ["id", "email", "encrypted_password", "confirmed_at", "is_sso_user"],
      [
        { name: "id", generated: false },
        { name: "email", generated: false },
        { name: "encrypted_password", generated: false },
        { name: "is_anonymous", generated: false },
        { name: "path_tokens", generated: true },
      ],
    );
    expect(plan.copy).toEqual(["id", "email", "encrypted_password"]);
    expect(plan.onlySource).toEqual(["confirmed_at", "is_sso_user"]);
    expect(plan.onlyTarget).toEqual(["is_anonymous"]);
  });

  it("asks Supabase Storage with the service key, apikey only for opaque keys", () => {
    const legacy = storageRequest(
      "https://abc.supabase.co/",
      "eyJ.legacy",
      "library-assets",
      "branding/logo b.png",
    );
    expect(legacy.url).toBe(
      "https://abc.supabase.co/storage/v1/object/library-assets/branding/logo%20b.png",
    );
    expect(legacy.headers).toEqual({
      apikey: "eyJ.legacy",
      Authorization: "Bearer eyJ.legacy",
    });
    expect(
      storageRequest("https://abc.supabase.co", "sb_secret_x", "b", "n")
        .headers,
    ).toEqual({
      apikey: "sb_secret_x",
    });
  });

  it("setup refuses the pooled endpoint", () => {
    expect(() => adminUrl({ NEON_DATABASE_URL_UNPOOLED: POOLED })).toThrow(
      /unpooled/,
    );
    expect(
      adminUrl({ NEON_DATABASE_URL_UNPOOLED: POOLED.replace("-pooler", "") }),
    ).not.toContain("channel_binding");
  });
});
