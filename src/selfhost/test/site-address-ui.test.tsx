import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteAddress } from "../ui/site-address";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { access_token: "t" } } }),
    },
  },
}));

function answer(site: Record<string, unknown>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(site), { status: 200 })),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const base = {
  https: true,
  temporary: false,
  serverIp: null,
  certificate: null,
};

describe("site address in the admin panel", () => {
  it("says a Cloudflare quick tunnel link is temporary (Kubernetes, no Caddy)", async () => {
    answer({
      ...base,
      url: "https://velvet-paid-words.trycloudflare.com",
      host: "velvet-paid-words.trycloudflare.com",
      tunnel: true,
      managed: false,
    });
    render(<SiteAddress ar={false} />);
    expect(await screen.findByText("temporary link")).toBeTruthy();
    expect(screen.getByRole("note").textContent).toMatch(
      /changes whenever its pod restarts.*appUrl/,
    );
  });

  it("in Arabic too", async () => {
    answer({
      ...base,
      url: "https://velvet-paid-words.trycloudflare.com",
      host: "velvet-paid-words.trycloudflare.com",
      tunnel: true,
      managed: false,
    });
    render(<SiteAddress ar />);
    expect(await screen.findByText("رابط مؤقت")).toBeTruthy();
  });

  it("shows nothing on Kubernetes with an address of its own", async () => {
    answer({
      ...base,
      url: "https://hub.example.com",
      host: "hub.example.com",
      tunnel: false,
      managed: false,
    });
    const { container } = render(<SiteAddress ar={false} />);
    await new Promise((r) => setTimeout(r, 50));
    expect(container.textContent).toBe("");
  });
});
