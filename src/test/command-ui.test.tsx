import { it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Workspace } from "@/components/admin/command-center";
import type { Center } from "@/components/admin/command-model";
import { fallbackCatalog } from "@/lib/catalog";
import { metricsAllowed } from "@/lib/metrics-consent";
import { previewOnly } from "@/lib/command-test";
const mocks = vi.hoisted(() => ({ save: vi.fn(), reply: vi.fn() }));
vi.mock("@/components/admin/ui", () => ({
  useAdminCopy: () => ({ language: "en" }),
}));
vi.mock("@/lib/admin.functions", () => ({ addRequestReply: mocks.reply }));
vi.mock("@/lib/command.functions", () => ({
  commandSave: mocks.save,
  commandTimeline: async () => [],
  commandProbe: vi.fn(),
  commandData: vi.fn(),
}));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
});
function mount(ar = false) {
  const r = {
    id: "10000000-0000-4000-8000-000000000001",
    name: "QA user",
    email: "qa@example.test",
    phone: "",
    company: "",
    created: new Date().toISOString(),
    product: null,
    body: "integration with other services",
    kind: "general",
    status: "new",
    first: null,
    closed: null,
    stage: "new" as const,
    priority: 1,
    revision: 0,
    archived: false,
    due: null,
    owner: null,
    linked: null,
  };
  const d: Center = {
    tickets: [r],
    channels: [],
    metrics: [],
    reports: [],
    owners: [],
    migrations: null,
    mail: null,
    ai: null,
    scheduled: false,
    backup: null,
  };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <Workspace
        d={d}
        catalog={fallbackCatalog}
        t={(a, b) => (ar ? a : b)}
        go={() => {}}
      />
    </QueryClientProvider>,
  );
}
it("renders both locales, all robots and the analytics tabs", async () => {
  mount(true);
  expect(screen.getAllByRole("row")).toHaveLength(9);
  fireEvent.click(screen.getByText("التقارير"));
  expect(screen.getByText("Excel")).toBeTruthy();
  expect(
    await screen.findByText("اختر دولة", {}, { timeout: 12000 }),
  ).toBeTruthy();
  fireEvent.click(screen.getByText("المتابعة"));
  expect(screen.getByText("QA user")).toBeTruthy();
  cleanup();
  mount();
  fireEvent.click(screen.getByText("Customers"));
  expect(screen.getByText(/qa@example.test/)).toBeTruthy();
});
it("keeps private notes separate from replies and saves only the selected request", async () => {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
    },
  });
  mount();
  fireEvent.click(screen.getByText("QA user"));
  fireEvent.change(screen.getByLabelText("Internal note"), {
    target: { value: "team only" },
  });
  fireEvent.click(screen.getByText("Save workflow"));
  await waitFor(() =>
    expect(mocks.save).toHaveBeenCalledWith({
      data: expect.objectContaining({
        id: "10000000-0000-4000-8000-000000000001",
        note: "team only",
      }),
    }),
  );
  expect(mocks.reply).not.toHaveBeenCalled();
});
it("test session suppresses analytics and blocks real request submission", () => {
  vi.spyOn(window, "alert").mockImplementation(() => {});
  sessionStorage.setItem("e20e-test", "1");
  expect(metricsAllowed()).toBe(false);
  expect(previewOnly()).toBe(true);
  sessionStorage.clear();
  expect(previewOnly()).toBe(false);
});
