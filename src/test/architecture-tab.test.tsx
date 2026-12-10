import { readFileSync } from "node:fs";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adminDictionaries } from "@/lib/admin-copy";
import {
  ADMIN_SECTION_TABS,
  SETTINGS_GROUPS,
  TAB_LABELS,
  resolveAdminLocation,
} from "@/lib/admin-sections";
import {
  SCHEDULED_JOBS,
  buildSnapshotData,
  configuredServices,
  deploymentInfo,
  diagramsDispatchRequest,
  erDiagram,
  needsFirstRun,
  parseCatalog,
  type ArchitectureSnapshot,
} from "@/lib/architecture.shared";
import { searchSettings } from "@/lib/settings-search.shared";

const api = vi.hoisted(() => ({
  status: vi.fn(),
  refresh: vi.fn(),
  rebuild: vi.fn(),
  save: vi.fn(),
}));
vi.mock("@/lib/architecture.functions", () => ({
  getArchitectureStatus: api.status,
  refreshArchitectureSnapshot: api.refresh,
  rebuildCodeDiagrams: api.rebuild,
}));
vi.mock("@/lib/architecture.server", () => ({
  saveArchitectureSnapshot: api.save,
}));
vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn(async () => ({ svg: "<svg data-testid='er'></svg>" })),
  },
}));
import { ArchitectureOverview } from "@/components/admin/settings-architecture";

const catalog = parseCatalog({
  tables: [
    { schema: "public", name: "live_chats", rows: 12 },
    { schema: "public", name: "live_chat_messages", rows: -1 },
    { schema: "auth", name: "users", rows: 2 },
    { schema: "public", name: "bad name; drop", rows: 1 },
  ],
  foreignKeys: [
    {
      name: "live_chat_messages_chat_id_fkey",
      fromSchema: "public",
      fromTable: "live_chat_messages",
      fromColumns: ["chat_id"],
      toSchema: "public",
      toTable: "live_chats",
      toColumns: ["id"],
    },
    {
      name: "evil",
      fromSchema: "public",
      fromTable: 'x" : "y',
      fromColumns: [],
      toSchema: "public",
      toTable: "live_chats",
      toColumns: [],
    },
  ],
  postgres: "18.1",
});

const secrets = {
  OPENAI_API_KEY: "sk-test-openai-value",
  TURNSTILE_SECRET_KEY: "turnstile-secret-value",
  CRON_SECRET: "cron-secret-value",
  GITHUB_DIAGRAMS_TOKEN: "github_pat_test_value",
};

describe("architecture tab registry and copy", () => {
  it("adds the Architecture tab to the settings operations group", () => {
    expect(ADMIN_SECTION_TABS.settings).toContain("architecture");
    const ops = SETTINGS_GROUPS.find((g) => g.label === "settingsOps");
    expect(ops?.tabs).toContain("architecture");
    expect(TAB_LABELS.architecture).toBe("tabArchitecture");
    expect(resolveAdminLocation("settings", "architecture")).toEqual({
      section: "settings",
      tab: "architecture",
    });
    expect(searchSettings("architecture")[0]?.tab).toBe("architecture");
    expect(searchSettings("مخططات")[0]?.tab).toBe("architecture");
  });

  it("has the tab label and every arch* key in both languages", () => {
    expect(adminDictionaries.ar.tabArchitecture).toBe("المعمارية والمخططات");
    expect(adminDictionaries.en.tabArchitecture).toBe(
      "Architecture & diagrams",
    );
    const archKeys = Object.keys(adminDictionaries.en).filter((k) =>
      k.startsWith("arch"),
    );
    expect(archKeys.length).toBeGreaterThan(40);
    for (const key of archKeys)
      expect(adminDictionaries.ar, key).toHaveProperty(key);
    expect(adminDictionaries.en.archStateDate).toBe("State on 2026-12-03");
    for (const lang of ["ar", "en"] as const) {
      expect(adminDictionaries[lang]).toHaveProperty(
        "act_architecture_refresh",
      );
      expect(adminDictionaries[lang]).toHaveProperty(
        "act_architecture_rebuild_diagrams",
      );
    }
  });
});

