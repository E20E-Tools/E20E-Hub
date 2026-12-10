/**
 * Admin Settings → Code map & impact. Loaded lazily from settings.tsx. Shows the areas of the
 * app and how they depend on each other, and for any file what it uses, what uses it, and
 * everything a change to it may reach. The data is diagrams/code-map.json, rebuilt every day
 * from the code by .github/workflows/code-map.yml (codeflow + an import scan), served to
 * admins by getCodeMap.
 */
import {
  Component,
  lazy,
  Suspense,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ExternalLink,
  FolderTree,
  GitCommitHorizontal,
  TriangleAlert,
  Radar,
  Search,
  Waypoints,
  X,
} from "lucide-react";
import type { AdminCopyKey } from "@/lib/admin-copy";
import { getCodeMap } from "@/lib/code-map.functions";
import { LINK_DYNAMIC, LINK_TYPE_ONLY } from "@/lib/code-map.shared";
import {
  areaGraph,
  buildGraph,
  byDistance,
  folderLabel,
  graphImpact,
  importCycles,
  rankByImpact,
  routeLabel,
  routesOf,
  searchModules,
  summarize,
  type CodeGraph,
} from "@/lib/code-map-graph";
import {
  CODE_MAP_COMPONENTS,
  componentLinks,
  filesOf,
  groupByComponent,
  impactOf,
  indexCodeMap,
  mostCritical,
  type CodeMap,
  type CodeMapComponent,
  type CodeMapIndex,
} from "@/lib/code-map.shared";
import { QueryState, useAdminCopy } from "./ui";
import "./settings-architecture.css";
import "./settings-code-map.css";

const REPO = "https://github.com/E20E-Tools/E20E-Hub-Main";
const WORKFLOW_URL = `${REPO}/actions/workflows/code-map.yml`;
const MAP_URL = `${REPO}/blob/main/diagrams/code-map.json`;
const CODEFLOW_URL = "https://github.com/braedonsaunders/codeflow";

const AREA_LABELS: Record<CodeMapComponent, AdminCopyKey> = {
  shell: "codeMapArea_shell",
  pages: "codeMapArea_pages",
  api: "codeMapArea_api",
  admin: "codeMapArea_admin",
  components: "codeMapArea_components",
  ui: "codeMapArea_ui",
  studio: "codeMapArea_studio",
  themes: "codeMapArea_themes",
  serverFunctions: "codeMapArea_serverFunctions",
  server: "codeMapArea_server",
  lib: "codeMapArea_lib",
  integrations: "codeMapArea_integrations",
  selfhost: "codeMapArea_selfhost",
};

const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const shortPath = (path: string) => path.replace(/^src\//, "");

// Views and checks (codeflow's view menu and issue list) load as their own chunk.
const CodeMapViewsCard = lazy(() =>
  import("./settings-code-map-views").then((m) => ({
    default: m.CodeMapViewsCard,
  })),
);
const CodeChecksCard = lazy(() =>
  import("./settings-code-map-views").then((m) => ({
    default: m.CodeChecksCard,
  })),
);

/**
 * Keeps a lazy card's failure (a chunk that no longer exists after a deploy, say) inside that
 * card: the rest of the code map stays usable.
 */
class CardBoundary extends Component<
  { message: string; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (this.state.failed)
      return (
        <p className="arch-card cm-card-failed" role="alert">
          {this.props.message}
        </p>
      );
    return this.props.children;
  }
}

/** A lazy card with its own loading state and its own failure message. */
function LazyCard({ children }: { children: ReactNode }) {
  const { t } = useAdminCopy();
  return (
    <CardBoundary message={t("codeMapPartFailed")}>
      <Suspense
        fallback={<div className="arch-card cm-loading" aria-busy="true" />}
      >
        {children}
      </Suspense>
    </CardBoundary>
  );
}

const KIND_KEYS = {
  route: "codeMapKind_route",
  component: "codeMapKind_component",
  hook: "codeMapKind_hook",
  "server-functions": "codeMapKind_serverFunctions",
  server: "codeMapKind_server",
  integration: "codeMapKind_integration",
  module: "codeMapKind_module",
} as const satisfies Record<string, AdminCopyKey>;

export function CodeMapOverview() {
  const { t } = useAdminCopy();
  const query = useQuery({
    queryKey: ["admin", "code-map"],
    queryFn: () => getCodeMap(),
    staleTime: 10 * 60_000,
  });
  return (
    <div className="arch cm">
      <QueryState
        query={query}
        empty={t("codeMapEmpty")}
        isEmpty={!query.data?.files.length}
      >
        {query.data ? <CodeMapView map={query.data} /> : null}
      </QueryState>
    </div>
  );
}

