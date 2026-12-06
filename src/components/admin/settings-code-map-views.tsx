/**
 * Admin Settings → Code map & impact → Views and Checks (codeflow's view menu and issue
 * list, as in the Radar component map). Loaded as its own chunk after the map arrives.
 * Every picture is decorative for assistive technology: the same facts are in the table
 * under it, which is also the keyboard route; clicking a shape is a mouse shortcut. Matrix
 * and Tree are plain HTML and are their own text version. Pictures stay left-to-right in
 * Arabic (paths and code read left-to-right); the text around them follows the language.
 */
import { useId, useMemo, useState, type ReactNode } from "react";
import { ClipboardCheck, LayoutGrid } from "lucide-react";
import type { AdminCopyKey } from "@/lib/admin-copy";
import { folderLabel, routeLabel, type CodeGraph } from "@/lib/code-map-graph";
import type { CodeMapKind } from "@/lib/code-map.shared";
import {
  KIND_ORDER,
  VIEW_IDS,
  circlePoints,
  codeChecks,
  colorScale,
  flowLayout,
  folderLinks,
  folderMatrix,
  folderTree,
  folders,
  forceLayout,
  groupKey,
  isViewId,
  kindLayers,
  topFolder,
  treemapLayout,
  type ColorBy,
  type FolderInfo,
  type FolderLink,
  type FolderNode,
  type ViewId,
} from "@/lib/code-map-views";
import { useAdminCopy } from "./ui";

const W = 900;
const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const shortPath = (path: string) => path.replace(/^src\//, "");
const clip = (text: string, chars: number) =>
  chars < 2
    ? ""
    : text.length <= chars
      ? text
      : text.slice(0, Math.max(1, chars - 1)) + "…";
const areaName = (area: string) => (area === "." ? "src/" : area);
const OTHER = "Other folders";

const KIND_KEYS: Record<CodeMapKind, AdminCopyKey> = {
  route: "codeMapKind_route",
  component: "codeMapKind_component",
  hook: "codeMapKind_hook",
  "server-functions": "codeMapKind_serverFunctions",
  server: "codeMapKind_server",
  integration: "codeMapKind_integration",
  module: "codeMapKind_module",
};

const VIEW_KEYS: Record<ViewId, [AdminCopyKey, AdminCopyKey]> = {
  graph: ["codeMapView_graph", "codeMapViewHint_graph"],
  treemap: ["codeMapView_treemap", "codeMapViewHint_treemap"],
  matrix: ["codeMapView_matrix", "codeMapViewHint_matrix"],
  tree: ["codeMapView_tree", "codeMapViewHint_tree"],
  flow: ["codeMapView_flow", "codeMapViewHint_flow"],
  cluster: ["codeMapView_cluster", "codeMapViewHint_cluster"],
  bundle: ["codeMapView_bundle", "codeMapViewHint_bundle"],
  layers: ["codeMapView_layers", "codeMapViewHint_layers"],
};

/**
 * Layouts are worked out once per map and kept while the page is open, so switching views
 * or returning to one does not redo them (the map only changes with a new deploy).
 */
const layoutCache = new WeakMap<CodeGraph, Map<string, unknown>>();
function cached<T>(g: CodeGraph, key: string, make: () => T): T {
  let m = layoutCache.get(g);
  if (!m) layoutCache.set(g, (m = new Map()));
  if (!m.has(key)) m.set(key, make());
  return m.get(key) as T;
}

/** A native disclosure whose content is only rendered while it is open. */
function Disclosure({
  summary,
  className,
  initialOpen = false,
  children,
}: {
  summary: ReactNode;
  className?: string;
  initialOpen?: boolean;
  children: () => ReactNode;
}) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <details
      open={open}
      className={className}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>{summary}</summary>
      {open && children()}
    </details>
  );
}

type ViewProps = {
  g: CodeGraph;
  colorBy: ColorBy;
  colors: Map<string, string>;
  focus: string | null;
  setFocus: (area: string | null) => void;
  onFile: (path: string) => void;
};