describe("architecture snapshot builder", () => {
  it("keeps only safe identifiers from the catalog", () => {
    expect(catalog.tables.map((t) => t.name)).toEqual([
      "live_chats",
      "live_chat_messages",
      "users",
    ]);
    expect(catalog.tables[1]?.rows).toBe(0);
    expect(catalog.foreignKeys).toHaveLength(1);
  });

  it("reports services as booleans and never copies secret values", () => {
    const data = buildSnapshotData({
      catalog,
      env: { ...secrets, EAHUB_BACKEND: "neon", VERCEL: "1" },
      now: new Date("2026-12-03T10:00:00Z"),
    });
    expect(data.services).toEqual({
      openai: true,
      turnstile: true,
      resend: false,
      cronSecret: true,
      codeDiagrams: true,
    });
    expect(data.backend).toBe("neon");
    const json = JSON.stringify(data);
    for (const value of Object.values(secrets))
      expect(json).not.toContain(value);
    expect(data.database.schemas).toEqual([
      { name: "public", tables: 2 },
      { name: "auth", tables: 1 },
    ]);
    expect(configuredServices({}, { aiKeyInSettings: true }).openai).toBe(true);
  });

  it("identifies the deployment on Vercel and on a self-hosted server", () => {
    expect(
      deploymentInfo({
        VERCEL: "1",
        VERCEL_DEPLOYMENT_ID: "dpl_abc123",
        VERCEL_GIT_COMMIT_SHA: "97C8F33aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        VERCEL_ENV: "production",
        VERCEL_REGION: "iad1",
      }),
    ).toMatchObject({
      id: "dpl_abc123",
      provider: "vercel",
      environment: "production",
      region: "iad1",
      commit: "97c8f33aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    });
    expect(deploymentInfo({ GIT_COMMIT_SHA: "97c8f33" })).toMatchObject({
      id: "97c8f33",
      provider: "self-host",
    });
    expect(deploymentInfo({ GIT_COMMIT_SHA: "not a sha" }).id).toBe("local");
  });

  it("needs a first-run snapshot only when the deployment has none", () => {
    expect(needsFirstRun(0, "dpl_1")).toBe(true);
    expect(needsFirstRun(2, "dpl_1")).toBe(false);
  });

  it("draws an ER diagram from checked names only", () => {
    const data = buildSnapshotData({ catalog, env: {}, now: new Date() });
    expect(erDiagram(data)).toBe(
      'erDiagram\n  live_chats ||--o{ live_chat_messages : "chat_id"',
    );
    expect(
      erDiagram({
        ...data,
        database: { ...data.database, foreignKeys: [] },
      }),
    ).toContain("NO_FOREIGN_KEYS");
  });

  it("schedules every job in vercel.json, including the monthly snapshot", () => {
    const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
      crons: { path: string; schedule: string }[];
    };
    expect(vercel.crons).toEqual(SCHEDULED_JOBS.map((j) => ({ ...j })));
    expect(vercel.crons).toContainEqual({
      path: "/api/public/jobs/architecture-snapshot",
      schedule: "0 3 1 * *",
    });
  });

  it("builds the GitHub workflow dispatch only with a token", () => {
    expect(diagramsDispatchRequest({})).toBeNull();
    const request = diagramsDispatchRequest({
      GITHUB_DIAGRAMS_TOKEN: "github_pat_x",
      GITHUB_DIAGRAMS_REPO: "evil.com/../x",
      GITHUB_DIAGRAMS_REF: "main",
    });
    expect(request?.url).toBe(
      "https://api.github.com/repos/E20E-Tools/E20E-Hub-Main/actions/workflows/architecture-diagrams.yml/dispatches",
    );
    expect(request?.init.body).toBe(JSON.stringify({ ref: "main" }));
  });
});

describe("monthly snapshot job route", () => {
  afterEach(() => vi.unstubAllEnvs());
  type Handler = (ctx: { request: Request }) => Promise<Response>;
  async function handler(): Promise<Handler> {
    const { Route } =
      await import("@/routes/api/public/jobs/architecture-snapshot");
    return (
      Route.options as unknown as { server: { handlers: { GET: Handler } } }
    ).server.handlers.GET;
  }
  const call = async (authorization?: string) =>
    (await handler())({
      request: new Request(
        "https://example.test/api/public/jobs/architecture-snapshot",
        { headers: authorization ? { authorization } : {} },
      ),
    });

  it("rejects calls without the cron secret before doing any work", async () => {
    vi.stubEnv("CRON_SECRET", "cron-secret");
    api.save.mockReset();
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(api.save).not.toHaveBeenCalled();
  });

  it("stores a monthly snapshot with the right secret", async () => {
    vi.stubEnv("CRON_SECRET", "cron-secret");
    api.save.mockReset();
    api.save.mockResolvedValue({ id: 7 });
    const response = await call("Bearer cron-secret");
    expect(response.status).toBe(200);
    expect(api.save).toHaveBeenCalledWith("monthly");
  });
});

const snapshot: ArchitectureSnapshot = {
  id: 1,
  createdAt: "2026-12-03T10:00:00Z",
  deploymentId: "dpl_1",
  source: "first-run",
  data: buildSnapshotData({
    catalog,
    env: { VERCEL: "1", VERCEL_DEPLOYMENT_ID: "dpl_1", EAHUB_BACKEND: "neon" },
    now: new Date("2026-12-03T10:00:00Z"),
  }),
};

function open() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ArchitectureOverview />
    </QueryClientProvider>,
  );
}

