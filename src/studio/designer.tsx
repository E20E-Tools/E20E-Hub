import { useId, useRef, useState } from "react";
import {
  affected,
  dependencies,
  portfolioSchema,
  type App,
} from "@/lib/lab-study";
import { sum, unit, words, type Studio } from "@/lib/transformation";
import { download } from "@/lib/lab-files";
import type { Context } from "./muhaki";
export function Designer({
  s,
  t,
  d,
  x,
  edit,
}: {
  s: Context["s"];
  t: Context["t"];
  d: Context["d"];
  x: Studio;
  edit: (p: Partial<Studio>) => void;
}) {
  const [angle, rotate] = useState(14),
    [split, slide] = useState(50),
    [selected, pick] = useState(0),
    [other, link] = useState(0),
    [name, type] = useState(""),
    [err, warn] = useState(""),
    [old, trace] = useState("");
  const id = useId().replace(/[^a-zA-Z0-9]/g, ""),
    svg = useRef<SVGSVGElement>(null);
  const rows = x.target ?? s.rows,
    index = Math.min(selected, rows.length - 1),
    a = rows[index],
    b = rows[other],
    w = words(t);
  const futureUnit=(v:App)=>x.futureUnits?.find(r=>r.app===v.name)?.unit??unit(x,v)
  const annual = sum(s.rows.map((v) => v.cost)) - sum(rows.map((v) => v.cost));
  const before =
    s.rows.find((v) => v.name === old) ??
    s.rows.find((v) => v.name === a?.name) ??
    s.rows[0];
  const impact = before ? affected(s.rows, [before.name]) : [];
  function commit(next: App[], to = index) {
    if (!portfolioSchema.safeParse(next).success) {
      warn(
        t("راجع الأسماء والعلاقات والتكلفة", "Check names, links and costs"),
      );
      return;
    }
    warn("");
    edit({ target: next });
    pick(Math.max(0, to));
    link(0);
    slide(25);
  }
  function change(p: Partial<App>) {
    commit(rows.map((v, k) => (k === index ? { ...v, ...p } : v)));
  }
  function remove(merge: boolean) {
    if (!a || a.critical || (merge && (!b || a === b))) return;
    if (
      !confirm(
        t("تعديل التصميم المستهدف فقط؟", "Update the target design only?"),
      )
    )
      return;
    const next = rows
      .filter((v) => v !== a)
      .map((v) => {
        const links = dependencies(v).flatMap((n) =>
          n !== a.name ? [n] : merge && b ? [b.name] : [],
        );
        if (merge && v === b) links.push(...dependencies(a));
        return {
          ...v,
          users: v === b && merge ? v.users + a.users : v.users,
          depends: [...new Set(links)]
            .filter((n) => n !== v.name && n !== a.name)
            .join(";"),
        };
      });
    commit(next, 0);
  }
  const fields = [
    "goal",
    "unit",
    "capability",
    "process",
    "name",
    "data",
    "tech",
  ] as const;
  const project = (col: number, k: number) => {
    const theta = (angle * Math.PI) / 180,
      u = (col - 1.5) * 164,
      depth = u * Math.sin(theta),
      r = 1350 / (1350 + depth);
    return {
      x: 540 + u * Math.cos(theta) * r,
      y: 298 + ((k - 3) * 76 + depth * 0.28) * r,
      r,
    };
  };
  function layer(list: App[], active: App | undefined, future: boolean) {
    const affectedRows = active ? affected(list, [active.name]) : [];
    const group = [
      ...affectedRows,
      ...list.filter((v) => !affectedRows.includes(v)),
    ].slice(0, 4);
    const color = future ? "#7bf2c9" : "#ffd286";
    return (
      <g clipPath={"url(#" + id + (future ? "b" : "a") + ")"}>
        <rect width="940" height="600" fill={future ? "#064a42" : "#152e34"} />
        {fields.map((field, k) => {
          const L = project(-0.5, k),
            R = project(3.5, k);
          return (
            <g key={field}>
              <polygon
                points={[
                  [L.x - 16, L.y + 1],
                  [R.x - 16, R.y + 1],
                  [R.x + 24, R.y + 32],
                  [L.x + 24, L.y + 32],
                ]
                  .map((p) => p.join(","))
                  .join(" ")}
                fill={color}
                fillOpacity=".065"
                stroke={color}
                strokeOpacity=".21"
              />
              <text x="18" y={72 + 76 * k} fontSize="15" fill="#edfdf9">
                {w.layers[k]}
              </text>
              {group.map((v, j) => {
                const { x: cx, y, r } = project(j, k),
                  prev = project(j, k - 1),
                  label = field === "unit" ? (future?futureUnit(v):unit(x,v)) : v[field],
                  highlight = affectedRows.includes(v);
                return (
                  <g
                    key={v.name}
                    role="button"
                    tabIndex={0}
                    aria-label={v.name + " " + label}
                    style={{ cursor: "pointer" }}
                    onClick={() => {
                      if (future) {
                        pick(list.indexOf(v));
                        trace(v.name);
                      } else trace(v.name);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (future) pick(list.indexOf(v));
                        trace(v.name);
                      }
                    }}
                  >
                    {k > 0 && (
                      <line
                        x1={cx}
                        x2={prev.x}
                        y1={y - 14}
                        y2={prev.y + 14}
                        stroke={highlight ? color : "#66948c"}
                        strokeWidth="2"
                      />
                    )}
                    {k === 4 &&
                      dependencies(v).map((n) => {
                        const to = group.findIndex((q) => q.name === n);
                        if (to < 0) return null;
                        const dest = project(to, k);
                        return (
                          <path
                            key={n}
                            d={`M${cx} ${y - 13} Q ${(cx + dest.x) / 2} ${Math.min(y, dest.y) - 75} ${dest.x} ${dest.y - 13}`}
                            stroke="#ff9465"
                            strokeWidth="2.5"
                            fill="none"
                          />
                        );
                      })}
                    <g transform={`translate(${cx},${y}) scale(${r})`}>
                      <title>{label}</title>
                      <rect
                        x="-63"
                        y="-16"
                        width="126"
                        height="32"
                        rx="8"
                        fill={k === 4 && highlight ? color : "#0b3b38"}
                        stroke={highlight ? color : "#55837f"}
                      />
                      <text
                        textAnchor="middle"
                        y="5"
                        fontWeight="600"
                        fontSize="13"
                        fill={k === 4 && highlight ? "#052e25" : "white"}
                      >
                        {(label || "—").slice(0, 17)}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          );
        })}
      </g>
    );
  }
  async function exportMap(png: boolean) {
    if (!svg.current) return;
    const blob = new Blob(
      [new XMLSerializer().serializeToString(svg.current)],
      { type: "image/svg+xml;charset=utf-8" },
    );
    if (!png) return download(blob, "Architecture.svg");
    const img = new Image(),
      url = URL.createObjectURL(blob);
    try {
      img.src = url;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = 1880;
      c.height = 1200;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((v) => {
        if (v) download(v, "Architecture.png");
      });
    } catch {
      warn(t("تعذر التصدير", "Export failed"));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const selector = (
    items: App[],
    value: number,
    on: (i: number) => void,
    l: string,
  ) => (
    <label>
      {l}
      <select value={value} onChange={(e) => on(+e.target.value)}>
        {items.map((v, k) => (
          <option key={k} value={k}>
            {v.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="tr-designer">
      <div className="tr-tags">
        <b>AS-IS · {s.rows.length}</b>
        <span>
          {t("الوفر السنوي", "Annual savings")} {d.a.cash(annual)} ·{" "}
          {t("صافي أول سنة", "Year 1 net")} {d.a.cash(annual - x.change)}
        </span>
        <b>TO-BE · {rows.length}</b>
      </div>
      <svg
        className="tr-svg"
        xmlns="http://www.w3.org/2000/svg"
        ref={svg}
        width="940"
        height="600"
        direction="ltr"
        viewBox="0 0 940 600"
        style={{ fontFamily: "Arial,sans-serif" }}
        aria-label={t("سبع طبقات", "Seven layers")}
      >
        <defs>
          <clipPath id={id + "a"}>
            <rect width={9.4 * split} height="600" />
          </clipPath>
          <clipPath id={id + "b"}>
            <rect x={9.4 * split} width={9.4 * (100 - split)} height="600" />
          </clipPath>
        </defs>
        {layer(s.rows, before, false)}
        {layer(rows, a, true)}
        <line
          y2="600"
          x1={split * 9.4}
          x2={split * 9.4}
          stroke="#eed5a1"
          strokeWidth="3"
        />
        <text x="20" y="30" fill="#ffda88">
          AS-IS
        </text>
        <text x="854" y="30" fill="#7bf2c9">
          TO-BE
        </text>
      </svg>
      <div className="dl-fields">
        <label>
          {t("اسحب للمقارنة", "Slide to compare")}
          <input
            type="range"
            dir="ltr"
            value={split}
            onChange={(e) => slide(+e.target.value)}
          />
        </label>
        <label>
          {t("زاوية الدوران", "Rotation")}
          <input
            type="range"
            min="-26"
            max="26"
            value={angle}
            onChange={(e) => rotate(+e.target.value)}
          />
        </label>
        <label>
          {t("تكلفة التغيير", "Change cost")}
          <input
            type="number"
            min={0}
            value={x.change}
            onChange={(e) =>
              edit({ change: Math.min(1e13, Math.max(0, +e.target.value)) })
            }
          />
        </label>
      </div>
      <small>
        {t(
          "يعرض أربعة مسارات لكل جانب. الحساب يشمل جميع التطبيقات. المخطط المصدر يتضمن الأسماء الأصلية.",
          "Four paths per side. All apps are counted. Diagram exports include real names.",
        )}
      </small>
      <div className="dl-actions">
        <button onClick={() => exportMap(false)}>SVG</button>
        <button onClick={() => exportMap(true)}>PNG</button>
        <button
          onClick={() => {
            const host = document.querySelector(".dl-report");
            if (!svg.current || !host) return;
            const copy = svg.current.cloneNode(true) as SVGSVGElement;
            copy.classList.add("tr-printed");
            host.appendChild(copy);
            document.body.classList.add("tr-map-print");
            try {
              window.print();
            } finally {
              copy.remove();
              document.body.classList.remove("tr-map-print");
            }
          }}
        >
          PDF
        </button>
      </div>
      {before&&<label>{t("الإدارة الحالية للتطبيق المحدد","Current department of traced application")}<input value={unit(x,before)} maxLength={160} onChange={e=>edit({departments:[...x.departments.filter(v=>v.app!==before.name),{app:before.name,unit:e.target.value}]})}/></label>}
      {before && (
        <>
          <div className="dl-fields">
            {selector(
              s.rows,
              s.rows.indexOf(before),
              (i) => trace(s.rows[i]!.name),
              t("تتبع أثر إيقاف", "Trace retirement"),
            )}
          </div>
          <p>
            {d.a.cash(before.cost)} {s.currency} ·{" "}
            {impact
              .map((v) =>
                [v.name, unit(x, v), v.process].filter(Boolean).join(" / "),
              )
              .join(" · ")}
          </p>
          <p>
            {t("بدائل تؤدي نفس العملية", "Same-process alternatives")} ·{" "}
            {s.rows
              .filter(
                (v) =>
                  v !== before &&
                  before.process &&
                  v.process === before.process,
              )
              .map((v) => v.name)
              .join(", ") || "—"}
          </p>
        </>
      )}
      <h3>{t("تعديل المستهدف", "Edit target")}</h3>
      <div className="dl-actions">
        <input
          aria-label={t("اسم التطبيق", "Application name")}
          maxLength={150}
          value={name}
          placeholder={t("اسم تطبيق جديد", "New application")}
          onChange={(e) => type(e.target.value)}
        />
        <button
          disabled={!name.trim()}
          onClick={() => {
            commit(
              [
                ...rows,
                {
                  name: name.trim(),
                  cost: 0,
                  users: 0,
                  critical: false,
                  status: "current",
                  tech: "",
                  goal: "",
                  capability: "",
                  process: "",
                  data: "",
                  depends: "",
                },
              ],
              rows.length,
            );
            type("");
          }}
        >
          + {t("إضافة", "Add")}
        </button>
        <button
          onClick={() => {
            if (
              confirm(t("إلغاء تعديلات المستهدف؟", "Discard target changes?"))
            ) {
              edit({ target: undefined, futureUnits:undefined,change: 0 });
              pick(0);
              link(0);
            }
          }}
        >
          {t("استعادة", "Reset")}
        </button>
      </div>
      <div className="tr-chips">
        {rows.map((v, i) => (
          <button
            key={v.name}
            aria-pressed={index === i}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const n = Number(e.dataTransfer.getData("text/plain"));
              if (rows[n] && n !== i) {
                const next = rows.slice();
                next.splice(i, 0, ...next.splice(n, 1));
                commit(next, i);
              }
            }}
            onClick={() => pick(i)}
          >
            {v.name}
          </button>
        ))}
      </div>
      {a && (
        <>
          <small>
            {t(
              "اسحب لترتيب التطبيقات أو اخترها للتعديل. الدمج ينقل المستخدمين والروابط ويحتفظ بتكلفة الوجهة.",
              "Drag to reorder or select to edit. Merging transfers users and links and keeps destination cost.",
            )}
          </small>
          <div className="dl-fields">
            {selector(rows, index, pick, t("التطبيق", "Application"))}
            {fields.map((k, i) =>
              k === "name" ? null : (
                <label key={k}>
                  {w.layers[i]}
                  <input
                    maxLength={160}
                    value={k === "unit" ? futureUnit(a) : a[k]}
                    onChange={(e) =>
                      k === "unit"
                        ? edit({
                            futureUnits: [
                              ...(x.futureUnits??[]).filter((v) => v.app !== a.name),
                              { app: a.name, unit: e.target.value },
                            ].slice(-500),
                          })
                        : change({ [k]: e.target.value })
                    }
                  />
                </label>
              ),
            )}
            <label>
              {t("التكلفة السنوية", "Annual cost")}
              <input
                type="number"
                value={a.cost}
                onChange={(e) => change({ cost: +e.target.value })}
              />
            </label>
            {selector(rows, other, link, t("الوجهة", "Destination"))}
          </div>
          <div className="dl-actions">
            <button onClick={() => change({ tech: "Cloud" })}>Cloud</button>
            <button
              disabled={!b || a === b}
              onClick={() => {
                if (!b) return;
                const list = dependencies(a);
                change({
                  depends: (list.includes(b.name)
                    ? list.filter((v) => v !== b.name)
                    : [...list, b.name]
                  ).join(";"),
                });
              }}
            >
              {t("ربط أو فصل", "Toggle dependency")}
            </button>
            <button
              disabled={!b || b === a || a.critical}
              onClick={() => remove(true)}
            >
              {t("دمج", "Merge")}
            </button>
            <button disabled={a.critical} onClick={() => remove(false)}>
              {t("إيقاف", "Retire")}
            </button>
          </div>
          <p>
            {t("يعتمد على", "Depends on")} · {a.depends || "—"}
          </p>
        </>
      )}
      {err && <p role="alert">{err}</p>}
    </div>
  );
}
