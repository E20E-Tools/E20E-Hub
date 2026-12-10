/**
 * Admin Settings → Architecture & diagrams. Loaded lazily from settings.tsx, so the diagram
 * files (Vite `?url` assets from diagrams/ at the repo root) and the Mermaid renderer never
 * enter other bundles. The static part documents the state on 2026-12-03; the live part shows
 * the latest snapshot of the running system (architecture.functions.ts).
 */
import { useEffect, useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  ExternalLink,
  FileText,
  Info,
  Maximize2,
  Network,
  RefreshCw,
  Waypoints,
} from "lucide-react";
import systemSvg from "../../../diagrams/editorial/system-architecture.svg?url";
import systemPng from "../../../diagrams/editorial/system-architecture.png?url";
import flowSvg from "../../../diagrams/editorial/request-flow.svg?url";
import flowPng from "../../../diagrams/editorial/request-flow.png?url";
import databaseSvg from "../../../diagrams/editorial/database-overview.svg?url";
import databasePng from "../../../diagrams/editorial/database-overview.png?url";
import schemaSvg from "../../../diagrams/database-schema.svg?url";
import hotspotsSvg from "../../../diagrams/complexity-hotspots.svg?url";
import { Button } from "@/components/ui/button";
import { DiagramViewer } from "./diagram-viewer";
import type { AdminCopyKey } from "@/lib/admin-copy";
import {
  erDiagram,
  type ArchitectureSnapshot,
  type ConfiguredServices,
} from "@/lib/architecture.shared";
import {
  getArchitectureStatus,
  rebuildCodeDiagrams,
  refreshArchitectureSnapshot,
  type ArchitectureStatus,
} from "@/lib/architecture.functions";
import { QueryState, useAdminCopy } from "./ui";
import "./settings-architecture.css";

const REPO = "https://github.com/E20E-Tools/E20E-Hub-Main";
const REPO_DOCS = `${REPO}/blob/main/diagrams`;
const REPO_ACTIONS_SETTINGS = `${REPO}/settings/actions`;

type Diagram = {
  id: string;
  title: AdminCopyKey;
  caption: AdminCopyKey;
  alt: AdminCopyKey;
  src: string;
  file: string;
  png?: { src: string; file: string };
  /** How the card preview frames the diagram: whole (default), or its top / start
   *  edge when the diagram is far taller or wider than the card. */
  preview?: "contain" | "top" | "start";
};

const DIAGRAMS: Diagram[] = [
  {
    id: "system",
    title: "archSystemTitle",
    caption: "archSystemCaption",
    alt: "archSystemAlt",
    src: systemSvg,
    file: "system-architecture.svg",
    png: { src: systemPng, file: "system-architecture.png" },
  },
  {
    id: "flow",
    title: "archFlowTitle",
    caption: "archFlowCaption",
    alt: "archFlowAlt",
    src: flowSvg,
    file: "request-flow.svg",
    png: { src: flowPng, file: "request-flow.png" },
  },
  {
    id: "database",
    title: "archDbTitle",
    caption: "archDbCaption",
    alt: "archDbAlt",
    src: databaseSvg,
    file: "database-overview.svg",
    png: { src: databasePng, file: "database-overview.png" },
  },
  {
    id: "schema",
    title: "archSchemaTitle",
    caption: "archSchemaCaption",
    alt: "archSchemaAlt",
    src: schemaSvg,
    file: "database-schema.svg",
    preview: "top",
  },
  {
    id: "hotspots",
    title: "archHotspotsTitle",
    caption: "archHotspotsCaption",
    alt: "archHotspotsAlt",
    src: hotspotsSvg,
    file: "complexity-hotspots.svg",
    preview: "start",
  },
];

/** The diagram open in the viewer is kept in the address (?diagram=database), so a link
 *  opens it directly. The router is not involved: only this tab reads the parameter. */
function useOpenDiagram() {
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("diagram");
    if (id && DIAGRAMS.some((d) => d.id === id)) setOpenId(id);
  }, []);
  const change = (id: string | null) => {
    setOpenId(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("diagram", id);
    else url.searchParams.delete("diagram");
    window.history.replaceState(window.history.state, "", url);
  };
  return [openId, change] as const;
}