describe("Architecture & diagrams tab", () => {
  beforeEach(() => {
    api.status.mockReset();
    api.refresh.mockReset();
    api.rebuild.mockReset();
  });
  afterEach(cleanup);

  it("shows every diagram card with alt text, links and the code graph", async () => {
    api.status.mockResolvedValue({
      snapshot,
      currentDeploymentId: "dpl_1",
      firstRun: true,
      problem: null,
      codeDiagrams: { configured: false, envVar: "GITHUB_DIAGRAMS_TOKEN" },
    });
    open();
    for (const key of [
      "archSystemAlt",
      "archFlowAlt",
      "archDbAlt",
      "archSchemaAlt",
      "archHotspotsAlt",
    ] as const)
      expect(
        screen.getByAltText(adminDictionaries.en[key]),
      ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /^Open full size$/ }),
    ).toHaveLength(5);
    // Each preview is itself a button that opens the in-app viewer.
    expect(
      screen.getByRole("button", {
        name: "Open full size: Full database schema",
      }),
    ).toBeInTheDocument();
    const graph = screen.getByRole("link", { name: /Open the code graph/ });
    expect(graph).toHaveAttribute("target", "_blank");
    expect(graph).toHaveAttribute("rel", "noopener noreferrer");
    expect(graph).toHaveAttribute(
      "href",
      "https://github.com/E20E-Tools/E20E-Hub-Main/blob/main/diagrams/code-graph.html",
    );
    expect(screen.getByText("State on 2026-12-03")).toBeInTheDocument();
    expect(screen.getByText("code-graph:code-graph")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /ARCHITECTURE\.md/ }),
    ).toHaveAttribute(
      "href",
      "https://github.com/E20E-Tools/E20E-Hub-Main/blob/main/diagrams/ARCHITECTURE.md",
    );
    // Live snapshot
    expect(
      await screen.findByText(/First run of this deployment/),
    ).toBeInTheDocument();
    expect(
      screen.getByText("/api/public/jobs/architecture-snapshot"),
    ).toBeInTheDocument();
    expect(await screen.findByTestId("er")).toBeInTheDocument();
    // Rebuild is disabled without the token and says which variable is needed.
    expect(
      screen.getByRole("button", { name: "Rebuild code diagrams" }),
    ).toBeDisabled();
    expect(screen.getByText(/GITHUB_DIAGRAMS_TOKEN/)).toBeInTheDocument();
  });

  it("opens a diagram in the in-app viewer and closes it again", async () => {
    api.status.mockResolvedValue({
      snapshot,
      currentDeploymentId: "dpl_1",
      firstRun: false,
      problem: null,
      codeDiagrams: { configured: false, envVar: "GITHUB_DIAGRAMS_TOKEN" },
    });
    open();
    const opener = screen.getByRole("button", {
      name: "Open full size: Request flow",
    });
    opener.focus();
    fireEvent.click(opener);
    const dialog = await screen.findByRole("dialog", { name: "Request flow" });
    for (const name of ["Zoom in", "Zoom out", "Fit to screen", "Actual size"])
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /Download SVG/ }).length,
    ).toBeGreaterThan(0);
    // No navigation away from the console: the viewer shows the diagram in place.
    expect(dialog.querySelector("img")).toHaveAttribute(
      "alt",
      adminDictionaries.en.archFlowAlt,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    // Focus goes back to the control that opened the viewer.
    expect(opener).toHaveFocus();
  });

  it("keeps the open diagram in the address so a link opens it", async () => {
    api.status.mockResolvedValue({
      snapshot,
      currentDeploymentId: "dpl_1",
      firstRun: false,
      problem: null,
      codeDiagrams: { configured: false, envVar: "GITHUB_DIAGRAMS_TOKEN" },
    });
    window.history.replaceState(
      null,
      "",
      "/admin?section=settings&tab=architecture&diagram=database",
    );
    try {
      open();
      await screen.findByRole("dialog", { name: "Database by area" });
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(window.location.search).toBe("?section=settings&tab=architecture");
      fireEvent.click(
        screen.getByRole("button", { name: "Open full size: Request flow" }),
      );
      await screen.findByRole("dialog", { name: "Request flow" });
      expect(new URLSearchParams(window.location.search).get("diagram")).toBe(
        "flow",
      );
    } finally {
      window.history.replaceState(null, "", "/");
    }
  });

  it("ignores an unknown diagram in the address", async () => {
    api.status.mockResolvedValue({
      snapshot,
      currentDeploymentId: "dpl_1",
      firstRun: false,
      problem: null,
      codeDiagrams: { configured: false, envVar: "GITHUB_DIAGRAMS_TOKEN" },
    });
    window.history.replaceState(null, "", "/admin?diagram=nope");
    try {
      open();
      await screen.findAllByRole("button", { name: /^Open full size$/ });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    } finally {
      window.history.replaceState(null, "", "/");
    }
  });

  it("tells admins to allow GitHub Actions to open pull requests", async () => {
    api.status.mockResolvedValue({
      snapshot,
      currentDeploymentId: "dpl_1",
      firstRun: false,
      problem: null,
      codeDiagrams: { configured: false, envVar: "GITHUB_DIAGRAMS_TOKEN" },
    });
    open();
    expect(
      await screen.findByText("Note: a GitHub setting is required"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: /Open the repository's Actions settings/,
      }),
    ).toHaveAttribute(
      "href",
      "https://github.com/E20E-Tools/E20E-Hub-Main/settings/actions",
    );
  });

  it("updates on demand and reports the rate limit", async () => {
    api.status.mockResolvedValue({
      snapshot,
      currentDeploymentId: "dpl_1",
      firstRun: false,
      problem: null,
      codeDiagrams: { configured: true, envVar: "GITHUB_DIAGRAMS_TOKEN" },
    });
    api.refresh.mockResolvedValueOnce({ ok: true, snapshot });
    api.refresh.mockResolvedValueOnce({ ok: false, code: "limited" });
    open();
    const button = await screen.findByRole("button", { name: "Update now" });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(await screen.findByText("Snapshot updated.")).toBeInTheDocument();
    await waitFor(() => expect(api.status).toHaveBeenCalledTimes(2));
    fireEvent.click(await screen.findByRole("button", { name: "Update now" }));
    expect(
      await screen.findByText(/reached this hour's update limit/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Rebuild code diagrams" }),
    ).toBeEnabled();
  });

  it("explains a missing migration instead of failing", async () => {
    api.status.mockResolvedValue({
      snapshot: null,
      currentDeploymentId: "local",
      firstRun: false,
      problem: "architectureLoadFailed",
      codeDiagrams: { configured: false, envVar: "GITHUB_DIAGRAMS_TOKEN" },
    });
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /0092_architecture_snapshots/,
    );
  });
});

describe("code diagrams workflow", () => {
  const workflow = readFileSync(
    ".github/workflows/architecture-diagrams.yml",
    "utf8",
  );
  it("runs on deploys, monthly and on demand, and proposes a pull request", () => {
    expect(workflow).toMatch(/branches: \[main\]/);
    expect(workflow).toMatch(/paths-ignore:\s*\n\s*- "diagrams\/\*\*"/);
    expect(workflow).toContain('cron: "0 4 1 * *"');
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain("bash scripts/diagrams/generate.sh");
    expect(workflow).toContain("BRANCH: chore/architecture-diagrams");
    expect(workflow).not.toMatch(/git push[^\n]*\bmain\b/);
  });
});