/** Colour of a folder: its top-level folder, or the kind most of its files have. */
function folderColor(
  g: CodeGraph,
  f: FolderInfo,
  by: ColorBy,
  colors: Map<string, string>,
) {
  if (by === "folder") return colors.get(topFolder(f.area)) ?? "#64748b";
  const n = new Map<string, number>();
  for (const i of f.files)
    n.set(g.modules[i]!.kind, (n.get(g.modules[i]!.kind) ?? 0) + 1);
  const top =
    [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ??
    "module";
  return colors.get(top) ?? "#64748b";
}

/** Picture (wider screens) plus its text version in a disclosure. */
function Picture({
  label,
  height,
  children,
  text,
}: {
  label: string;
  height: number;
  children: ReactNode;
  /** The same facts as a table; built only when the disclosure is opened. */
  text: () => ReactNode;
}) {
  const { t } = useAdminCopy();
  return (
    <div className="cm-picture">
      <div className="cm-picture-frame" dir="ltr">
        <svg
          viewBox={`0 0 ${W} ${height}`}
          aria-hidden="true"
          data-code-map-picture={label}
        >
          {children}
        </svg>
      </div>
      <p className="arch-muted cm-narrow-note">{t("codeMapNeedsWide")}</p>
      <Disclosure className="cm-disclosure" summary={t("codeMapAsTable")}>
        {() => (
          <div
            className="cm-table-wrap"
            tabIndex={0}
            role="region"
            aria-label={t("codeMapAsTable")}
          >
            {text()}
          </div>
        )}
      </Disclosure>
    </div>
  );
}

function SimpleTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <table className="cm-table">
      <caption className="cm-sr-only">{caption}</caption>
      <thead>
        <tr>
          {head.map((h, n) => (
            <th
              key={h + n}
              scope="col"
              className={
                typeof rows[0]?.[n] === "number" ? "is-num" : undefined
              }
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, n) => (
          <tr key={n}>
            {r.map((c, j) =>
              typeof c === "number" ? (
                <td key={j} className="is-num">
                  {c.toLocaleString("en-US")}
                </td>
              ) : (
                <td key={j}>
                  <bdi dir="ltr">{c}</bdi>
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** One row per file, with a button that opens its change impact (like a click in the picture). */
function FilesTable({
  g,
  caption,
  files,
  onFile,
}: {
  g: CodeGraph;
  caption: string;
  files: number[];
  onFile: (path: string) => void;
}) {
  const { t } = useAdminCopy();
  return (
    <table className="cm-table">
      <caption className="cm-sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{t("codeMapColFile")}</th>
          <th scope="col">{t("codeMapFactKind")}</th>
          <th scope="col" className="is-num">
            {t("codeMapColLines")}
          </th>
          <th scope="col">
            <span className="cm-sr-only">{t("codeMapOpenFile")}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {files.map((i) => {
          const m = g.modules[i]!;
          return (
            <tr key={i}>
              <th scope="row">
                <bdi dir="ltr">{shortPath(m.path)}</bdi>
              </th>
              <td>{t(KIND_KEYS[m.kind])}</td>
              <td className="is-num">{m.lines.toLocaleString("en-US")}</td>
              <td>
                <button
                  type="button"
                  className="cm-link-button"
                  aria-label={t("codeMapOpenFileOf", {
                    file: shortPath(m.path),
                  })}
                  onClick={() => onFile(m.path)}
                >
                  {t("codeMapOpenFile")}
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Small colour square before a label, matching the colour key. */
const Swatch = ({ colour }: { colour: string }) => (
  <span
    className="cm-swatch"
    aria-hidden="true"
    style={{ backgroundColor: colour }}
  />
);

const linkRows = (links: FolderLink[]) =>
  links.map((l) => [folderLabel(l.from), folderLabel(l.to), l.links]);

/* --------------------------------------------------------------------- Graph */

function GraphView({ g, colorBy, colors, focus, setFocus }: ViewProps) {
  const { t } = useAdminCopy();
  const H = 600;
  const fs = cached(g, "folders", () => folders(g));
  const links = cached(g, "links", () => folderLinks(g));
  const pts = cached(g, "graph", () => {
    const pos = new Map(fs.map((f, n) => [f.area, n]));
    return forceLayout(
      fs.length,
      links.map((l) => ({
        a: pos.get(l.from)!,
        b: pos.get(l.to)!,
        weight: l.links,
      })),
      W,
      H,
    );
  });
  const pos = new Map(fs.map((f, n) => [f.area, n]));
  const max = Math.max(1, ...links.map((l) => l.links));
  const on = (l: FolderLink) => !focus || l.from === focus || l.to === focus;
  return (
    <Picture
      label="graph"
      height={H}
      text={() => (
        <SimpleTable
          caption={t("codeMapCapLinks")}
          head={[
            t("codeMapColFrom"),
            t("codeMapColTo"),
            t("codeMapColImports"),
          ]}
          rows={linkRows(links)}
        />
      )}
    >
      {links.map((l) => {
        const a = pts[pos.get(l.from)!]!;
        const b = pts[pos.get(l.to)!]!;
        return (
          <line
            key={`${l.from}>${l.to}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            strokeWidth={0.6 + (3 * l.links) / max}
            className={on(l) ? "cm-v-link" : "cm-v-link is-faint"}
          >
            <title>{`${folderLabel(l.from)} → ${folderLabel(l.to)}: ${l.links}`}</title>
          </line>
        );
      })}
      {fs.map((f, n) => {
        const p = pts[n]!;
        const r = 5 + Math.sqrt(f.files.length) * 2.4;
        const dim =
          focus &&
          focus !== f.area &&
          !links.some((l) => on(l) && (l.from === f.area || l.to === f.area));
        return (
          <g
            key={f.area}
            className="cm-v-hit"
            opacity={dim ? 0.25 : 1}
            onClick={() => setFocus(focus === f.area ? null : f.area)}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={r}
              fill={folderColor(g, f, colorBy, colors)}
              className="cm-v-ring"
              strokeWidth={focus === f.area ? 3 : 1}
            />
            <text
              x={p.x}
              y={p.y + r + 11}
              textAnchor="middle"
              fontSize={10}
              className="cm-v-text"
            >
              {areaName(f.area)}
            </text>
            <title>{`${folderLabel(f.area)}: ${f.files.length}`}</title>
          </g>
        );
      })}
    </Picture>
  );
}

/* --------------------------------------------------------------------- Treemap */

function TreemapView({ g, colorBy, colors, onFile }: ViewProps) {
  const { t } = useAdminCopy();
  const H = 620;
  const layout = cached(g, "treemap", () => treemapLayout(g, W, H));
  const fs = cached(g, "folders", () => folders(g));
  return (
    <Picture
      label="treemap"
      height={H}
      text={() => (
        <>
          <SimpleTable
            caption={t("codeMapCapSize")}
            head={[
              t("codeMapColFolder"),
              t("codeMapColFiles"),
              t("codeMapColLines"),
              t("codeMapColLargest"),
            ]}
            rows={[...fs]
              .sort((a, b) => b.lines - a.lines)
              .map((f) => [
                folderLabel(f.area),
                f.files.length,
                f.lines,
                f.files[0] === undefined
                  ? ""
                  : fileName(g.modules[f.files[0]]!.path),
              ])}
          />
          <FilesTable
            g={g}
            caption={t("codeMapCapFiles")}
            files={g.modules
              .map((_, i) => i)
              .sort(
                (a, b) =>
                  g.modules[b]!.lines - g.modules[a]!.lines ||
                  (g.modules[a]!.path < g.modules[b]!.path ? -1 : 1),
              )}
            onFile={onFile}
          />
        </>
      )}
    >
      {layout.map((f) => (
        <g key={f.area}>
          <rect
            x={f.rect.x}
            y={f.rect.y}
            width={f.rect.w}
            height={f.rect.h}
            className="cm-v-box"
            strokeWidth={2}
          />
          {f.rect.h > 30 && f.rect.w > 40 && (
            <text
              x={f.rect.x + 4}
              y={f.rect.y + 11}
              fontSize={10}
              className="cm-v-text is-strong"
            >
              {clip(areaName(f.area), Math.floor(f.rect.w / 6))}
            </text>
          )}
          {f.files.map(({ index, rect }) => {
            const m = g.modules[index]!;
            return (
              <g
                key={index}
                className="cm-v-hit"
                onClick={() => onFile(m.path)}
              >
                <rect
                  x={rect.x}
                  y={rect.y}
                  width={Math.max(0, rect.w - 1)}
                  height={Math.max(0, rect.h - 1)}
                  fill={colors.get(groupKey(g, index, colorBy)) ?? "#64748b"}
                  fillOpacity={0.75}
                />
                {rect.w > 50 && rect.h > 14 && (
                  <text
                    x={rect.x + 3}
                    y={rect.y + 11}
                    fontSize={9}
                    className="cm-v-on-colour"
                  >
                    {clip(fileName(m.path), Math.floor(rect.w / 5.4))}
                  </text>
                )}
                <title>{`${shortPath(m.path)}: ${t("codeMapLines", { n: m.lines })}`}</title>
              </g>
            );
          })}
        </g>
      ))}
    </Picture>
  );
}

/* --------------------------------------------------------------------- Matrix */

function MatrixView({ g, colorBy, colors, focus, setFocus }: ViewProps) {
  const { t } = useAdminCopy();
  const mx = cached(g, "matrix", () => folderMatrix(g));
  const byArea = cached(
    g,
    "folderByArea",
    () => new Map(folders(g).map((f) => [f.area, f])),
  );
  const colour = (area: string) => {
    const f = byArea.get(area);
    return f ? folderColor(g, f, colorBy, colors) : "#94a3b8";
  };
  return (
    <div className="cm-stack">
      <p className="arch-muted">{t("codeMapMatrixHint")}</p>
      <div
        role="region"
        aria-label={t("codeMapMatrixLabel")}
        tabIndex={0}
        className="cm-matrix-wrap"
        dir="ltr"
      >
        <table className="cm-matrix">
          <caption className="cm-sr-only">{t("codeMapMatrixCaption")}</caption>
          <thead>
            <tr>
              <th scope="col" className="cm-matrix-corner">
                {t("codeMapColFromTo")}
              </th>
              {mx.areas.map((a) => (
                <th key={a} scope="col" className="cm-matrix-col">
                  <span>{areaName(a)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mx.areas.map((row, r) => (
              <tr key={row} className={focus === row ? "is-focus" : undefined}>
                <th scope="row" className="cm-matrix-row">
                  <button
                    type="button"
                    aria-pressed={focus === row}
                    onClick={() => setFocus(focus === row ? null : row)}
                  >
                    <Swatch colour={colour(row)} />
                    {areaName(row)}
                  </button>
                </th>
                {mx.counts[r]!.map((v, c) => {
                  const alpha =
                    v === 0
                      ? 0
                      : 0.15 + 0.85 * Math.min(1, v / Math.max(1, mx.max));
                  return (
                    <td
                      key={c}
                      className={
                        (r === c ? "is-self" : "") +
                        (r !== c && alpha > 0.55 ? " is-strong" : "")
                      }
                      style={
                        r === c || v === 0
                          ? undefined
                          : {
                              backgroundColor: `color-mix(in srgb, var(--console-accent) ${Math.round(alpha * 100)}%, transparent)`,
                            }
                      }
                    >
                      {v || ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- Tree */

function Branch({
  g,
  node,
  depth,
  onFile,
  colour,
}: {
  g: CodeGraph;
  node: FolderNode;
  depth: number;
  onFile: (path: string) => void;
  colour: (index: number) => string;
}) {
  const { t } = useAdminCopy();
  return (
    <Disclosure
      initialOpen={depth === 0}
      className="cm-branch"
      summary={
        <>
          <bdi dir="ltr" className="cm-mono is-strong">
            {depth === 0 ? "src/" : `${node.name}/`}
          </bdi>
          <span className="cm-note">
            {t("codeMapTreeCount", {
              n: node.count,
              lines: node.lines.toLocaleString("en-US"),
            })}
          </span>
        </>
      }
    >
      {() => (
        <div className="cm-branch-body">
          {node.folders.map((f) => (
            <Branch
              key={f.path}
              g={g}
              node={f}
              depth={depth + 1}
              onFile={onFile}
              colour={colour}
            />
          ))}
          {node.files.length > 0 && (
            <ul className="cm-tree-files">
              {node.files.map((i) => {
                const m = g.modules[i]!;
                return (
                  <li key={i}>
                    <Swatch colour={colour(i)} />
                    <button
                      type="button"
                      className="cm-link-button"
                      onClick={() => onFile(m.path)}
                    >
                      <bdi dir="ltr">{fileName(m.path)}</bdi>
                    </button>
                    <span className="cm-note">
                      {t(KIND_KEYS[m.kind])},{" "}
                      {t("codeMapLines", { n: m.lines })}
                      {m.route ? (
                        <>
                          {" · "}
                          <bdi dir="ltr">{routeLabel(m.route)}</bdi>
                        </>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </Disclosure>
  );
}

function TreeView({ g, colorBy, colors, onFile }: ViewProps) {
  const { t } = useAdminCopy();
  const tree = cached(g, "tree", () => folderTree(g));
  const colour = (i: number) =>
    colors.get(groupKey(g, i, colorBy)) ?? "#64748b";
  return (
    <div
      className="cm-tree"
      tabIndex={0}
      data-code-map-tree
      role="region"
      aria-label={t("codeMapTreeLabel")}
    >
      <Branch g={g} node={tree} depth={0} onFile={onFile} colour={colour} />
    </div>
  );
}

/* --------------------------------------------------------------------- Flow */

function FlowView({ g, colors, colorBy }: ViewProps) {
  const { t } = useAdminCopy();
  const H = 560;
  const links = cached(g, "links", () => folderLinks(g));
  const flow = cached(g, "flow", () => flowLayout(links, H - 40));
  const fs = cached(
    g,
    "folderByArea",
    () => new Map(folders(g).map((f) => [f.area, f])),
  );
  const color = (key: string) => {
    const f = fs.get(key);
    return f ? folderColor(g, f, colorBy, colors) : "#94a3b8";
  };
  const X0 = 230;
  const X1 = W - 230;
  const BAR = 12;
  const label = (k: string) =>
    k === OTHER ? t("codeMapOtherFolders") : areaName(k);
  return (
    <Picture
      label="flow"
      height={H}
      text={() => (
        <SimpleTable
          caption={t("codeMapCapFlow")}
          head={[
            t("codeMapColImporting"),
            t("codeMapColImported"),
            t("codeMapColImports"),
          ]}
          rows={flow.links.map((l) => [label(l.from), label(l.to), l.links])}
        />
      )}
    >
      <g transform="translate(0 20)">
        {flow.links.map((l) => (
          <path
            key={`${l.from}>${l.to}`}
            d={`M${X0 + BAR},${l.y0} C${W / 2},${l.y0} ${W / 2},${l.y1} ${X1},${l.y1}`}
            fill="none"
            stroke={color(l.from)}
            strokeOpacity={0.35}
            // Exactly its share: a wider stroke would overlap the next band. Hair-thin bands
            // keep their tooltip, and the table lists every count.
            strokeWidth={l.w}
          >
            <title>{`${label(l.from)} → ${label(l.to)}: ${l.links}`}</title>
          </path>
        ))}
        {flow.left.map((n) => (
          <g key={`l-${n.key}`}>
            <rect
              x={X0}
              y={n.y}
              width={BAR}
              height={Math.max(1, n.h)}
              fill={color(n.key)}
            />
            <text
              x={X0 - 6}
              y={n.y + n.h / 2 + 3}
              textAnchor="end"
              fontSize={11}
              className="cm-v-text"
            >
              {`${clip(label(n.key), 30)} (${n.value})`}
            </text>
          </g>
        ))}
        {flow.right.map((n) => (
          <g key={`r-${n.key}`}>
            <rect
              x={X1}
              y={n.y}
              width={BAR}
              height={Math.max(1, n.h)}
              fill={color(n.key)}
            />
            <text
              x={X1 + BAR + 6}
              y={n.y + n.h / 2 + 3}
              fontSize={11}
              className="cm-v-text"
            >
              {`${clip(label(n.key), 30)} (${n.value})`}
            </text>
          </g>
        ))}
      </g>
    </Picture>
  );
}

/* --------------------------------------------------------------------- Cluster */

function ClusterView({ g, colorBy, colors, onFile }: ViewProps) {
  const { t } = useAdminCopy();
  const fs = cached(g, "folders", () => folders(g));
  const COLS = 6;
  const BW = W / COLS;
  const BH = 130;
  const H = Math.ceil(fs.length / COLS) * BH;
  return (
    <Picture
      label="cluster"
      height={H}
      text={() => (
        <>
          <SimpleTable
            caption={t("codeMapCapCluster")}
            head={[
              t("codeMapColFolder"),
              ...KIND_ORDER.map((k) => t(KIND_KEYS[k])),
            ]}
            rows={fs.map((f) => [
              folderLabel(f.area),
              ...KIND_ORDER.map(
                (k) => f.files.filter((i) => g.modules[i]!.kind === k).length,
              ),
            ])}
          />
          <FilesTable
            g={g}
            caption={t("codeMapCapFiles")}
            files={fs.flatMap((f) => f.files)}
            onFile={onFile}
          />
        </>
      )}
    >
      {fs.map((f, n) => {
        const x = (n % COLS) * BW + 4;
        const y = Math.floor(n / COLS) * BH + 4;
        const w = BW - 8;
        const h = BH - 8;
        const inner = { w: w - 12, h: h - 26 };
        // The column count whose cell, limited by both width and the rows it needs, is
        // largest: every row then fits inside the panel. Sparse folders keep the size cap.
        const n0 = Math.max(1, f.files.length);
        let per = 1;
        let cell = 0;
        for (let c = 1; c <= n0; c++) {
          const size = Math.min(inner.w / c, inner.h / Math.ceil(n0 / c));
          if (size > cell) {
            cell = size;
            per = c;
          }
        }
        cell = Math.min(18, cell);
        return (
          <g key={f.area}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={8}
              className="cm-v-panel"
            />
            <text
              x={x + 6}
              y={y + 14}
              fontSize={10}
              className="cm-v-text is-strong"
            >
              {clip(areaName(f.area), Math.floor(w / 6))}
            </text>
            {f.files.map((i, j) => {
              const m = g.modules[i]!;
              const r = Math.max(
                1.5,
                Math.min(cell / 2 - 0.5, 1.5 + Math.sqrt(m.lines) / 6),
              );
              return (
                <circle
                  key={i}
                  cx={x + 6 + (j % per) * cell + cell / 2}
                  cy={y + 22 + Math.floor(j / per) * cell + cell / 2}
                  r={r}
                  fill={colors.get(groupKey(g, i, colorBy)) ?? "#64748b"}
                  className="cm-v-hit"
                  onClick={() => onFile(m.path)}
                >
                  <title>{`${shortPath(m.path)} (${t(KIND_KEYS[m.kind])}, ${t("codeMapLines", { n: m.lines })})`}</title>
                </circle>
              );
            })}
          </g>
        );
      })}
    </Picture>
  );
}

/* --------------------------------------------------------------------- Bundle */

function BundleView({ g, colorBy, colors, focus, setFocus }: ViewProps) {
  const { t } = useAdminCopy();
  const H = 780;
  const fs = cached(g, "folders", () => folders(g));
  const links = cached(g, "links", () => folderLinks(g));
  const cx = W / 2;
  const cy = H / 2;
  const R = 230;
  const pts = circlePoints(fs.length, cx, cy, R);
  const pos = new Map(fs.map((f, n) => [f.area, n]));
  const max = Math.max(1, ...links.map((l) => l.links));
  const ordered = [...links].reverse(); // heaviest drawn last, on top
  return (
    <Picture
      label="bundle"
      height={H}
      text={() => (
        <SimpleTable
          caption={t("codeMapCapLinks")}
          head={[
            t("codeMapColFrom"),
            t("codeMapColTo"),
            t("codeMapColImports"),
          ]}
          rows={linkRows(links)}
        />
      )}
    >
      {ordered.map((l) => {
        const a = pts[pos.get(l.from)!]!;
        const b = pts[pos.get(l.to)!]!;
        const on = !focus || l.from === focus || l.to === focus;
        const f = fs[pos.get(l.from)!]!;
        // Pull the curve towards the centre: the closer the ends, the shallower the curve.
        const mx = cx + ((a.x + b.x) / 2 - cx) * 0.25;
        const my = cy + ((a.y + b.y) / 2 - cy) * 0.25;
        return (
          <path
            key={`${l.from}>${l.to}`}
            d={`M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`}
            fill="none"
            stroke={folderColor(g, f, colorBy, colors)}
            strokeOpacity={on ? (focus ? 0.8 : 0.35) : 0.05}
            strokeWidth={0.5 + (3 * l.links) / max}
          >
            <title>{`${folderLabel(l.from)} → ${folderLabel(l.to)}: ${l.links}`}</title>
          </path>
        );
      })}
      {fs.map((f, n) => {
        const p = pts[n]!;
        const deg = (p.angle * 180) / Math.PI;
        const flip = deg > 90 && deg < 270;
        const lx = cx + (R + 10) * Math.cos(p.angle);
        const ly = cy + (R + 10) * Math.sin(p.angle);
        return (
          <g
            key={f.area}
            className="cm-v-hit"
            onClick={() => setFocus(focus === f.area ? null : f.area)}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={focus === f.area ? 6 : 4}
              fill={folderColor(g, f, colorBy, colors)}
            />
            <text
              x={lx}
              y={ly}
              dy="0.32em"
              textAnchor={flip ? "end" : "start"}
              transform={`rotate(${flip ? deg - 180 : deg} ${lx} ${ly})`}
              fontSize={10}
              className={"cm-v-text" + (focus === f.area ? " is-strong" : "")}
            >
              {areaName(f.area)}
            </text>
            <title>{`${folderLabel(f.area)}: ${f.files.length}`}</title>
          </g>
        );
      })}
    </Picture>
  );
}

/* --------------------------------------------------------------------- Layers */

function LayersView({ g, colors }: ViewProps) {
  const { t, dir } = useAdminCopy();
  const rtl = dir === "rtl";
  const { layers, counts } = cached(g, "layers", () => kindLayers(g));
  const BOX_H = 54;
  const GAP = 22;
  const H = layers.length * (BOX_H + GAP) + 10;
  const X = 40;
  const BW = 300;
  const ymid = (n: number) => 10 + n * (BOX_H + GAP) + BOX_H / 2;
  const max = Math.max(
    1,
    ...counts.flatMap((r, a) => r.filter((_, b) => a !== b)),
  );
  const arcs = counts.flatMap((row, a) =>
    row.map((v, b) => ({ a, b, v })).filter((x) => x.a !== x.b && x.v > 0),
  );
  const label = (k: CodeMapKind) => t(KIND_KEYS[k]);
  return (
    <div className="cm-stack">
      <Picture
        label="layers"
        height={H}
        text={() => (
          <SimpleTable
            caption={t("codeMapCapLayers")}
            head={[t("codeMapColFromTo"), ...KIND_ORDER.map(label)]}
            rows={KIND_ORDER.map((k, r) => [label(k), ...counts[r]!])}
          />
        )}
      >
        {arcs.map(({ a, b, v }) => {
          const y0 = ymid(a);
          const y1 = ymid(b);
          const down = a < b;
          const x = X + BW;
          const bend = x + 30 + Math.abs(a - b) * 70 + (down ? 0 : 20);
          return (
            <path
              key={`${a}-${b}`}
              d={`M${x},${y0 + (down ? 6 : -6)} C${bend},${y0} ${bend},${y1} ${x},${y1 + (down ? -6 : 6)}`}
              fill="none"
              stroke={down ? "#3b82f6" : "#ef4444"}
              strokeDasharray={down ? undefined : "5 4"}
              strokeOpacity={0.6}
              strokeWidth={0.8 + (5 * v) / max}
            >
              <title>{`${label(KIND_ORDER[a]!)} → ${label(KIND_ORDER[b]!)}: ${v}`}</title>
            </path>
          );
        })}
        {layers.map((l, n) => (
          <g key={l.kind}>
            <rect
              x={X}
              y={10 + n * (BOX_H + GAP)}
              width={BW}
              height={BOX_H}
              rx={8}
              className="cm-v-layer"
              stroke={colors.get(l.kind) ?? "#64748b"}
              strokeWidth={2}
            />
            <text
              x={rtl ? X + BW - 12 : X + 12}
              direction={rtl ? "rtl" : "ltr"}
              y={10 + n * (BOX_H + GAP) + 22}
              fontSize={13}
              className="cm-v-text is-strong"
            >
              {label(l.kind)}
            </text>
            <text
              x={rtl ? X + BW - 12 : X + 12}
              direction={rtl ? "rtl" : "ltr"}
              y={10 + n * (BOX_H + GAP) + 40}
              fontSize={11}
              className="cm-v-muted"
            >
              {t("codeMapLayerCount", {
                n: l.files.length,
                lines: l.lines.toLocaleString("en-US"),
              })}
            </text>
          </g>
        ))}
      </Picture>
      <p className="arch-muted">{t("codeMapLayersNote")}</p>
    </div>
  );
}

const RENDER: Record<ViewId, (p: ViewProps) => ReactNode> = {
  graph: GraphView,
  treemap: TreemapView,
  matrix: MatrixView,
  tree: TreeView,
  flow: FlowView,
  cluster: ClusterView,
  bundle: BundleView,
  layers: LayersView,
};
/** Views whose colours can follow folder or kind. Layers are kinds, so always coloured by kind. */
const COLOURED: ViewId[] = [
  "graph",
  "treemap",
  "matrix",
  "tree",
  "flow",
  "cluster",
  "bundle",
];

export function CodeMapViewsCard({
  graph,
  onFile,
}: {
  graph: CodeGraph;
  onFile: (path: string) => void;
}) {
  const { t } = useAdminCopy();
  const [view, setView] = useState<ViewId>("graph");
  const [colorBy, setColorBy] = useState<ColorBy>("folder");
  const [focus, setFocus] = useState<string | null>(null);
  const viewId = useId();
  const colorId = useId();
  const by: ColorBy = view === "layers" ? "kind" : colorBy;
  const colors = useMemo(() => colorScale(graph, by), [graph, by]);
  const coloured = COLOURED.includes(view) || view === "layers";
  const View = RENDER[view];
  const keyLabel = (k: string) =>
    by === "kind" ? t(KIND_KEYS[k as CodeMapKind]) : folderLabel(k);
  return (
    <section className="arch-card cm-views" aria-labelledby="cm-views-title">
      <h2 id="cm-views-title" className="arch-section-title">
        <LayoutGrid size={18} aria-hidden="true" />
        {t("codeMapViewsTitle")}
      </h2>
      <p className="arch-muted">{t("codeMapViewsHint")}</p>
      <div className="cm-toolbar">
        <div className="cm-field">
          <label htmlFor={viewId}>{t("codeMapViewLabel")}</label>
          <select
            id={viewId}
            value={view}
            data-code-map-view
            onChange={(e) => {
              if (isViewId(e.target.value)) setView(e.target.value);
            }}
          >
            {VIEW_IDS.map((v) => (
              <option key={v} value={v}>
                {t(VIEW_KEYS[v][0])}
              </option>
            ))}
          </select>
        </div>
        {COLOURED.includes(view) && (
          <div className="cm-field">
            <label htmlFor={colorId}>{t("codeMapColorBy")}</label>
            <select
              id={colorId}
              value={colorBy}
              onChange={(e) =>
                setColorBy(e.target.value === "kind" ? "kind" : "folder")
              }
            >
              <option value="folder">{t("codeMapColorFolder")}</option>
              <option value="kind">{t("codeMapColorKind")}</option>
            </select>
          </div>
        )}
        {view === "layers" && (
          <p className="arch-muted">{t("codeMapLayersByKind")}</p>
        )}
        {focus && (
          <button
            type="button"
            className="cm-button"
            onClick={() => setFocus(null)}
          >
            {t("codeMapClearHighlight", { folder: areaName(focus) })}
          </button>
        )}
      </div>
      <p className="arch-muted">{t(VIEW_KEYS[view][1])}</p>
      {coloured && (
        <ul className="cm-colour-key" aria-label={t("codeMapColorKey")}>
          {[...colors].map(([k, c]) => (
            <li key={k}>
              <span aria-hidden="true" style={{ backgroundColor: c }} />
              <bdi dir={by === "kind" ? undefined : "ltr"}>{keyLabel(k)}</bdi>
            </li>
          ))}
        </ul>
      )}
      <View
        g={graph}
        colorBy={by}
        colors={colors}
        focus={focus}
        setFocus={setFocus}
        onFile={onFile}
      />
    </section>
  );
}

/* --------------------------------------------------------------------- Checks */

const SHOW = 40;

export function CodeChecksCard({
  graph,
  onFile,
}: {
  graph: CodeGraph;
  onFile: (path: string) => void;
}) {
  const { t } = useAdminCopy();
  const checks = cached(graph, "checks", () => codeChecks(graph));
  return (
    <section className="arch-card" aria-labelledby="cm-checks-title">
      <h2 id="cm-checks-title" className="arch-section-title">
        <ClipboardCheck size={18} aria-hidden="true" />
        {t("codeMapChecksTitle")}
      </h2>
      <p className="arch-muted">{t("codeMapChecksHint")}</p>
      <ul className="cm-checks">
        {checks.map((c) => (
          <li key={c.id} data-code-check={c.id}>
            <Disclosure
              className="cm-check"
              summary={
                <>
                  <span className="is-strong">
                    {t(`codeMapCheck_${c.id}_title`)}
                  </span>
                  <span
                    className={
                      "cm-badge" + (c.files.length ? " is-warn" : " is-ok")
                    }
                  >
                    {c.groups
                      ? t("codeMapCheckCycles", { n: c.groups.length })
                      : t("codeMapCheckFiles", { n: c.files.length })}
                  </span>
                  <span className="cm-note">
                    {t(`codeMapCheck_${c.id}_rule`, c.vars)}
                  </span>
                </>
              }
            >
              {() => (
                <div className="cm-check-body">
                  <p>
                    <strong>{t("codeMapSuggestion")}</strong>{" "}
                    {t(`codeMapCheck_${c.id}_action`)}
                  </p>
                  {c.files.length === 0 ? (
                    <p className="arch-muted">{t("codeMapNothingFound")}</p>
                  ) : c.groups ? (
                    <ul className="cm-cycles" dir="ltr">
                      {c.groups.map((grp) => (
                        <li key={grp.join("-")}>
                          {grp
                            .map((i) => shortPath(graph.modules[i]!.path))
                            .join(" → ")}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="cm-paths">
                      {c.files.slice(0, SHOW).map((i) => {
                        const m = graph.modules[i]!;
                        return (
                          <li key={i}>
                            <button
                              type="button"
                              onClick={() => onFile(m.path)}
                              title={m.path}
                            >
                              <bdi dir="ltr">{shortPath(m.path)}</bdi>
                            </button>
                            <small>
                              {c.id === "imports"
                                ? t("codeMapImportsN", {
                                    n: graph.uses[i]!.length,
                                  })
                                : t("codeMapLines", { n: m.lines })}
                            </small>
                          </li>
                        );
                      })}
                      {c.files.length > SHOW && (
                        <li className="cm-note">
                          {t("codeMapMore", { n: c.files.length - SHOW })}
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              )}
            </Disclosure>
          </li>
        ))}
      </ul>
    </section>
  );
}
