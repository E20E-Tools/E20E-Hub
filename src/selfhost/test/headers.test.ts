// @vitest-environment node
import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "@/lib/security-headers";
import { selfhostResponse } from "../server/headers";

const csp = (r: Response) => r.headers.get("content-security-policy") ?? "";

describe("selfhostResponse (Neon / self-host builds)", () => {
  it("removes every *.supabase.co source, including a configured project origin", () => {
    // What production sent while SUPABASE_URL was still set for a rollback.
    const policy = contentSecurityPolicy(
      ["https://cyabcsisgnlsgxhqbymc.supabase.co"],
      "L7Z8AljcmLz6i1zuXkCYVA==",
    );
    expect(policy).toContain("cyabcsisgnlsgxhqbymc.supabase.co");
    const out = csp(
      selfhostResponse(
        new Response("ok", { headers: { "content-security-policy": policy } }),
      ),
    );
    expect(out).not.toMatch(/supabase\.(co|in)/);
    // Everything else is untouched.
    expect(out).toContain(
      "connect-src 'self' https://challenges.cloudflare.com data: blob:;",
    );
    // Only the server calls the AI provider; the browser needs no allowance for it.
    expect(out).not.toContain("groq");
    expect(out).toContain("img-src 'self' https: data: blob:;");
    expect(out).toContain("'nonce-L7Z8AljcmLz6i1zuXkCYVA=='");
    expect(out).toContain("frame-ancestors 'none'");
  });

  it("keeps other origins and leaves responses without Supabase sources as they are", () => {
    const policy = contentSecurityPolicy(["http://127.0.0.1:54365"]);
    const res = new Response("ok", {
      headers: {
        "content-security-policy": policy.replace(
          / (https|wss):\/\/\*\.supabase\.co/g,
          "",
        ),
      },
    });
    expect(selfhostResponse(res)).toBe(res);
    const kept = csp(
      selfhostResponse(
        new Response("ok", { headers: { "content-security-policy": policy } }),
      ),
    );
    expect(kept).toContain("http://127.0.0.1:54365 ws://127.0.0.1:54365");
    expect(kept).not.toContain("supabase.co");
    // A look-alike host is not a Supabase source.
    const lookAlike = "connect-src 'self' https://supabase.com.example.org";
    expect(
      csp(
        selfhostResponse(
          new Response("ok", {
            headers: { "content-security-policy": lookAlike },
          }),
        ),
      ),
    ).toBe(lookAlike);
  });
});
