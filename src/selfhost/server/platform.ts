/**
 * Where this installation runs, and so what the admin panel can do itself. Each deployment
 * path sets EA_HUB_PLATFORM (docker-compose.yml, the Helm chart, the cloud templates); older
 * installations are recognised from their environment.
 *
 *   compose     own server, Docker Compose + the bundled Caddy: the panel manages everything
 *   kubernetes  Helm / Rancher / plain YAML: address and TLS by the ingress, backups by a CronJob
 *   openshift   Helm or the operator: address and TLS by the Route, backups by a CronJob
 *   cloudrun | ecs | aca   a cloud container service: address, TLS and database backups by the
 *                          provider
 */
export type Platform =
  "compose" | "kubernetes" | "openshift" | "cloudrun" | "ecs" | "aca" | "other";

const KNOWN = new Set<Platform>([
  "compose",
  "kubernetes",
  "openshift",
  "cloudrun",
  "ecs",
  "aca",
]);

export function platform(): Platform {
  const set = (process.env["EA_HUB_PLATFORM"] ?? "").trim().toLowerCase();
  if (KNOWN.has(set as Platform)) return set as Platform;
  if (process.env["CADDY_HOST"]) return "compose";
  if (process.env["K_SERVICE"]) return "cloudrun";
  if (process.env["ECS_CONTAINER_METADATA_URI_V4"]) return "ecs";
  if (process.env["CONTAINER_APP_NAME"]) return "aca";
  if (process.env["KUBERNETES_SERVICE_HOST"]) return "kubernetes";
  return "other";
}

/** What the admin panel manages itself on this platform. */
export function capabilities(p: Platform = platform()) {
  const compose = p === "compose";
  const cluster = p === "kubernetes" || p === "openshift";
  return {
    /** Site address and HTTPS certificate (the bundled Caddy). */
    siteAddress: compose,
    /** Backups listed (the folder on Compose, the recorded history on a cluster). */
    backupsList: compose || cluster,
    /** Download, back up now, restore, upload (the backup service on Compose). */
    backupTasks: compose,
    /** Off-server copies set in the panel (the app copies the folder). */
    offsitePanel: compose,
    /** "Update now" in the panel: update.sh --panel on (Compose), or the Helm chart's updater
     *  CronJob (selfUpdate.enabled, which sets EA_HUB_SELF_UPDATE=helm). */
    selfUpdate: compose || (cluster && helmUpdater()),
  };
}

/** The Helm chart's updater runs here (selfUpdate.enabled). */
export function helmUpdater(): boolean {
  return (
    (process.env["EA_HUB_SELF_UPDATE"] ?? "").trim().toLowerCase() === "helm"
  );
}

/** The update command shown with a new release. */
export function updateHint(version: string, p: Platform = platform()): string {
  switch (p) {
    case "compose":
      return "cd /opt/ea-hub && sudo ./update.sh";
    case "kubernetes":
      return `helm upgrade ea-hub ea-hub/ea-hub --version ${version} --reuse-values -n ea-hub`;
    case "openshift":
      return `OperatorHub: approve the ${version} update (or: helm upgrade ea-hub ea-hub/ea-hub --version ${version} --reuse-values)`;
    case "cloudrun":
      return `gcloud run deploy ea-hub --image <your registry>/ea-hub-selfhost:${version}`;
    case "ecs":
      return `CloudFormation: update the stack with ImageUri …/ea-hub-selfhost:${version}`;
    case "aca":
      return `az containerapp update -n ea-hub -g <group> --image ghcr.io/e20e-tools/ea-hub-selfhost:${version}`;
    default:
      return `Deploy the image ghcr.io/e20e-tools/ea-hub-selfhost:${version}`;
  }
}
