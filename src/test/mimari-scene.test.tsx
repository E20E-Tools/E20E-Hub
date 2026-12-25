// @vitest-environment jsdom
import { familyStories } from "@/themes/legacy-to-digital/family-stories";
import { ProductExperience } from "@/components/product-layouts/product-experience";
import { WatchFilm } from "@/components/FilmStage";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Stage from "@/themes/legacy-to-digital/stage";
import type { StageProps } from "@/themes/registry";
import { OPEN_ASSISTANT_EVENT } from "@/lib/assistant-events";

vi.mock("@tanstack/react-query", () => ({
  useSuspenseQuery: () => ({
    data: { settings: { displayTitle: "E20E.Tools" } },
  }),
}));
vi.mock("@/lib/catalog.functions", () => ({ catalogQueryOptions: {} }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  useHydrated: () => true,
}));

const opts = vi.hoisted(() => ({ rtl: true, mobile: false }));
vi.mock("@/lib/language", () => ({
  useLanguage: () => ({
    dir: opts.rtl ? "rtl" : "ltr",
    language: opts.rtl ? "ar" : "en",
    t: (k: string) => k,
  }),
}));
vi.mock("@/themes/use-stage-motion", () => ({
  useStageMotion: () => ({ animate: false, running: false }),
}));

beforeEach(() => {
  opts.rtl = true;
  opts.mobile = false;
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    value: () => {},
    writable: true,
    configurable: true,
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(window, "matchMedia").mockImplementation(
    () =>
      ({
        matches: opts.mobile,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const props = {
  products: [
    { id: "archone", name: "Mimari", label: "Diagrams", comingSoon: false },
  ],
  settings: { displayTitle: "E20E.Tools" },
} as unknown as StageProps;

it.each([
  [true, false],
  [false, false],
  [true, true],
  [false, true],
])("preserves the group slider (rtl=%s, phone=%s)", (rtl, mobile) => {
  opts.rtl = rtl;
  opts.mobile = mobile;
  const { container } = render(<Stage {...props} />);
  const slider = screen.getByRole("slider");
  expect(slider).toHaveAttribute(
    "aria-orientation",
    mobile ? "vertical" : "horizontal",
  );
  expect(slider).toHaveAttribute("aria-valuenow", "100");
  fireEvent.click(screen.getByRole("button", { name: rtl ? "قبل" : "Before" }));
  expect(slider).toHaveAttribute("aria-valuenow", "0");
  fireEvent.click(screen.getByRole("button", { name: rtl ? "بعد" : "After" }));
  expect(slider).toHaveAttribute("aria-valuenow", "100");
  const press = (key: string) => fireEvent.keyDown(slider, { key });
  press("Home");
  expect(slider).toHaveAttribute("aria-valuenow", "0");
  press(mobile ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft");
  press("PageUp");
  expect(slider).toHaveAttribute("aria-valuenow", "25");
  expect(container.querySelector(".ld-hub")).not.toBeNull();
  expect(container.querySelector(".ma-after")).toBeNull();
  press("End");
  expect(slider).toHaveAttribute("aria-valuenow", "100");
  expect(container.querySelector("video")).toBeNull();
});
it("prefills Archi without sending and respects disabled features", () => {
  const opened = vi.fn();
  window.addEventListener(OPEN_ASSISTANT_EVENT, opened, { once: true });
  const { container, rerender } = render(<Stage {...props} individual />);
  fireEvent.click(container.querySelector(".ma-archi")!);
  expect(opened.mock.calls[0]?.[0].detail.draft).toBeTruthy();
  const settings = {
    ...props.settings,
    featureFlags: {
      ...props.settings.featureFlags,
      assistant: false,
      trials: false,
    },
  } as StageProps["settings"];
  rerender(<Stage {...props} individual settings={settings} />);
  expect(container.querySelector(".ma-archi")).toBeNull();
  expect(container.querySelector(".ma-actions a")).toBeNull();
});

const products = Object.entries(familyStories).map(([id, story]) => ({
  ...props.products[0]!,
  id,
  name: story.name,
  comingSoon: ["itfm", "innovation", "platform"].includes(id),
}));
it("renders all eight connected products immediately without individual stories", () => {
  const { container } = render(<Stage {...props} products={products} />);
  expect(container.querySelectorAll(".ld-module[data-robot]")).toHaveLength(products.length);
  expect(container.querySelector(".infinity-art")).not.toBeNull();
  expect(container.querySelectorAll("[data-link]")).toHaveLength(products.length);
  expect(
    container.querySelectorAll("[data-soon] .ld-module-status svg"),
  ).toHaveLength(3);
  const first = container.querySelector(".ld-module")!;
  fireEvent.pointerEnter(first);
  expect(container.querySelectorAll("[data-highlight]")).toHaveLength(1);
  fireEvent.pointerLeave(first);
  expect(container.querySelector("[data-highlight]")).toBeNull();
  expect(container.querySelectorAll(".ld-file")).toHaveLength(products.length);
  expect(
    container.querySelectorAll(".ld-portrait img.ld-robot-art"),
  ).toHaveLength(products.length);
  expect(container.querySelector(".ma-after, .ea-watch, video")).toBeNull();
});
it.each(products)(
  "shows just the $name transformation and film without extra calls to action",
  (product) => {
    const { container } = render(
      <>
        <Stage {...props} individual products={[product]} />
        <WatchFilm name={product.name} ar />
      </>,
    );
    expect(container.querySelector(".ma-mimari")).toHaveAttribute(
      "character",
      product.name,
    );
    expect(
      container.querySelector(
        ".ma-actions, a[href^='/try/'], a[href='#launch-notice']",
      ),
    ).toBeNull();
    expect(
      container.querySelectorAll(".ma-after button:not(.ma-archi)"),
    ).toHaveLength(0);
    expect(container.querySelector(".ma-after .ma-context")).toHaveTextContent(
      familyStories[product.id]!.ar.text,
    );
    expect(container.querySelector("video")).toBeNull();
    const dialog = vi
      .spyOn(HTMLDialogElement.prototype, "showModal")
      .mockImplementation(() => {});
    fireEvent.click(container.querySelector(".ea-watch")!);
    expect(dialog).toHaveBeenCalled();
    expect(container.querySelector("video")).toHaveAttribute(
      "src",
      "/films/" + product.name + ".mp4",
    );
  },
);
it("opens the company film only on demand", () => {
  const { container } = render(<WatchFilm name="E20E.Tools" iconOnly ar />);
  expect(container.querySelector("video")).toBeNull();
  vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(
    () => {},
  );
  fireEvent.click(screen.getByRole("button", { name: "شاهد فيلم العائلة" }));
  expect(container.querySelector("video")).toHaveAttribute(
    "src",
    "/films/E20E.Tools.mp4?v=eight",
  );
});

it.each(products)(
  "keeps the $name summary readable on either side of the slider",
  (product) => {
    for (const lang of ["ar", "en"] as const) {
      opts.rtl = lang === "ar";
      const { container, unmount } = render(
        <ProductExperience product={product} />,
      );
      const slider = screen.getByRole("slider");
      const summary = container.querySelector(".family-compare + dl");
      for (const key of ["Home", "End"]) {
        fireEvent.keyDown(slider, { key });
        expect(summary).toHaveTextContent(
          familyStories[product.id]![lang].role,
        );
        expect(summary).toHaveTextContent(
          familyStories[product.id]![lang].benefit,
        );
      }
      unmount();
    }
  },
);
it("shows the eight family portraits and brands in both languages", () => {
  const ids = ["platform","archone","radar","landscape","innovation","itfm","itari","muhaki"];
  const names = ["Nouri","Mimari","Marsadi","Marji","Mulhimi","Mizani","Manhaji","Muhaki"];
  const products = ids.map((id,i) => ({...props.products[0]!,id,name:names[i]!}));
  for (const rtl of [false,true]) {
    opts.rtl = rtl;
    const view = render(<Stage {...props} products={products} />);
    const cards = [...view.container.querySelectorAll(".ld-module")];
    expect(cards.map(el=>el.getAttribute("data-robot"))).toEqual(names);
    for(const [i,el] of cards.entries()){
      expect(el.querySelector(".ld-portrait img")).toHaveAttribute("src","/family/"+names[i]+".webp");
      expect(el.querySelector('img[src="/family/'+names[i]+'.svg"]')).toBeTruthy();
    }
    view.unmount();
  }
});
