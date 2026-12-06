/**
 * Admin Settings → Code map & impact. Loaded lazily from settings.tsx. Shows the areas of the
 * app and how they depend on each other, and for any file what it uses, what uses it, and
 * everything a change to it may reach. The data is diagrams/code-map.json, rebuilt every day
 * from the code by .github/workflows/code-map.yml (codeflow + an import scan), served to
 * admins by getCodeMap.
 */
import { useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ExternalLink,
  GitCommitHorizontal,
  Radar,
  Search,
  Waypoints,
  X,
} from "lucide-react";
import type { AdminCopyKey } from "@/lib/admin-copy";
import { getCodeMap } from "@/lib/code-map.functions";
import {
  CODE_MAP_COMPONENTS,
  componentLinks,
  filesOf,
  groupByComponent,
  impactOf,
  indexCodeMap,
  mostCritical,
  searchFiles,
  type CodeMap,
  type CodeMapComponent,
  type CodeMapEdge,
  type CodeMapIndex,
} from "@/lib/code-map.shared";
import { QueryState, useAdminCopy } from "./ui";
import "./settings-architecture.css";
import "./settings-code-map.css";

const REPO = "https://github.com/E20E-Tools/ea-hub-v2";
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
  const edges = useMemo(
    () => new Map(map.edges.map((e) => [e.from + "\n" + e.to, e])),
    [map],
  );
  const [area, setArea] = useState<CodeMapComponent | null>(null);
  const [file, setFile] = useState<string | null>(null);
  const lines = map.files.reduce((sum, f) => sum + f.lines, 0);

  const selectFile = (path: string | null) => {
    setFile(path);
    if (path) setArea(index.files.get(path)?.component ?? null);
  };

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
          <div>
            <dt>{t("codeMapStatAreas")}</dt>
            <dd>
              {
                CODE_MAP_COMPONENTS.filter((c) => filesOf(index, c).length)
                  .length
              }
            </dd>
          </div>
          <div>
            <dt>{t("codeMapStatFiles")}</dt>
            <dd>{map.files.length}</dd>
          </div>
          <div>
            <dt>{t("codeMapStatEdges")}</dt>
            <dd>{map.edges.length}</dd>
          </div>
          <div>
            <dt>{t("codeMapStatLines")}</dt>
            <dd>{lines.toLocaleString("en-US")}</dd>
          </div>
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
              onFile={selectFile}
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

      <section className="arch-card" aria-labelledby="cm-impact">
        <h2 id="cm-impact" className="arch-section-title">
          <Search size={18} aria-hidden="true" />
          {t("codeMapImpactTitle")}
        </h2>
        <p className="arch-muted">{t("codeMapImpactHint")}</p>
        <FileSearch index={index} onPick={selectFile} />
        {file ? (
          <FileImpact
            index={index}
            edges={edges}
            path={file}
            onFile={selectFile}
            onClose={() => setFile(null)}
          />
        ) : null}
      </section>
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
  index,
  onPick,
}: {
  index: CodeMapIndex;
  onPick: (path: string) => void;
}) {
  const { t } = useAdminCopy();
  const id = useId();
  const [text, setText] = useState("");
  const results = searchFiles(index, text);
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
            {results.map((p) => (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => {
                    onPick(p);
                    setText("");
                  }}
                >
                  <bdi dir="ltr">{p.replace(/^src\//, "")}</bdi>
                  <span>{t(AREA_LABELS[index.files.get(p)!.component])}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="arch-muted">{t("codeMapNoResults")}</p>
        )
      ) : null}
    </div>
  );
}

function FileImpact({
  index,
  edges,
  path,
  onFile,
  onClose,
}: {
  index: CodeMapIndex;
  edges: Map<string, CodeMapEdge>;
  path: string;
  onFile: (path: string) => void;
  onClose: () => void;
}) {
  const { t } = useAdminCopy();
  const info = index.files.get(path);
  const uses = [...(index.uses.get(path) ?? [])].sort();
  const usedBy = [...(index.usedBy.get(path) ?? [])].sort();
  const impact = impactOf(index, [path]);
  const groups = groupByComponent(index, impact.keys());
  if (!info) return null;
  const fns = (from: string, to: string) => edges.get(from + "\n" + to)?.fns;
  return (
    <div className="cm-file" aria-live="polite">
      <div className="cm-detail-head">
        <h3>
          <bdi dir="ltr">{path.replace(/^src\//, "")}</bdi>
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
      <p className={"cm-verdict" + (impact.size ? " is-risky" : "")}>
        {impact.size
          ? t("codeMapVerdict", {
              n: String(impact.size),
              m: String(groups.length),
            })
          : t("codeMapVerdictNone")}
      </p>
      <div className="cm-columns">
        <div>
          <h4>
            <ArrowUpFromLine size={14} aria-hidden="true" />
            {t("codeMapUses")} ({uses.length})
          </h4>
          <PathList
            paths={uses}
            note={(p) => fns(path, p)?.join(", ")}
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
            paths={usedBy}
            note={(p) => fns(p, path)?.join(", ")}
            code
            onFile={onFile}
          />
        </div>
      </div>
      <h4>
        {t("codeMapImpactAll")} ({impact.size})
      </h4>
      {groups.length ? (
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
        <p className="arch-muted">{t("codeMapNone")}</p>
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
