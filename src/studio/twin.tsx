import { useState } from "react";
import { affected, dependencies } from "@/lib/lab-study";
import type { Context } from "./muhaki";

// Perspective projection of the enterprise layers. Labels face the viewer even as the model turns.
export function Twin({
  s,
  d,
  t,
  index,
  select,
  src,
  forecastTargets,
}: Context & {
  index: number;
  select: (i: number) => void;
  src: string;
  forecastTargets?: string[];
}) {
  const [yaw, rotate] = useState(20),
    [tilt, pitch] = useState(17),
    [simulate, test] = useState(false);
  const app = s.rows[index];
  if (!app) return null;
  const impacted = affected(s.rows, forecastTargets ?? [app.name]),
    shown = [
      app,
      ...impacted.slice().filter((a) => a !== app),
      ...s.rows.filter((a) => !impacted.includes(a)),
    ].slice(0, 5);
  const fields = [
    "goal",
    "capability",
    "process",
    "name",
    "data",
    "tech",
  ] as const;
  const titles = t(
    "الاستراتيجية|القدرات|العمليات|التطبيقات|البيانات|التقنيات",
    "Strategy|Capabilities|Processes|Applications|Data|Technology",
  ).split("|");
  const angle = (yaw * Math.PI) / 180,
    el = (tilt * Math.PI) / 180;
  const project = (x: number, y: number, z: number) => {
    const tx = x * Math.cos(angle) - z * Math.sin(angle),
      tz = x * Math.sin(angle) + z * Math.cos(angle);
    const depth = tz * Math.cos(el) - y * Math.sin(el),
      scale = 1150 / (1150 - depth);
    return {
      x: 455 + tx * scale,
      y: 290 + (y * Math.cos(el) + tz * Math.sin(el)) * scale,
      depth,
    };
  };
  const nodes = shown.flatMap((row, j) =>
    fields.map((key, k) => {
      const p = project((j - (shown.length - 1) / 2) * 132, (k - 2.5) * 85, 0);
      return {
        ...p,
        j,
        k,
        row,
        label: row[key] || "—",
        active: impacted.includes(row),
      };
    }),
  );
  const colour = (j: number) =>
    impacted.includes(shown[j]!)
      ? simulate || forecastTargets
        ? "#ff916a"
        : "#67efd1"
      : "#739891";
  return (
    <div className="mu-twin">
      <h3>{t("التوأم الرقمي", "Digital twin")} · 3D</h3>
      <div className="mu-stage">
        <svg
          viewBox="0 0 900 590"
          direction="ltr"
          role="group"
          aria-label={t("استكشاف الاعتماديات", "Explore dependencies")}
        >
          {fields.map((key, k) => {
            const y = (k - 2.5) * 85;
            return (
              <g key={key}>
                <polygon
                  points={[
                    [-330, -62],
                    [330, -62],
                    [330, 62],
                    [-330, 62],
                  ]
                    .map(([x, z]) => {
                      const p = project(x!, y, z!);
                      return p.x + "," + p.y;
                    })
                    .join(" ")}
                  fill="#338e80"
                  fillOpacity=".18"
                  stroke="#74d3c0"
                  strokeOpacity=".32"
                />
                <text
                  x="65"
                  y={project(0, y, 0).y - 25}
                  textAnchor="middle"
                  fill="#b8ded6"
                  fontSize="14"
                >
                  {titles[k]}
                </text>
              </g>
            );
          })}
          {nodes
            .filter((n) => n.k < 5)
            .map((n) => {
              const end = nodes[n.j * 6 + n.k + 1]!;
              return (
                <line
                  key={n.j + "-" + n.k}
                  x1={n.x}
                  y1={n.y}
                  x2={end.x}
                  y2={end.y}
                  stroke={colour(n.j)}
                  strokeDasharray={simulate && n.active ? "4 4" : undefined}
                  strokeWidth={n.active ? 2 : 1}
                />
              );
            })}
          {shown.map((row, j) =>
            dependencies(row).map((name) => {
              const target = shown.findIndex((a) => a.name === name);
              if (target < 0) return null;
              const p = nodes[6 * j + 3]!,
                q = nodes[6 * target + 3]!;
              return (
                <path
                  key={row.name + "-" + name}
                  d={
                    "M" +
                    p.x +
                    " " +
                    p.y +
                    " Q" +
                    (p.x + q.x) / 2 +
                    " " +
                    (p.y - 80) +
                    " " +
                    q.x +
                    " " +
                    q.y
                  }
                  fill="none"
                  stroke={colour(j)}
                  strokeWidth={2.5}
                />
              );
            }),
          )}
          {[...nodes]
            .sort((a, b) => a.depth - b.depth)
            .map((n) => {
              const activate = () => select(s.rows.indexOf(n.row));
              return (
                <g
                  key={n.j + "-" + n.k}
                  role="button"
                  tabIndex={n.k === 3 ? 0 : -1}
                  aria-label={n.row.name + " · " + n.label}
                  onClick={activate}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") activate();
                  }}
                  transform={"translate(" + n.x + " " + n.y + ")"}
                  style={{ cursor: "pointer" }}
                >
                  <title>{n.row.name + " · " + n.label}</title>
                  <rect
                    x="-54"
                    y="-12"
                    width="108"
                    height="34"
                    rx="8"
                    fill="#031f1e"
                  />
                  <rect
                    x="-54"
                    y="-17"
                    width="108"
                    height="34"
                    rx="8"
                    fill={n.k === 3 ? colour(n.j) : "#0b423d"}
                    stroke={colour(n.j)}
                    strokeWidth={n.j ? 1 : 2}
                  />
                  <text
                    textAnchor="middle"
                    y="5"
                    fontSize="13"
                    fill={n.k === 3 ? "#032722" : "white"}
                  >
                    {n.label.length > 13 ? n.label.slice(0, 12) + "…" : n.label}
                  </text>
                </g>
              );
            })}
        </svg>
        <img alt="Mimari" src={src} />
      </div>
      <div className="dl-fields">
        <label>
          {t("دوران", "Rotate")}
          <input
            type="range"
            min={-55}
            max={55}
            value={yaw}
            onChange={(e) => rotate(+e.target.value)}
          />
        </label>
        <label>
          {t("ميل", "Tilt")}
          <input
            type="range"
            min={0}
            max={28}
            value={tilt}
            onChange={(e) => pitch(+e.target.value)}
          />
        </label>
        {!forecastTargets && (
          <button aria-pressed={simulate} onClick={() => test(!simulate)}>
            {simulate
              ? t("استعادة المشهد", "Restore view")
              : t("محاكاة الإيقاف", "Preview retirement")}
          </button>
        )}
      </div>
      <p>
        {t(
          "يعرض أول خمسة مسارات مع أولوية المتأثرين. الحساب يشمل كامل السجل. اختر عقدة لتتبعها.",
          "Shows up to five paths, prioritising affected apps. Totals include the full inventory. Select a node to trace.",
        )}
      </p>
      {forecastTargets && (
        <p>
          {t("الأنظمة المتأثرة", "Affected systems")} · {impacted.length} —{" "}
          {t("حرجة", "Critical")} · {impacted.filter((a) => a.critical).length}
        </p>
      )}
      {simulate && !forecastTargets && (
        <div className="dl-warn">
          {app.name} · {t("تكلفة التطبيق فقط", "App cost only")}{" "}
          {d.a.cash(app.cost)} {s.currency} ·{" "}
          {t("العمليات المعرضة للأثر", "Processes at risk")} ·{" "}
          {[...new Set(impacted.map((a) => a.process || "—"))].join(", ")} ·{" "}
          {t("أنظمة حرجة", "Critical systems")}{" "}
          {impacted.filter((a) => a.critical).length}
        </div>
      )}
    </div>
  );
}