export function CodeMapView({ map }: { map: CodeMap }) {
  const { t } = useAdminCopy();
  const index = useMemo(() => indexCodeMap(map), [map]);
  const graph = useMemo(() => buildGraph(map), [map]);
  const summary = useMemo(() => summarize(graph), [graph]);
  const [area, setArea] = useState<CodeMapComponent | null>(null);
  const [file, setFile] = useState<string | null>(null);
  const impactHeading = useRef<HTMLHeadingElement>(null);
  const lines = map.files.reduce((sum, f) => sum + f.lines, 0);
  const areas = CODE_MAP_COMPONENTS.filter(
    (c) => filesOf(index, c).length,
  ).length;

  const selectFile = (path: string | null) => {
    setFile(path);
    if (path) setArea(index.files.get(path)?.component ?? null);
  };
  /** Opens a file picked in another card and moves focus to the impact card. */
  const openFile = (path: string) => {
    selectFile(path);
    requestAnimationFrame(() => {
      const h = impactHeading.current;
      h?.scrollIntoView?.({ block: "start", behavior: "smooth" });
      h?.focus({ preventScroll: true });
    });
  };

  const facts: [AdminCopyKey, number][] = [
    ["codeMapStatAreas", areas],
    ["codeMapStatFiles", summary.files],
    ["codeMapStatEdges", summary.links],
    ["codeMapStatLines", lines],
    ["codeMapStatFolders", summary.folders],
    ["codeMapStatRoutes", summary.routes],
    ["codeMapStatServerFns", summary.serverFns],
    ["codeMapStatTables", summary.tables],
    ["codeMapStatPackages", summary.packages],
    ["codeMapStatCycles", summary.cycles],
  ];

  return (
    <>
      <section className="arch-card" aria-labelledby="cm-title">
        <div className="arch-card-head">
          <h2 id="cm-title">
            <Waypoints size={18} aria-hidden="true" />
            {t("codeMapTitle")}
          </h2>
          <p className="arch-date">
            <GitCommitHorizontal size={14} aria-hidden="true" />{" "}
            {t("codeMapSource")}{" "}
            <bdi dir="ltr">
              {map.source.date} · {map.source.commit}
            </bdi>
          </p>
        </div>
        <p className="arch-muted">{t("codeMapIntro")}</p>
        <dl className="cm-stats">
          {facts.map(([key, n]) => (
            <div key={key}>
              <dt>{t(key)}</dt>
              <dd>{n.toLocaleString("en-US")}</dd>
            </div>
          ))}
        </dl>
        <p className="arch-muted cm-how">
          {map.source.codeflow
            ? t("codeMapHowCodeflow")
            : t("codeMapHowImports")}{" "}
          <a href={WORKFLOW_URL} target="_blank" rel="noopener noreferrer">
            {t("codeMapWorkflow")}
            <ExternalLink size={12} aria-hidden="true" />
          </a>{" "}
          ·{" "}
          <a href={MAP_URL} target="_blank" rel="noopener noreferrer">
            <bdi dir="ltr">code-map.json</bdi>
            <ExternalLink size={12} aria-hidden="true" />
          </a>{" "}
          ·{" "}
          <a href={CODEFLOW_URL} target="_blank" rel="noopener noreferrer">
            codeflow
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        </p>
      </section>

      <LazyCard>
        <CodeMapViewsCard graph={graph} onFile={openFile} />
      </LazyCard>

      <section className="arch-card" aria-labelledby="cm-areas">
        <h2 id="cm-areas" className="arch-section-title">
          <Radar size={18} aria-hidden="true" />
          {t("codeMapAreasTitle")}
        </h2>
        <p className="arch-muted">{t("codeMapAreasHint")}</p>
        <div className="cm-areas">
          <AreaDiagram
            index={index}
            area={area}
            file={file}
            onArea={(next) => {
              setArea(next);
              setFile(null);
            }}
          />
          {area ? (
            <AreaDetail
              index={index}
              area={area}
              onFile={openFile}
              onClose={() => {
                setArea(null);
                setFile(null);
              }}
            />
          ) : (
            <p className="cm-placeholder">{t("codeMapPickArea")}</p>
          )}
        </div>
      </section>

      <FoldersCard graph={graph} onFile={openFile} />

      <section className="arch-card" aria-labelledby="cm-impact">
        <h2
          id="cm-impact"
          className="arch-section-title"
          ref={impactHeading}
          tabIndex={-1}
        >
          <Search size={18} aria-hidden="true" />
          {t("codeMapImpactTitle")}
        </h2>
        <p className="arch-muted">{t("codeMapImpactHint")}</p>
        <FileSearch graph={graph} onPick={selectFile} />
        {file ? (
          <FileImpact
            index={index}
            graph={graph}
            path={file}
            onFile={selectFile}
            onClose={() => setFile(null)}
          />
        ) : null}
      </section>

      <Hotspots graph={graph} onFile={openFile} />

      <LazyCard>
        <CodeChecksCard graph={graph} onFile={openFile} />
      </LazyCard>
    </>
  );
}

