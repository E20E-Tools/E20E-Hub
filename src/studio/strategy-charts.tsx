import type { Context } from "./muhaki";
import { budget } from "@/lib/lab-study";
export function Charts({ s, d, t }: Omit<Context, "patch">) {
  const { r, cash, scores } = d.a,
    plan = s.plans[s.pick]!,
    total = budget(s).cost;
  const stages = [
    r.baseline,
    r.baseline - r.flows.reduce((a, f) => a + f.benefit, 0),
    r.tco - plan.investment,
    r.tco,
  ];
  const max = Math.max(1, ...stages);
  const titles = t(
    "الأساس|بعد الوفر|التشغيل|الإجمالي",
    "Baseline|After savings|Operations|Total",
  ).split("|");
  const point = (j: number, n: number) =>
    [
      160 + Math.sin((j * Math.PI) / 4) * n,
      120 - Math.cos((j * Math.PI) / 4) * n,
    ].join(",");
  const links = ["current", "legacy", "duplicate"].map((k) =>
    s.rows.filter((a) => a.status === k).reduce((v, a) => v + a.cost, 0),
  );
  const colors = ["#006856", "#c68527", "#ac5445"];
  return (
    <div className="tr-charts">
      <figure>
        <figcaption>
          {t("تغيّر التكلفة", "Cost waterfall")} · {s.currency}
        </figcaption>
        <svg viewBox="0 0 400 220" direction="ltr">
          {stages.map((v, k) => {
            const prev = k === 0 || k === 3 ? 0 : stages[k - 1]!,
              y = 173 - (125 * Math.max(v, prev)) / max;
            return (
              <g key={k}>
                <rect
                  x={k * 99 + 19}
                  width="63"
                  y={y}
                  height={Math.max(1, (125 * Math.abs(v - prev)) / max)}
                  rx="3"
                  fill={k === 1 ? "#4cbf94" : k === 2 ? "#d6a343" : "#065c4b"}
                />
                <text x={k * 99 + 50} y={y - 9} textAnchor="middle">
                  {cash(v)}
                </text>
                <text x={k * 99 + 50} y="200" textAnchor="middle">
                  {titles[k]}
                </text>
              </g>
            );
          })}
        </svg>
      </figure>
      <figure>
        <figcaption>
          {t(
            "درجات التقييم · غير المقيّم يظهر عند المركز",
            "Assessment radar · missing scores at centre",
          )}
        </figcaption>
        <svg viewBox="0 0 320 240" direction="ltr">
          {[20, 40, 60, 80].map((n) => (
            <polygon
              key={n}
              points={scores.map((_, i) => point(i, n)).join(" ")}
              fill="none"
              stroke="#95b6aa"
            />
          ))}
          <polygon
            points={scores.map((v, i) => point(i, 0.8 * (v ?? 0))).join(" ")}
            fill="#53cb9e66"
            stroke="#00705a"
            strokeWidth="2"
          />
          {scores.map((v, i) => {
            const [x, y] = point(i, 101).split(",");
            return (
              <text key={i} x={x} y={y} textAnchor="middle">
                {i + 1} · {v == null ? "—" : cash(v) + "%"}
              </text>
            );
          })}
        </svg>
      </figure>
      <figure>
        <figcaption>{t("تدفق الإنفاق السنوي", "Annual spend flow")}</figcaption>
        {!s.rows.length ? (
          <p>{t("يتطلب سجل التطبيقات", "Import the inventory")}</p>
        ) : (
          <svg viewBox="0 0 360 220" direction="ltr">
            <text x="10" y="24">
              {cash(total)}
            </text>
            {links.map((v, i) => {
              const w = (115 * v) / Math.max(1, total),
                y =
                  53 +
                  (links.slice(0, i).reduce((a, b) => a + b, 0) * 115) /
                    Math.max(1, total) +
                  w / 2,
                end = y + (i - 1) * 24;
              return (
                <g key={i}>
                  <path
                    d={`M10 ${y} C105 ${y} 104 ${end} 200 ${end}`}
                    stroke={colors[i]}
                    strokeWidth={w}
                    opacity=".75"
                    fill="none"
                  />
                  <text x="206" y={end + 4}>
                    {
                      t("حالي|قديم|مكرر", "Current|Legacy|Duplicate").split(
                        "|",
                      )[i]
                    }{" "}
                    · {cash(v)}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </figure>
      <figure>
        <figcaption>
          {t("المخاطر · احتمال × أثر", "Risk · likelihood × impact")}
        </figcaption>
        <div className="tr-heat">
          {Array.from({ length: 25 }, (_, i) => {
            const l = 5 - Math.floor(i / 5),
              v = (i % 5) + 1;
            return (
              <span
                key={i}
                style={{
                  background:
                    l * v >= 15
                      ? "#ffd7c4"
                      : l * v >= 8
                        ? "#f6eab9"
                        : "#bef0d9",
                }}
                title={l + " × " + v}
              >
                {s.risks.filter((a) => a.likelihood === l && a.impact === v)
                  .length || "·"}
              </span>
            );
          })}
        </div>
      </figure>
    </div>
  );
}
