import { expect, it, vi } from "vitest";
const result = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalog.functions", () => ({
  publishableClient: () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: result }) }) }),
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: unknown) => config,
}));
import { Route } from "@/routes/api/public/footer";
const get = (
  Route as unknown as { server: { handlers: { GET: () => Promise<Response> } } }
).server.handlers.GET;
it("shares only English display text and attached links, including symbols", async () => {
  result.mockResolvedValueOnce({
    data: {
      footer_text_en: "A ♥\nMIT License",
      footer_links: [
        { name: "♥", url: "https://example.org/" },
        { name: "MIT", url: "https://example.org/mit" },
        { name: "MIT License", url: "https://example.org/license" },
        { name: "unpublished", url: "https://example.org/draft" },
      ],
    },
  });
  expect(await (await get()).json()).toEqual({
    lines: [
      [{ text: "A " }, { text: "♥", url: "https://example.org/" }],
      [{ text: "MIT License", url: "https://example.org/license" }],
    ],
  });
});
it("distinguishes a hidden footer from an unavailable configuration", async () => {
  result.mockResolvedValueOnce({ data: { footer_text_en: "" } });
  expect(await (await get()).json()).toEqual({ lines: [] });
  result.mockResolvedValueOnce({ error: new Error("offline") });
  expect((await get()).status).toBe(503);
});
it("upgrades only the old seed without replacing custom copy", async () => {
  const { englishFooter } = await import("@/lib/catalog");
  expect(englishFooter("Built with ♥ by TAQNIA.ME & DT.Guide\nFree for everyone under the MIT License.")).toMatch(/^Build with ♥ By /);
  expect(englishFooter("Built with ♥ by our team")).toBe("Built with ♥ by our team");
});