/** Areas on a circle; lines show which area uses which. Mirrored in right-to-left. */
function AreaDiagram({
  index,
  area,
  file,
  onArea,
}: {
  index: CodeMapIndex;
  area: CodeMapComponent | null;
  file: string | null;
  onArea: (area: CodeMapComponent | null) => void;
}) {
  const { t, dir } = useAdminCopy();
  const marker = useId().replace(/:/g, "");
  const areas = CODE_MAP_COMPONENTS.filter((c) => filesOf(index, c).length);
  const links = useMemo(() => componentLinks(index), [index]);
  const max = Math.max(1, ...links.map((l) => l.count));
  const W = 640;
  const H = 460;
  const cx = W / 2;
  const cy = H / 2;
  const R = 170;
  const side = dir === "rtl" ? -1 : 1;
  const pos = new Map(
    areas.map((c, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / areas.length;
      return [
        c,
        { x: cx + side * R * Math.cos(angle), y: cy + R * Math.sin(angle) },
      ] as const;
    }),
  );
  const size = (c: CodeMapComponent) =>
    Math.min(34, 13 + Math.sqrt(filesOf(index, c).length) * 2);

  // Highlight sets: for a file, the areas its change reaches; for an area, its neighbours.
  const reached = useMemo(() => {
    if (!file) return null;
    const set = new Set<CodeMapComponent>();
    for (const p of impactOf(index, [file]).keys())
      set.add(index.files.get(p)!.component);
    return set;
  }, [index, file]);

  const linkState = (from: CodeMapComponent, to: CodeMapComponent) => {
    if (file && area) {
      // A change in `area` flows to areas that use it.
      return to === area && reached?.has(from) ? "in" : "dim";
    }
    if (!area) return "";
    if (from === area) return "out";
    if (to === area) return "in";
    return "dim";
  };
  const nodeState = (c: CodeMapComponent) => {
    if (c === area) return "selected";
    if (file) return reached?.has(c) ? "in" : "dim";
    if (!area) return "";
    const uses = links.some((l) => l.from === area && l.to === c);
    const usedBy = links.some((l) => l.from === c && l.to === area);
    if (usedBy) return "in";
    if (uses) return "out";
    return "dim";
  };

  return (
    <figure className="cm-diagram">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-label={t("codeMapDiagramLabel")}
      >
        <defs>
          <marker
            id={marker}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
          </marker>
        </defs>
        {links.map((l) => {
          const a = pos.get(l.from)!;
          const b = pos.get(l.to)!;
          // Curve slightly towards the centre, so A→B and B→A stay apart.
          const mx = (a.x + b.x) / 2 + (cx - (a.x + b.x) / 2) * 0.25;
          const my = (a.y + b.y) / 2 + (cy - (a.y + b.y) / 2) * 0.25;
          const dx = b.x - mx;
          const dy = b.y - my;
          const len = Math.hypot(dx, dy) || 1;
          const r = size(l.to) + 3;
          const ex = b.x - (dx / len) * r;
          const ey = b.y - (dy / len) * r;
          const state = linkState(l.from, l.to);
          return (
            <path
              key={l.from + l.to}
              className={"cm-link" + (state ? " is-" + state : "")}
              d={`M${a.x},${a.y} Q${mx},${my} ${ex},${ey}`}
              strokeWidth={0.8 + (l.count / max) * 4}
              markerEnd={`url(#${marker})`}
            >
              <title>
                {t(AREA_LABELS[l.from])} → {t(AREA_LABELS[l.to])}: {l.count}
              </title>
            </path>
          );
        })}
        {areas.map((c) => {
          const p = pos.get(c)!;
          const state = nodeState(c);
          const label = t(AREA_LABELS[c]);
          const count = filesOf(index, c).length;
          return (
            <g
              key={c}
              className={"cm-node" + (state ? " is-" + state : "")}
              role="button"
              tabIndex={0}
              aria-pressed={c === area}
              aria-label={`${label}: ${t("codeMapFilesCount", { n: String(count) })}`}
              onClick={() => onArea(c === area ? null : c)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onArea(c === area ? null : c);
                }
              }}
            >
              <circle cx={p.x} cy={p.y} r={size(c)} />
              <text x={p.x} y={p.y + 4} className="cm-node-count">
                {count}
              </text>
              <text x={p.x} y={p.y + size(c) + 16} className="cm-node-label">
                {label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="cm-legend">
        <span className="cm-key is-out">{t("codeMapLegendUses")}</span>
        <span className="cm-key is-in">{t("codeMapLegendUsedBy")}</span>
        <span className="cm-key-note">{t("codeMapLegendWidth")}</span>
      </figcaption>
    </figure>
  );
}

function AreaDetail({
  index,
  area,
  onFile,
  onClose,
}: {
  index: CodeMapIndex;
  area: CodeMapComponent;
  onFile: (path: string) => void;
  onClose: () => void;
}) {
  const { t } = useAdminCopy();
  const files = filesOf(index, area);
  const links = componentLinks(index);
  const uses = links.filter((l) => l.from === area);
  const usedBy = links.filter((l) => l.to === area);
  const impact = impactOf(index, files);
  const critical = mostCritical(index, area, 6);
  return (
    <div className="cm-detail" aria-live="polite">
      <div className="cm-detail-head">
        <h3>{t(AREA_LABELS[area])}</h3>
        <button
          type="button"
          className="cm-icon-button"
          onClick={onClose}
          aria-label={t("codeMapClear")}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="arch-muted">
        {t("codeMapFilesCount", { n: String(files.length) })} ·{" "}
        {t("codeMapAreaReach", { n: String(impact.size) })}
      </p>
      <h4>
        <ArrowUpFromLine size={14} aria-hidden="true" />
        {t("codeMapAreaUses")}
      </h4>
      <AreaChips links={uses.map((l) => ({ area: l.to, count: l.count }))} />
      <h4>
        <ArrowDownToLine size={14} aria-hidden="true" />
        {t("codeMapAreaUsedBy")}
      </h4>
      <AreaChips
        links={usedBy.map((l) => ({ area: l.from, count: l.count }))}
      />
      <h4>{t("codeMapCritical")}</h4>
      <ol className="cm-critical">
        {critical.map((c) => (
          <li key={c.path}>
            <button type="button" onClick={() => onFile(c.path)}>
              <bdi dir="ltr">{fileName(c.path)}</bdi>
            </button>
            <span>{t("codeMapReachShort", { n: String(c.impact) })}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function AreaChips({
  links,
}: {
  links: { area: CodeMapComponent; count: number }[];
}) {
  const { t } = useAdminCopy();
  if (!links.length) return <p className="arch-muted">{t("codeMapNone")}</p>;
  return (
    <ul className="cm-chips">
      {links.map((l) => (
        <li key={l.area}>
          {t(AREA_LABELS[l.area])} <span>{l.count}</span>
        </li>
      ))}
    </ul>
  );
}

function FileSearch({
  graph,
  onPick,
}: {
  graph: CodeGraph;
  onPick: (path: string) => void;
}) {
  const { t } = useAdminCopy();
  const id = useId();
  const [text, setText] = useState("");
  const results = searchModules(graph, text, 12);
  return (
    <div className="cm-search">
      <label htmlFor={id}>{t("codeMapSearchLabel")}</label>
      <input
        id={id}
        type="search"
        dir="ltr"
        value={text}
        placeholder={t("codeMapSearchPlaceholder")}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
        spellCheck={false}
      />
      {text.trim() ? (
        results.length ? (
          <ul className="cm-results" aria-label={t("codeMapResults")}>
            {results.map((i) => {
              const m = graph.modules[i]!;
              return (
                <li key={m.path}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(m.path);
                      setText("");
                    }}
                  >
                    <bdi dir="ltr">{shortPath(m.path)}</bdi>
                    <span>
                      {m.route ? (
                        <bdi dir="ltr">{routeLabel(m.route)}</bdi>
                      ) : (
                        t(AREA_LABELS[m.component])
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="arch-muted">{t("codeMapNoResults")}</p>
        )
      ) : null}
    </div>
  );
}

function linkNote(flags: number, t: (k: AdminCopyKey) => string) {
  const notes: string[] = [];
  if (flags & LINK_DYNAMIC) notes.push(t("codeMapOnDemand"));
  if (flags & LINK_TYPE_ONLY) notes.push(t("codeMapTypesOnly"));
  return notes.join(", ");
}

function FileImpact({
  index,
  graph,
  path,
  onFile,
  onClose,
}: {
  index: CodeMapIndex;
  graph: CodeGraph;
  path: string;
  onFile: (path: string) => void;
  onClose: () => void;
}) {
  const { t } = useAdminCopy();
  const typesId = useId();
  const [withTypes, setWithTypes] = useState(true);
  const [grouping, setGrouping] = useState<"component" | "distance">(
    "component",
  );
  const info = index.files.get(path);
  const at = graph.byPath.get(path);
  const walked = useMemo(
    () =>
      at === undefined
        ? new Map<number, number>()
        : graphImpact(graph, at, { includeTypeOnly: withTypes }),
    [graph, at, withTypes],
  );
  if (!info || at === undefined) return null;
  const mod = graph.modules[at]!;
  const pathOf = (i: number) => graph.modules[i]!.path;
  const impact = new Map([...walked].map(([i, d]) => [pathOf(i), d]));
  const groups = groupByComponent(index, impact.keys());
  const distances = byDistance(graph, walked);
  const routes = routesOf(graph, walked.keys());
  const byName = (x: { index: number }, y: { index: number }) =>
    pathOf(x.index) < pathOf(y.index) ? -1 : 1;
  const uses = [...graph.uses[at]!].sort(byName);
  const usedBy = [...graph.usedBy[at]!].sort(byName);
  const note = (from: string, to: string, flags: number) =>
    [graph.edges.get(from + "\n" + to)?.fns?.join(", "), linkNote(flags, t)]
      .filter(Boolean)
      .join(" · ") || undefined;
  const facts: [AdminCopyKey, ReactNode][] = [
    ["codeMapFactKind", t(KIND_KEYS[mod.kind])],
    ["codeMapFactFolder", <bdi dir="ltr">{folderLabel(mod.area)}</bdi>],
    ["codeMapFactComponent", t(AREA_LABELS[info.component])],
    ["codeMapFactLines", mod.lines.toLocaleString("en-US")],
  ];
  const list = (xs: string[] | undefined) => (
    <bdi dir="ltr" className="cm-mono">
      {xs!.join(", ")}
    </bdi>
  );
  if (mod.route)
    facts.push([
      "codeMapFactRoute",
      <bdi dir="ltr" className="cm-mono">
        {routeLabel(mod.route)}
      </bdi>,
    ]);
  if (mod.serverFns) facts.push(["codeMapFactServerFns", list(mod.serverFns)]);
  if (mod.tables) facts.push(["codeMapFactTables", list(mod.tables)]);
  if (mod.rpcs) facts.push(["codeMapFactRpcs", list(mod.rpcs)]);
  if (mod.packages) facts.push(["codeMapFactPackages", list(mod.packages)]);
  const toNode = (e: { index: number; flags: number }): DiagramNode => ({
    key: pathOf(e.index),
    label: shortPath(pathOf(e.index)),
    title: [shortPath(pathOf(e.index)), linkNote(e.flags, t)]
      .filter(Boolean)
      .join(" · "),
    dashed: e.flags !== 0,
  });
  return (
    <div className="cm-file" aria-live="polite">
      <div className="cm-detail-head">
        <h3>
          <bdi dir="ltr">{shortPath(path)}</bdi>
        </h3>
        <button
          type="button"
          className="cm-icon-button"
          onClick={onClose}
          aria-label={t("codeMapClear")}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="arch-muted">
        {t(AREA_LABELS[info.component])} ·{" "}
        {t("codeMapLines", { n: String(info.lines) })}
      </p>
      <dl className="cm-facts">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{t(k)}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className={"cm-verdict" + (impact.size ? " is-risky" : "")}>
        {impact.size
          ? t("codeMapVerdict", {
              n: String(impact.size),
              m: String(groups.length),
            })
          : t("codeMapVerdictNone")}
      </p>
      <FocusDiagram
        label={t("codeMapFocusFile", {
          file: shortPath(path),
          left: usedBy.length,
          right: uses.length,
        })}
        center={fileName(path)}
        left={usedBy.map(toNode)}
        right={uses.map(toNode)}
        onPick={onFile}
        caption={t("codeMapFocusCaption")}
      />
      <div className="cm-columns">
        <div>
          <h4>
            <ArrowUpFromLine size={14} aria-hidden="true" />
            {t("codeMapUses")} ({uses.length})
          </h4>
          <PathList
            paths={uses.map((e) => pathOf(e.index))}
            note={(p) =>
              note(path, p, uses.find((e) => pathOf(e.index) === p)!.flags)
            }
            code
            onFile={onFile}
          />
        </div>
        <div>
          <h4>
            <ArrowDownToLine size={14} aria-hidden="true" />
            {t("codeMapUsedBy")} ({usedBy.length})
          </h4>
          <PathList
            paths={usedBy.map((e) => pathOf(e.index))}
            note={(p) =>
              note(p, path, usedBy.find((e) => pathOf(e.index) === p)!.flags)
            }
            code
            onFile={onFile}
          />
        </div>
      </div>
      <div className="cm-impact-head">
        <h4>
          {t("codeMapImpactAll")} ({impact.size})
        </h4>
        <div className="cm-toolbar">
          <label htmlFor={typesId} className="cm-check-label">
            <input
              id={typesId}
              type="checkbox"
              checked={withTypes}
              onChange={(e) => setWithTypes(e.target.checked)}
            />
            {t("codeMapCountTypes")}
          </label>
          <div
            className="cm-segmented"
            role="group"
            aria-label={t("codeMapGroupBy")}
          >
            <button
              type="button"
              aria-pressed={grouping === "component"}
              onClick={() => setGrouping("component")}
            >
              {t("codeMapGroupComponent")}
            </button>
            <button
              type="button"
              aria-pressed={grouping === "distance"}
              onClick={() => setGrouping("distance")}
            >
              {t("codeMapGroupDistance")}
            </button>
          </div>
        </div>
      </div>
      {routes.length ? (
        <p className="cm-routes">
          <span className="arch-muted">
            {t("codeMapRoutesAffected", { n: routes.length })}
          </span>{" "}
          <bdi dir="ltr" className="cm-mono">
            {routes.join(", ")}
          </bdi>
        </p>
      ) : null}
      {!groups.length ? (
        <p className="arch-muted">{t("codeMapNone")}</p>
      ) : grouping === "component" ? (
        <div className="cm-groups">
          {groups.map((g) => (
            <details key={g.component} open={groups.length <= 3}>
              <summary>
                {t(AREA_LABELS[g.component])} <span>{g.paths.length}</span>
              </summary>
              <PathList
                paths={g.paths}
                note={(p) =>
                  impact.get(p) === 1
                    ? t("codeMapDirect")
                    : t("codeMapVia", { n: String(impact.get(p)) })
                }
                onFile={onFile}
              />
            </details>
          ))}
        </div>
      ) : (
        <div className="cm-groups">
          {distances.map(([d, xs], n) => (
            <details key={d} open={n === 0}>
              <summary>
                {d === 1
                  ? t("codeMapDirectly")
                  : t("codeMapStepsAway", { n: d })}{" "}
                <span>{xs.length}</span>
              </summary>
              <PathList
                paths={xs.map(pathOf)}
                note={(p) => t(AREA_LABELS[index.files.get(p)!.component])}
                onFile={onFile}
              />
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

function PathList({
  paths,
  note,
  code = false,
  onFile,
}: {
  paths: string[];
  /** Extra text after a path; `code` marks function names (shown left-to-right). */
  note: (path: string) => string | undefined;
  code?: boolean;
  onFile: (path: string) => void;
}) {
  const { t } = useAdminCopy();
  if (!paths.length) return <p className="arch-muted">{t("codeMapNone")}</p>;
  return (
    <ul className="cm-paths">
      {paths.map((p) => {
        const extra = note(p);
        return (
          <li key={p}>
            <button type="button" onClick={() => onFile(p)} title={p}>
              <bdi dir="ltr">{p.replace(/^src\//, "")}</bdi>
            </button>
            {extra ? (
              <small>{code ? <bdi dir="ltr">{extra}</bdi> : extra}</small>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Most boxes drawn on each side of a focus diagram; the lists next to it show everything. */
const SIDE_LIMIT = 10;

type DiagramNode = {
  key: string;
  label: string;
  /** Full text for the hover title. */
  title: string;
  /** Line weight (link count); 1 when not weighted. */
  weight?: number;
  /** Dashed line: loaded on demand or types only. */
  dashed?: boolean;
};

const tail = (text: string, max = 30) =>
  text.length <= max ? text : "…" + text.slice(text.length - max + 1);

/**
 * Three columns: what uses the item, the item, what it uses. Uses on the reading end:
 * left-to-right in English, mirrored in Arabic. Decorative for assistive technology: the same
 * facts are in the lists next to it, which are the keyboard route.
 */
function FocusDiagram({
  label,
  center,
  left,
  right,
  onPick,
  caption,
}: {
  label: string;
  center: string;
  left: DiagramNode[];
  right: DiagramNode[];
  onPick: (key: string) => void;
  caption: string;
}) {
  const { t, dir } = useAdminCopy();
  const W = 760;
  const BOX_W = 230;
  const BOX_H = 28;
  const GAP = 8;
  const rtl = dir === "rtl";
  // In Arabic "used by" sits on the right and "uses" on the left.
  const [before, after] = rtl ? [right, left] : [left, right];
  const shown = (xs: DiagramNode[]) => xs.slice(0, SIDE_LIMIT);
  const rows = Math.max(
    shown(before).length + (before.length > SIDE_LIMIT ? 1 : 0),
    shown(after).length + (after.length > SIDE_LIMIT ? 1 : 0),
    1,
  );
  const H = Math.max(rows * (BOX_H + GAP) + 40, 100);
  const cy = H / 2;
  const maxWeight = Math.max(
    1,
    ...left.map((n) => n.weight ?? 1),
    ...right.map((n) => n.weight ?? 1),
  );
  const stroke = (w = 1) => 1 + (3 * w) / maxWeight;
  const column = (xs: DiagramNode[], x: number, side: "left" | "right") => {
    const list = shown(xs);
    const count = list.length + (xs.length > SIDE_LIMIT ? 1 : 0);
    const top = cy - (count * (BOX_H + GAP) - GAP) / 2;
    return (
      <g>
        {list.map((n, i) => {
          const y = top + i * (BOX_H + GAP);
          const mid = y + BOX_H / 2;
          const x1 = side === "left" ? x + BOX_W : x;
          const x2 = side === "left" ? (W - BOX_W) / 2 : (W + BOX_W) / 2;
          const c = (x1 + x2) / 2;
          return (
            <g key={n.key} className="cm-v-hit" onClick={() => onPick(n.key)}>
              <title>{n.title}</title>
              <path
                d={`M${x1},${mid} C${c},${mid} ${c},${cy} ${x2},${cy}`}
                className="cm-focus-line"
                strokeWidth={stroke(n.weight)}
                strokeDasharray={n.dashed ? "4 3" : undefined}
              />
              <rect
                x={x}
                y={y}
                width={BOX_W}
                height={BOX_H}
                rx={6}
                className="cm-focus-box"
              />
              <text x={x + 10} y={mid + 4} className="cm-v-text" fontSize={12}>
                {tail(n.label)}
              </text>
            </g>
          );
        })}
        {xs.length > SIDE_LIMIT && (
          <text
            x={rtl ? x + BOX_W - 10 : x + 10}
            y={top + list.length * (BOX_H + GAP) + BOX_H / 2 + 4}
            className="cm-v-muted"
            fontSize={12}
            direction={rtl ? "rtl" : "ltr"}
          >
            {t("codeMapAndMore", { n: xs.length - SIDE_LIMIT })}
          </text>
        )}
      </g>
    );
  };
  const usedByHead = t("codeMapFocusUsedBy", { n: left.length });
  const usesHead = t("codeMapFocusUses", { n: right.length });
  return (
    <figure className="cm-focus">
      <div className="cm-picture-frame" dir="ltr">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
          <text
            x={BOX_W / 2}
            y={16}
            textAnchor="middle"
            direction={rtl ? "rtl" : "ltr"}
            className="cm-v-muted"
            fontSize={12}
          >
            {rtl ? usesHead : usedByHead}
          </text>
          <text
            x={W - BOX_W / 2}
            y={16}
            textAnchor="middle"
            direction={rtl ? "rtl" : "ltr"}
            className="cm-v-muted"
            fontSize={12}
          >
            {rtl ? usedByHead : usesHead}
          </text>
          {column(before, 0, "left")}
          {column(after, W - BOX_W, "right")}
          <g>
            <title>{center}</title>
            <rect
              x={(W - BOX_W) / 2}
              y={cy - BOX_H / 2 - 4}
              width={BOX_W}
              height={BOX_H + 8}
              rx={8}
              className="cm-focus-center"
            />
            <text
              x={W / 2}
              y={cy + 4}
              textAnchor="middle"
              className="cm-focus-center-text"
              fontSize={12}
            >
              {tail(center, 32)}
            </text>
          </g>
        </svg>
      </div>
      <figcaption className="arch-muted">{caption}</figcaption>
    </figure>
  );
}

/** Folders of src/: which folders a folder relies on and which rely on it. */
function FoldersCard({
  graph,
  onFile,
}: {
  graph: CodeGraph;
  onFile: (path: string) => void;
}) {
  const { t } = useAdminCopy();
  const areas = useMemo(() => areaGraph(graph), [graph]);
  const ordered = useMemo(
    () =>
      [...areas.values()].sort(
        (a, b) =>
          b.modules.length - a.modules.length || (a.area < b.area ? -1 : 1),
      ),
    [areas],
  );
  const [picked, setPicked] = useState(() => ordered[0]?.area ?? ".");
  const selectId = useId();
  const area = areas.get(picked) ?? ordered[0];
  if (!area) return null;
  const node = (l: { area: string; links: number }): DiagramNode => ({
    key: l.area,
    label: folderLabel(l.area),
    title: `${folderLabel(l.area)}: ${l.links}`,
    weight: l.links,
  });
  const linkItems = (xs: { area: string; links: number }[]) =>
    xs.map((l) => ({
      key: l.area,
      text: folderLabel(l.area),
      note: t("codeMapLinksN", { n: l.links }),
      onClick: () => setPicked(l.area),
    }));
  return (
    <section className="arch-card" aria-labelledby="cm-folders">
      <h2 id="cm-folders" className="arch-section-title">
        <FolderTree size={18} aria-hidden="true" />
        {t("codeMapFoldersTitle")}
      </h2>
      <p className="arch-muted">{t("codeMapFoldersHint")}</p>
      <div className="cm-toolbar">
        <div className="cm-field">
          <label htmlFor={selectId}>{t("codeMapFolder")}</label>
          <select
            id={selectId}
            dir="ltr"
            value={area.area}
            onChange={(e) => setPicked(e.target.value)}
          >
            {ordered.map((a) => (
              <option key={a.area} value={a.area}>
                {`${folderLabel(a.area)} (${a.modules.length})`}
              </option>
            ))}
          </select>
        </div>
      </div>
      <FocusDiagram
        label={t("codeMapFocusFolder", {
          folder: folderLabel(area.area),
          left: area.usedBy.length,
          right: area.uses.length,
        })}
        center={folderLabel(area.area)}
        left={area.usedBy.map(node)}
        right={area.uses.map(node)}
        onPick={setPicked}
        caption={t("codeMapFoldersCaption")}
      />
      <div className="cm-columns is-three">
        <LinkList
          title={t("codeMapFolderUsedBy")}
          items={linkItems(area.usedBy)}
        />
        <LinkList title={t("codeMapFolderUses")} items={linkItems(area.uses)} />
        <LinkList
          title={t("codeMapFolderFiles")}
          items={area.modules.map((i) => ({
            key: graph.modules[i]!.path,
            text: fileName(graph.modules[i]!.path),
            onClick: () => onFile(graph.modules[i]!.path),
          }))}
        />
      </div>
    </section>
  );
}

function LinkList({
  title,
  items,
}: {
  title: string;
  items: { key: string; text: string; note?: string; onClick: () => void }[];
}) {
  const { t } = useAdminCopy();
  const headingId = useId();
  return (
    <div>
      <h4 id={headingId}>
        {title} <span className="cm-note">({items.length})</span>
      </h4>
      {items.length === 0 ? (
        <p className="arch-muted">{t("codeMapNone")}</p>
      ) : (
        <ul aria-labelledby={headingId} className="cm-paths is-scroll">
          {items.map((it) => (
            <li key={it.key}>
              <button type="button" onClick={it.onClick} title={it.text}>
                <bdi dir="ltr">{it.text}</bdi>
              </button>
              {it.note ? <small>{it.note}</small> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Files whose change reaches the most other files (codeflow's fragility), and cycles. */
function Hotspots({
  graph,
  onFile,
}: {
  graph: CodeGraph;
  onFile: (path: string) => void;
}) {
  const { t } = useAdminCopy();
  const ranked = useMemo(() => rankByImpact(graph).slice(0, 12), [graph]);
  const cycles = useMemo(() => importCycles(graph), [graph]);
  const pathOf = (i: number) => graph.modules[i]!.path;
  return (
    <section className="arch-card" aria-labelledby="cm-hotspots">
      <h2 id="cm-hotspots" className="arch-section-title">
        <TriangleAlert size={18} aria-hidden="true" />
        {t("codeMapHotspotsTitle")}
      </h2>
      <p className="arch-muted">{t("codeMapHotspotsHint")}</p>
      <div className="cm-table-wrap is-open">
        <table className="cm-table">
          <caption className="cm-sr-only">
            {t("codeMapHotspotsCaption")}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t("codeMapColFile")}</th>
              <th scope="col">{t("codeMapColComponent")}</th>
              <th scope="col" className="is-num">
                {t("codeMapColAffected")}
              </th>
              <th scope="col" className="is-num">
                {t("codeMapColDirect")}
              </th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((r) => (
              <tr key={r.index}>
                <td>
                  <button
                    type="button"
                    className="cm-link-button"
                    onClick={() => onFile(pathOf(r.index))}
                  >
                    <bdi dir="ltr">{shortPath(pathOf(r.index))}</bdi>
                  </button>
                </td>
                <td>{t(AREA_LABELS[graph.modules[r.index]!.component])}</td>
                <td className="is-num">{r.affected}</td>
                <td className="is-num">{r.direct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {cycles.length === 0
          ? t("codeMapNoCycles")
          : t("codeMapCyclesFound", { n: cycles.length })}
      </p>
      {cycles.length > 0 && (
        <ul className="cm-cycles" dir="ltr">
          {cycles.map((c) => (
            <li key={c.join("-")}>
              {c.map((i) => shortPath(pathOf(i))).join(" → ")}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
