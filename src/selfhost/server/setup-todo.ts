/**
 * "Still to set up" in the admin panel (Settings → Application health): what a new
 * installation usually wants and does not have yet. Each step is listed only where the panel
 * or the server can do it on this platform, and says only done or not (no settings, no secrets).
 *
 *   mail       e-mail (password resets, alerts)                       every platform
 *   address    the site's own domain instead of the temporary name    Docker Compose
 *   offsite    off-server backup copies                               Docker Compose
 *   encryption encrypted backups (BACKUP_PUBLIC_KEY)                  Docker Compose
 *   updates    "Update now" in the panel (update agent alive)         Docker Compose
 *
 * On Kubernetes and OpenShift these are Helm values, which the chart passes to the app as
 * EA_HUB_BACKUP_JOB ("off", or "daily" plus ",offsite" and ",encrypted") and
 * EA_HUB_SELF_UPDATE=helm:
 *   k8sBackups k8sOffsite k8sEncryption k8sUpdates
 */
import { selfhostConfig } from "./config";
import { mailConfigured } from "./mail";
import { offsiteTarget } from "./offsite";
import { capabilities, helmUpdater, platform } from "./platform";
import { ipOfTemporaryName } from "./site";
import { updateAgent } from "./backup-jobs";

export type SetupStep = {
  key:
    | "mail"
    | "address"
    | "offsite"
    | "encryption"
    | "updates"
    | "k8sBackups"
    | "k8sOffsite"
    | "k8sEncryption"
    | "k8sUpdates";
  done: boolean;
};

/** The Helm chart's backup CronJob, as EA_HUB_BACKUP_JOB tells it; null when not set (older chart). */
function helmBackupJob(): Set<string> | null {
  const raw = process.env["EA_HUB_BACKUP_JOB"]?.trim();
  if (!raw) return null;
  return new Set(raw.split(",").map((s) => s.trim()));
}

function temporaryAddress(appUrl: string): boolean {
  try {
    return ipOfTemporaryName(new URL(appUrl).hostname) !== null;
  } catch {
    return false;
  }
}

export async function setupSteps(): Promise<SetupStep[]> {
  const caps = capabilities();
  const compose = platform() === "compose";
  const steps: SetupStep[] = [{ key: "mail", done: mailConfigured() }];
  if (caps.siteAddress)
    steps.push({
      key: "address",
      done: !temporaryAddress(selfhostConfig().appUrl),
    });
  if (caps.offsitePanel)
    steps.push({ key: "offsite", done: offsiteTarget() !== null });
  if (compose) {
    steps.push({
      key: "encryption",
      done: Boolean(process.env["BACKUP_PUBLIC_KEY"]?.trim()),
    });
    steps.push({ key: "updates", done: await updateAgent() });
  }
  const p = platform();
  if (p === "kubernetes" || p === "openshift") {
    const job = helmBackupJob();
    // An older chart does not say: only the steps it can tell.
    if (job) {
      const daily = job.has("daily");
      steps.push({ key: "k8sBackups", done: daily });
      if (daily) {
        steps.push({ key: "k8sOffsite", done: job.has("offsite") });
        steps.push({ key: "k8sEncryption", done: job.has("encrypted") });
      }
    }
    steps.push({ key: "k8sUpdates", done: helmUpdater() });
  }
  return steps;
}
