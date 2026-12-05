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
 */
import { selfhostConfig } from "./config";
import { mailConfigured } from "./mail";
import { offsiteTarget } from "./offsite";
import { capabilities, platform } from "./platform";
import { ipOfTemporaryName } from "./site";
import { updateAgent } from "./backup-jobs";

export type SetupStep = {
  key: "mail" | "address" | "offsite" | "encryption" | "updates";
  done: boolean;
};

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
  return steps;
}