function DiagramCard({
  diagram: d,
  open,
  setOpen,
}: {
  diagram: Diagram;
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const { t } = useAdminCopy();
  const downloads = [
    { label: "SVG", href: d.src, file: d.file },
    ...(d.png ? [{ label: "PNG", href: d.png.src, file: d.png.file }] : []),
  ];
  return (
    <figure
      className="arch-card arch-diagram"
      aria-labelledby={`arch-${d.id}-title`}
    >
      <h3 id={`arch-${d.id}-title`}>{t(d.title)}</h3>
      <figcaption>{t(d.caption)}</figcaption>
      <button
        type="button"
        className="arch-preview"
        data-fit={d.preview ?? "contain"}
        onClick={() => setOpen(true)}
        aria-label={`${t("archOpenFull")}: ${t(d.title)}`}
      >
        <img src={d.src} alt={t(d.alt)} loading="lazy" draggable={false} />
        <span className="arch-preview-hint" aria-hidden="true">
          <Maximize2 className="size-4" />
          {t("archPreviewHint")}
        </span>
      </button>
      <div className="arch-actions">
        <Button size="sm" onClick={() => setOpen(true)}>
          <Maximize2 className="size-4" aria-hidden="true" />
          {t("archOpenFull")}
        </Button>
        {downloads.map((dl) => (
          <Button key={dl.file} asChild variant="outline" size="sm">
            <a href={dl.href} download={dl.file}>
              <Download className="size-4" aria-hidden="true" />
              {t("archDownload")} <bdi dir="ltr">{dl.label}</bdi>
            </a>
          </Button>
        ))}
      </div>
      <DiagramViewer
        open={open}
        onOpenChange={setOpen}
        title={t(d.title)}
        caption={t(d.caption)}
        source={{ kind: "image", src: d.src, alt: t(d.alt) }}
        downloads={downloads}
      />
    </figure>
  );
}

const SKILLS: { skill: string; output: AdminCopyKey }[] = [
  { skill: "diagrams:diagram", output: "archSkillDiagram" },
  { skill: "markdown-mermaid-writing", output: "archSkillMermaid" },
  { skill: "graphify:graphify", output: "archSkillGraphify" },
  { skill: "diagramming-code", output: "archSkillHotspots" },
  { skill: "code-graph:code-graph", output: "archSkillCodeGraph" },
];

const newTab = { target: "_blank", rel: "noopener noreferrer" } as const;

export function ArchitectureOverview() {
  const { t, number } = useAdminCopy();
  const [openDiagram, setOpenDiagram] = useOpenDiagram();
  return (
    <div className="arch">
      <section className="arch-card" aria-labelledby="arch-overview">
        <header className="arch-card-head">
          <h2 id="arch-overview">{t("archOverviewTitle")}</h2>
          <p className="arch-date">{t("archStateDate")}</p>
        </header>
        <ul className="arch-overview">
          <li>{t("archOverviewApp")}</li>
          <li>{t("archOverviewData")}</li>
          <li>{t("archOverviewServices")}</li>
          <li>{t("archOverviewDb")}</li>
        </ul>
      </section>

      <LiveSnapshot />

      <section aria-labelledby="arch-diagrams">
        <h2 id="arch-diagrams" className="arch-section-title">
          {t("archDiagramsTitle")}
        </h2>
        <div className="arch-grid">
          {DIAGRAMS.map((d) => (
            <DiagramCard
              key={d.id}
              diagram={d}
              open={openDiagram === d.id}
              setOpen={(open) => setOpenDiagram(open ? d.id : null)}
            />
          ))}
        </div>
      </section>

      <section className="arch-card" aria-labelledby="arch-code-graph">
        <header className="arch-card-head">
          <h2 id="arch-code-graph">
            <Waypoints className="size-5" aria-hidden="true" />
            {t("archCodeGraphTitle")}
          </h2>
        </header>
        <p className="arch-muted">{t("archCodeGraphCaption")}</p>
        <dl className="arch-stats">
          <div>
            <dt>{t("archStatFiles")}</dt>
            <dd>{number(424)}</dd>
          </div>
          <div>
            <dt>{t("archStatNodes")}</dt>
            <dd>{number(3111)}</dd>
          </div>
          <div>
            <dt>{t("archStatEdges")}</dt>
            <dd>{number(10183)}</dd>
          </div>
          <div>
            <dt>{t("archStatCommunities")}</dt>
            <dd>{number(91)}</dd>
          </div>
        </dl>
        <p className="arch-ok">{t("archStatCycles")}</p>
        <div className="arch-actions">
          <Button asChild size="sm">
            <a href={`${REPO_DOCS}/code-graph.html`} {...newTab}>
              <Network className="size-4" aria-hidden="true" />
              {t("archCodeGraphOpen")}
              <span className="sr-only"> {t("archNewTab")}</span>
            </a>
          </Button>
        </div>
      </section>

      <section className="arch-card" aria-labelledby="arch-skills">
        <h2 id="arch-skills">{t("archSkillsTitle")}</h2>
        <div
          className="arch-scroll"
          tabIndex={0}
          role="group"
          aria-labelledby="arch-skills"
        >
          <table className="arch-table">
            <thead>
              <tr>
                <th scope="col">{t("archSkillCol")}</th>
                <th scope="col">{t("archOutputCol")}</th>
              </tr>
            </thead>
            <tbody>
              {SKILLS.map((s) => (
                <tr key={s.skill}>
                  <th scope="row">
                    <code dir="ltr">{s.skill}</code>
                  </th>
                  <td>{t(s.output)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="arch-card" aria-labelledby="arch-docs">
        <h2 id="arch-docs">{t("archDocsTitle")}</h2>
        <p className="arch-muted">{t("archDocsNote")}</p>
        <ul className="arch-links">
          <li>
            <a href={`${REPO_DOCS}/ARCHITECTURE.md`} {...newTab}>
              <FileText className="size-4" aria-hidden="true" />
              {t("archDocArchitecture")} <bdi dir="ltr">ARCHITECTURE.md</bdi>
              <span className="sr-only"> {t("archNewTab")}</span>
            </a>
          </li>
          <li>
            <a href={`${REPO_DOCS}/code-graph-report.md`} {...newTab}>
              <FileText className="size-4" aria-hidden="true" />
              {t("archDocReport")} <bdi dir="ltr">code-graph-report.md</bdi>
              <span className="sr-only"> {t("archNewTab")}</span>
            </a>
          </li>
        </ul>
      </section>
    </div>
  );
}

const SOURCE_LABEL: Record<ArchitectureSnapshot["source"], AdminCopyKey> = {
  "first-run": "archSourceFirstRun",
  manual: "archSourceManual",
  monthly: "archSourceMonthly",
};

const SERVICE_LABEL: Record<keyof ConfiguredServices, AdminCopyKey> = {
  openai: "archServiceOpenai",
  turnstile: "archServiceTurnstile",
  resend: "archServiceResend",
  cronSecret: "archServiceCron",
  codeDiagrams: "archServiceDiagrams",
};

const STATUS_KEY = ["admin", "architecture-status"] as const;

export function LiveSnapshot() {
  const { t, date } = useAdminCopy();
  const client = useQueryClient();
  const [notice, setNotice] = useState<AdminCopyKey | null>(null);
  const query = useQuery({
    queryKey: STATUS_KEY,
    queryFn: () => getArchitectureStatus(),
    staleTime: 60_000,
  });
  const refresh = useMutation({
    mutationFn: () => refreshArchitectureSnapshot(),
    onSuccess: (result) => {
      setNotice(
        result.ok
          ? "archUpdated"
          : result.code === "limited"
            ? "archLimited"
            : "archFailed",
      );
      if (result.ok) void client.invalidateQueries({ queryKey: STATUS_KEY });
    },
    onError: () => setNotice("archFailed"),
  });
  const rebuild = useMutation({
    mutationFn: () => rebuildCodeDiagrams(),
    onSuccess: (result) =>
      setNotice(
        result.ok
          ? "archRebuildStarted"
          : result.code === "limited"
            ? "archLimited"
            : "archRebuildFailed",
      ),
    onError: () => setNotice("archRebuildFailed"),
  });
  const status: ArchitectureStatus | undefined = query.data;
  const snapshot = status?.snapshot ?? null;
  const busy = refresh.isPending || rebuild.isPending;
  return (
    <section className="arch-card arch-live" aria-labelledby="arch-live">
      <header className="arch-card-head">
        <div>
          <h2 id="arch-live">{t("archLiveTitle")}</h2>
          <p className="arch-muted">{t("archLiveHint")}</p>
        </div>
        <div className="arch-actions">
          <Button
            size="sm"
            onClick={() => {
              setNotice(null);
              refresh.mutate();
            }}
            disabled={busy || query.isPending}
            aria-busy={refresh.isPending}
          >
            <RefreshCw
              className={refresh.isPending ? "size-4 animate-spin" : "size-4"}
              aria-hidden="true"
            />
            {refresh.isPending ? t("archUpdating") : t("archUpdateNow")}
          </Button>
        </div>
      </header>
      <p className="arch-notice" role="status" aria-live="polite">
        {notice ? t(notice) : ""}
      </p>
      <QueryState query={query} empty={t("archNoSnapshot")} isEmpty={false}>
        {status && (
          <>
            {status.problem && !snapshot && (
              <p className="arch-warn" role="alert">
                {t("archProblem")}
              </p>
            )}
            {snapshot ? (
              <SnapshotView
                snapshot={snapshot}
                current={snapshot.deploymentId === status.currentDeploymentId}
                updated={date(snapshot.createdAt, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
                sourceLabel={t(SOURCE_LABEL[snapshot.source])}
              />
            ) : (
              !status.problem && <p>{t("archNoSnapshot")}</p>
            )}
            <div className="arch-rebuild">
              <h3>{t("archRebuildTitle")}</h3>
              <p className="arch-muted">{t("archRebuildHint")}</p>
              <aside className="arch-note" aria-labelledby="arch-github-note">
                <Info className="size-5 shrink-0" aria-hidden="true" />
                <div>
                  <p id="arch-github-note" className="arch-note-title">
                    {t("archGithubNoteTitle")}
                  </p>
                  <p>{t("archGithubNote")}</p>
                  <a href={REPO_ACTIONS_SETTINGS} {...newTab}>
                    {t("archGithubNoteLink")}
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    <span className="sr-only"> {t("archNewTab")}</span>
                  </a>
                </div>
              </aside>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setNotice(null);
                  rebuild.mutate();
                }}
                disabled={!status.codeDiagrams.configured || busy}
                aria-describedby={
                  status.codeDiagrams.configured
                    ? undefined
                    : "arch-rebuild-missing"
                }
              >
                <RefreshCw
                  className={
                    rebuild.isPending ? "size-4 animate-spin" : "size-4"
                  }
                  aria-hidden="true"
                />
                {t("archRebuild")}
              </Button>
              {!status.codeDiagrams.configured && (
                <p id="arch-rebuild-missing" className="arch-muted">
                  {t("archRebuildMissing", { env: status.codeDiagrams.envVar })}
                </p>
              )}
            </div>
          </>
        )}
      </QueryState>
    </section>
  );
}

function SnapshotView({
  snapshot,
  current,
  updated,
  sourceLabel,
}: {
  snapshot: ArchitectureSnapshot;
  current: boolean;
  updated: string;
  sourceLabel: string;
}) {
  const { t, number } = useAdminCopy();
  const data = snapshot.data;
  const unknown = t("archUnknown");
  const services = Object.entries(data.services) as [
    keyof ConfiguredServices,
    boolean,
  ][];
  return (
    <div className="arch-snapshot">
      <p className="arch-updated">
        <strong>{t("archLastUpdate")}:</strong> {updated} · {sourceLabel}
        {!current && <span> · {t("archOlderDeployment")}</span>}
      </p>
      <div className="arch-columns">
        <div>
          <h3>{t("archDeployment")}</h3>
          <dl className="arch-facts">
            <dt>{t("archBackend")}</dt>
            <dd>
              <bdi dir="ltr">
                {data.backend === "neon" ? "Neon" : "Supabase"}
              </bdi>
            </dd>
            <dt>{t("archProvider")}</dt>
            <dd>
              {data.deployment.provider === "vercel" ? "Vercel" : "Self-host"}
            </dd>
            <dt>{t("archEnvironment")}</dt>
            <dd>
              <bdi dir="ltr">{data.deployment.environment ?? unknown}</bdi>
            </dd>
            <dt>{t("archRegion")}</dt>
            <dd>
              <bdi dir="ltr">{data.deployment.region ?? unknown}</bdi>
            </dd>
            <dt>{t("archCommit")}</dt>
            <dd>
              <code dir="ltr">
                {data.deployment.commit?.slice(0, 12) ?? unknown}
              </code>
            </dd>
            <dt>{t("archDeploymentId")}</dt>
            <dd>
              <code dir="ltr">{data.deployment.id}</code>
            </dd>
            <dt>{t("archPostgres")}</dt>
            <dd>
              <bdi dir="ltr">{data.database.postgres ?? unknown}</bdi>
            </dd>
          </dl>
        </div>
        <div>
          <h3>{t("archServices")}</h3>
          <ul className="arch-services">
            {services.map(([key, on]) => (
              <li key={key} data-on={on}>
                <span>{t(SERVICE_LABEL[key])}</span>
                <span className="arch-pill">
                  {on ? t("archConfigured") : t("archNotConfigured")}
                </span>
              </li>
            ))}
          </ul>
          <p className="arch-muted">{t("archServicesNote")}</p>
        </div>
      </div>

      <h3>{t("archJobs")}</h3>
      <div
        className="arch-scroll"
        tabIndex={0}
        role="group"
        aria-label={t("archJobs")}
      >
        <table className="arch-table">
          <thead>
            <tr>
              <th scope="col">{t("archJobPath")}</th>
              <th scope="col">{t("archJobSchedule")}</th>
            </tr>
          </thead>
          <tbody>
            {data.jobs.map((job) => (
              <tr key={job.path}>
                <td>
                  <code dir="ltr">{job.path}</code>
                </td>
                <td>
                  <code dir="ltr">{job.schedule}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>{t("archRelations")}</h3>
      <MermaidDiagram
        code={erDiagram(data)}
        label={t("archRelationsAlt")}
        title={t("archRelations")}
      />
      <details className="arch-details">
        <summary>
          {t("archForeignKeys")} ({number(data.database.foreignKeys.length)})
        </summary>
        <div
          className="arch-scroll"
          tabIndex={0}
          role="group"
          aria-label={t("archForeignKeys")}
        >
          <table className="arch-table">
            <thead>
              <tr>
                <th scope="col">{t("archFkFrom")}</th>
                <th scope="col">{t("archFkTo")}</th>
              </tr>
            </thead>
            <tbody>
              {data.database.foreignKeys.map((fk) => (
                <tr key={`${fk.fromSchema}.${fk.fromTable}.${fk.name}`}>
                  <td>
                    <code dir="ltr">
                      {fk.fromSchema}.{fk.fromTable}({fk.fromColumns.join(", ")}
                      )
                    </code>
                  </td>
                  <td>
                    <code dir="ltr">
                      {fk.toSchema}.{fk.toTable}({fk.toColumns.join(", ")})
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <details className="arch-details">
        <summary>
          {t("archTables")} ({number(data.database.tables.length)})
        </summary>
        <p className="arch-muted">
          {data.database.schemas
            .map((s) =>
              t("archSchemaSummary", { schema: s.name, n: number(s.tables) }),
            )
            .join(" · ")}
        </p>
        <div
          className="arch-scroll"
          tabIndex={0}
          role="group"
          aria-label={t("archTables")}
        >
          <table className="arch-table">
            <thead>
              <tr>
                <th scope="col">{t("archSchema")}</th>
                <th scope="col">{t("archTable")}</th>
                <th scope="col">{t("archRows")}</th>
              </tr>
            </thead>
            <tbody>
              {data.database.tables.map((table) => (
                <tr key={`${table.schema}.${table.name}`}>
                  <td>
                    <code dir="ltr">{table.schema}</code>
                  </td>
                  <td>
                    <code dir="ltr">{table.name}</code>
                  </td>
                  <td>{number(table.rows)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="arch-muted">{t("archRowsNote")}</p>
      </details>
    </div>
  );
}

/** Renders Mermaid text in the browser; the library is fetched only when this runs. */
function MermaidDiagram({
  code,
  label,
  title,
}: {
  code: string;
  label: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useAdminCopy();
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const [state, setState] = useState<
    { kind: "loading" } | { kind: "ready"; svg: string } | { kind: "failed" }
  >({ kind: "loading" });
  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    void (async () => {
      try {
        // Browser only: keeps Mermaid (and its layout engines) out of the server bundle.
        if (import.meta.env.SSR) return;
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "neutral",
          // Natural size: wide diagrams scroll inside the card instead of shrinking.
          er: { useMaxWidth: false },
        });
        const { svg } = await mermaid.render(`arch-er-${id}`, code);
        if (!cancelled) setState({ kind: "ready", svg });
      } catch {
        if (!cancelled) setState({ kind: "failed" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, id]);
  if (state.kind === "loading")
    return <p className="arch-muted">{t("archRelationsLoading")}</p>;
  if (state.kind === "failed")
    return <p className="arch-muted">{t("archRelationsFailed")}</p>;
  return (
    <>
      <div
        className="arch-frame arch-mermaid"
        tabIndex={0}
        role="img"
        aria-label={label}
        // Mermaid output for identifiers checked against a strict pattern (erDiagram),
        // rendered with securityLevel "strict" (DOMPurify-sanitised SVG).
        dangerouslySetInnerHTML={{ __html: state.svg }}
      />
      <div className="arch-actions">
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <Maximize2 className="size-4" aria-hidden="true" />
          {t("archOpenFull")}
        </Button>
      </div>
      <DiagramViewer
        open={open}
        onOpenChange={setOpen}
        title={title}
        source={{ kind: "svg", svg: state.svg, alt: label }}
      />
    </>
  );
}
