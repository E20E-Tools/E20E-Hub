import { beforeEach, describe, expect, it, vi } from "vitest";

const deps = vi.hoisted(() => ({
  mailConfigured: vi.fn(() => false),
  offsiteTarget: vi.fn(() => null as unknown),
  updateAgent: vi.fn(async () => false),
  appUrl: "https://5-222-5-198.sslip.io",
}));
vi.mock("../server/mail", () => ({ mailConfigured: deps.mailConfigured }));
vi.mock("../server/offsite", () => ({ offsiteTarget: deps.offsiteTarget }));
vi.mock("../server/backup-jobs", () => ({ updateAgent: deps.updateAgent }));
vi.mock("../server/config", () => ({
  selfhostConfig: () => ({ appUrl: deps.appUrl }),
}));
vi.mock("../server/site", () => ({
  ipOfTemporaryName: (h: string) =>
    h.endsWith(".sslip.io") ? "5.222.5.198" : null,
}));

import { setupSteps } from "../server/setup-todo";

beforeEach(() => {
  vi.unstubAllEnvs();
  deps.mailConfigured.mockReturnValue(false);
  deps.offsiteTarget.mockReturnValue(null);
  deps.updateAgent.mockResolvedValue(false);
  deps.appUrl = "https://5-222-5-198.sslip.io";
});

describe("setupSteps", () => {
  it("lists every step on Docker Compose, none done on a new installation", async () => {
    vi.stubEnv("EA_HUB_PLATFORM", "compose");
    vi.stubEnv("BACKUP_PUBLIC_KEY", "");
    expect(await setupSteps()).toEqual([
      { key: "mail", done: false },
      { key: "address", done: false },
      { key: "offsite", done: false },
      { key: "encryption", done: false },
      { key: "updates", done: false },
    ]);
  });

  it("marks what is set", async () => {
    vi.stubEnv("EA_HUB_PLATFORM", "compose");
    vi.stubEnv("BACKUP_PUBLIC_KEY", "pk");
    deps.mailConfigured.mockReturnValue(true);
    deps.offsiteTarget.mockReturnValue({ kind: "s3" });
    deps.updateAgent.mockResolvedValue(true);
    deps.appUrl = "https://hub.example.com";
    expect((await setupSteps()).every((s) => s.done)).toBe(true);
  });

  it("lists mail and updates on a cluster whose chart does not tell its backups", async () => {
    vi.stubEnv("EA_HUB_PLATFORM", "kubernetes");
    vi.stubEnv("EA_HUB_BACKUP_JOB", "");
    expect(await setupSteps()).toEqual([
      { key: "mail", done: false },
      { key: "k8sUpdates", done: false },
    ]);
  });

  it("lists the Helm values on Kubernetes and OpenShift", async () => {
    vi.stubEnv("EA_HUB_PLATFORM", "openshift");
    vi.stubEnv("EA_HUB_BACKUP_JOB", "daily");
    expect(await setupSteps()).toEqual([
      { key: "mail", done: false },
      { key: "k8sBackups", done: true },
      { key: "k8sOffsite", done: false },
      { key: "k8sEncryption", done: false },
      { key: "k8sUpdates", done: false },
    ]);
    vi.stubEnv("EA_HUB_PLATFORM", "kubernetes");
    vi.stubEnv("EA_HUB_BACKUP_JOB", "daily,offsite,encrypted");
    vi.stubEnv("EA_HUB_SELF_UPDATE", "helm");
    deps.mailConfigured.mockReturnValue(true);
    expect((await setupSteps()).every((s) => s.done)).toBe(true);
    // Backups off: offsite and encryption are not asked for.
    vi.stubEnv("EA_HUB_BACKUP_JOB", "off");
    expect((await setupSteps()).map((s) => s.key)).toEqual([
      "mail",
      "k8sBackups",
      "k8sUpdates",
    ]);
  });
});
