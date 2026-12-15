// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GeneralSettings } from "@/components/admin/settings-general";
import { FooterContent } from "@/components/site-footer";
import { defaultSettings, fallbackCatalog } from "@/lib/catalog";
import { saveGeneralSettings } from "@/lib/admin.functions";

vi.mock("@/lib/catalog.functions", () => ({ catalogQueryOptions: {} }));
vi.mock("@/lib/language", () => ({
  useLanguage: () => ({ language: "ar", dir: "rtl" }),
}));
vi.mock("@/lib/admin.functions", () => ({
  saveGeneralSettings: vi.fn(async () => ({ ok: true })),
}));
vi.mock("@/components/admin/media", () => ({ useImageUpload: () => vi.fn() }));
vi.mock("@/components/admin/ui-media", () => ({ useAssetUrl: () => "" }));

afterEach(cleanup);

it.each([defaultSettings.footerText, defaultSettings.footerTextEn])(
  "renders the credit and free license on separate lines with external links",
  (text) => {
    const { container } = render(
      <FooterContent text={text} links={defaultSettings.footerLinks ?? []} />,
    );
    expect(container.querySelectorAll("p")).toHaveLength(2);
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual([
      "TAQNIA.ME",
      "DT.Guide",
      "MIT",
    ]);
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  },
);

it("previews changes, rejects unsafe links, and sends updated credit and heart links to save", async () => {
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <GeneralSettings catalog={fallbackCatalog} />
    </QueryClientProvider>,
  );
  const change = (id: string, value: string) =>
    fireEvent.change(container.querySelector("#" + id)!, { target: { value } });
  change("identity-footer-ar", "صُنع بحب ♥\nرخصة MIT");
  change("footer-name-0", "♥");
  change("footer-url-0", "javascript:alert(1)");
  expect(screen.getAllByRole("link")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "حفظ" }));
  expect(saveGeneralSettings).not.toHaveBeenCalled();
  change("footer-url-0", "https://example.org/");
  const heart = screen.getByRole("link", { name: "♥" });
  expect(heart.getAttribute("href")).toBe("https://example.org/");
  fireEvent.click(screen.getByRole("button", { name: "حفظ" }));
  await waitFor(() =>
    expect(saveGeneralSettings).toHaveBeenCalledWith({
      data: expect.objectContaining({
        footerText: "صُنع بحب ♥\nرخصة MIT",
        footerLinks: expect.arrayContaining([
          { name: "♥", url: "https://example.org/" },
        ]),
      }),
    }),
  );
});
