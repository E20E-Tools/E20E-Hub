import { BookOpen, CircleHelp } from "lucide-react";

/**
 * Links from the admin panel to the self-host guides (the published docs site, built from docs/
 * by mkdocs). Arabic pages where a translation exists, else the English one.
 */
export const DOCS_BASE = "https://e20e-tools.github.io/ea-hub-selfhost/docs";

/** Pages translated in docs/ar (keep in step with mkdocs.yml). */
const ARABIC = new Set([
  "install",
  "backup",
  "deploy-docker",
  "deploy-kubernetes",
  "updating",
  "troubleshooting",
]);

export type DocPage =
  | "install"
  | "backup"
  | "deploy-docker"
  | "deploy-kubernetes"
  | "deploy-openshift"
  | "deploy-google-cloud-run"
  | "deploy-aws-ecs-fargate"
  | "deploy-azure-container-apps"
  | "multiple-sites"
  | "single-sign-on"
  | "updating"
  | "troubleshooting";

export function docUrl(page: DocPage, ar: boolean, anchor?: string): string {
  const lang = ar && ARABIC.has(page) ? "ar" : "en";
  return `${DOCS_BASE}/${lang}/${page}/${anchor ? `#${anchor}` : ""}`;
}

/** The guide of the platform this server runs on (platform.ts names). */
export function platformPage(platform?: string): DocPage {
  if (platform === "kubernetes") return "deploy-kubernetes";
  if (platform === "openshift") return "deploy-openshift";
  if (platform === "cloudrun") return "deploy-google-cloud-run";
  if (platform === "ecs") return "deploy-aws-ecs-fargate";
  if (platform === "aca") return "deploy-azure-container-apps";
  return "deploy-docker";
}

/** A small "Guide" link for a section heading. */
export function DocLink({
  page,
  ar,
  anchor,
}: {
  page: DocPage;
  ar: boolean;
  anchor?: string;
}) {
  return (
    <a
      href={docUrl(page, ar, anchor)}
      target="_blank"
      rel="noreferrer"
      className="ms-auto inline-flex items-center gap-1 text-xs font-normal text-muted-foreground underline hover:text-foreground"
    >
      <CircleHelp className="size-3.5" aria-hidden="true" />
      {ar ? "الدليل" : "Guide"}
    </a>
  );
}

/** One line of links to the main guides, under the server status title. */
export function HelpLinks({
  ar,
  platform,
}: {
  ar: boolean;
  platform?: string | undefined;
}) {
  const links: [DocPage, string, string][] = [
    [platformPage(platform), "تشغيل الخادم", "Running the server"],
    ["backup", "النسخ الاحتياطي والاستعادة", "Backup and restore"],
    ["updating", "التحديث", "Updating"],
    ["troubleshooting", "حل المشكلات", "Troubleshooting"],
  ];
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <BookOpen className="size-4" aria-hidden="true" />
        {ar ? "المساعدة:" : "Help:"}
      </span>
      {links.map(([page, a, e]) => (
        <a
          key={page}
          href={docUrl(page, ar)}
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          {ar ? a : e}
        </a>
      ))}
    </p>
  );
}
