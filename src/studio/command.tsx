import { useEffect, useState, useRef } from "react";
import { insights, frameworks, bots } from "@/lib/command";
import { type Settings } from "@/lib/command-schema";
import { type Study } from "@/lib/lab-study";
import { type Sheet, download } from "@/lib/lab-files";
import type { Context } from "./muhaki";
import { Twin } from "./twin";
import { DataBridge } from "./data-bridge";
import {
  LayoutDashboard,
  TrendingUp,
  Layers,
  Wallet,
  Brain,
  Users,
  ChartColumn,
  ShieldCheck,
  Target,
  Settings2,
  Database,
  Hourglass,
} from "lucide-react";
function Grid({ sheet }: { sheet: Sheet }) {
  return (
    <div className="dl-scroll">
      <table>
        <thead>
          <tr>
            {sheet.rows[0]!.map((x, k) => (
              <th key={k}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.slice(1).map((r, i) => (
            <tr key={i}>
              {r.map((x, k) => (
                <td key={k}>{x}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Command(
  props: Context & {
    model: ReturnType<typeof insights>;
    robot: (s: string) => string;
    portfolio: (r: Study["rows"]) => void;
    reports: (i: number) => void;
    offline: boolean;
  },
) {
  const { s, t, d, patch, model: m, robot } = props,
    { cash } = d.a,
    c = m.c;
  const [page, open] = useState(-1),
    [metric, inspect] = useState(0),
    [check, review] = useState(0),
    [focus, choose] = useState(0),
    [chat, ask] = useState(""),
    [reply, answer] = useState(""),
    [error, warn] = useState("");
  const chart = useRef<SVGSVGElement>(null);
  const split = (a: string, b: string) => t(a, b).split("|");
  const labels = split(
    "القيادة|المستقبل|الديون التقنية|القدرات|الميزانية|جاهزية AI|المستشارون|المقارنة|الأطر|المنافع|البيانات|التخصيص",
    "Overview|Future|Tech debt|Capabilities|Budget|AI readiness|Advisors|Peers|Frameworks|Benefits|Data|Settings",
  );
  const icons = [
    LayoutDashboard,
    TrendingUp,
    Hourglass,
    Layers,
    Wallet,
    Brain,
    Users,
    ChartColumn,
    ShieldCheck,
    Target,
    Database,
    Settings2,
  ];
  const update = (v: Partial<Settings>) => patch({ command: { ...c, ...v } });
  const field = (
    label: string,
    value: number | null,
    on: (v: number) => void,
    max = 1e13,
    min = 0,
    integer = false,
  ) => (
    <label key={label}>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={integer ? 1 : "any"}
        value={value ?? ""}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (
            Number.isFinite(v) &&
            v <= max &&
            v >= min &&
            (!integer || Number.isInteger(v))
          )
            on(v);
        }}
      />
    </label>
  );
  const str = (
    l: string,
    value: string,
    on: (v: string) => void,
    type = "text",
  ) => (
    <label key={l}>
      {l}
      <input
        type={type}
        maxLength={140}
        value={value}
        onChange={(e) => on(e.target.value)}
      />
    </label>
  );
  const pick = (
    l: string,
    value: number,
    options: string[],
    on: (n: number) => void,
    offset = 0,
  ) => (
    <label key={l}>
      {l}
      <select value={value} onChange={(e) => on(Number(e.target.value))}>
        {options.map((v, i) => (
          <option key={i} value={i + offset}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
  const fields = (
    keys: (keyof Settings)[],
    names: string[],
    percent: string[] = [],
  ) => (
    <div className="dl-fields">
      {keys.map((key, i) =>
        field(
          names[i]!,
          c[key] as number,
          (n) => update({ [key]: n }),
          percent.includes(key)
            ? 100
            : key === "delay"
              ? 10
              : key === "countries"
                ? 200
                : 1e13,
          0,
          ["delay", "countries", "workers"].includes(key),
        ),
      )}
    </div>
  );
  const replace = <A,>(list: A[], index: number, value: A) =>
    list.map((v, i) => (index === i ? value : v));
  const fw = c.checks[check]!,
    modify = (v: Partial<typeof fw>) =>
      update({ checks: replace(c.checks, check, { ...fw, ...v }) });
  const evidence = split(
    "هل وُثّق الفرق بين الوضع الحالي والمستهدف؟|هل سُجل قرار استثماري مع صاحب الصلاحية؟|هل يوجد سجل لاختبار استمرارية الخدمة؟|هل وُثّقت معالجة خطر معلوماتي؟|هل روجع أثر حالة استخدام محددة؟|هل اختُبر التعافي بزمن مستهدف؟|هل رُبطت قدرة بخدمة وتطبيق؟|هل اختُبرت رحلة مستفيد؟|هل يوجد جرد أصول بمسؤوليات محددة؟|هل وُثقت جودة مجموعة بيانات؟",
    "Current and target gap documented?|Investment decision and authority recorded?|Service continuity exercise recorded?|Information risk treatment documented?|Specific AI use case impact reviewed?|Recovery time tested?|Capability mapped to service and application?|User journey tested?|Assets assigned to owners?|Dataset quality documented?",
  );
  const scale = Math.max(1, ...m.f.flatMap((v) => [v.spent, v.cap, v.base]));
  const path = (key: "spent" | "base" | "cap") =>
    m.f
      .map((v, i) =>
        [
          46 + (i * 610) / Math.max(1, m.f.length - 1),
          196 - (154 * v[key]) / scale,
        ].join(","),
      )
      .join(" ");
  async function saveChart(png: boolean) {
    if (!chart.current) return;
    const blob = new Blob(
      [new XMLSerializer().serializeToString(chart.current)],
      { type: "image/svg+xml;charset=utf-8" },
    );
    if (!png) return download(blob, "MUHAKI.svg");
    const img = new Image(),
      url = URL.createObjectURL(blob);
    img.src = url;
    try {
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 2100;
      canvas.height = 690;
      canvas.getContext("2d")!.drawImage(img, 0, 0, 2100, 690);
      canvas.toBlob((b) => {
        if (b) download(b, "MUHAKI.png");
      });
    } catch {
      warn(t("تعذر تصدير الرسم", "Chart export failed"));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const metrics = m.dashboard.rows.slice(1),
    terms = metrics.slice(0, 8).map((row) => String(row[0]));
  const formula = c.formula ?? { label: "KPI", left: 3, right: 2, op: 4 };
  const calc = (v: Partial<typeof formula>) =>
    update({ formula: { ...formula, ...v } });

  const [install, setInstall] = useState<
    (Event & { prompt: () => Promise<void> }) | null
  >(null);
  useEffect(() => {
    if (props.offline || !("serviceWorker" in navigator)) return;
    const handler = (ev: Event) => {
      ev.preventDefault();
      setInstall(ev as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", handler);
    navigator.serviceWorker
      .register("/muhaki-sw.js", { scope: "/lab" })
      .catch(() =>
        warn(
          t(
            "التثبيت غير متاح، استخدم النسخة المستقلة.",
            "Install unavailable. Use the offline download.",
          ),
        ),
      );
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [props.offline]);
  return (
    <section className="mc">
      <div className="mc-head">
        <button
          aria-expanded={page >= 0}
          onClick={() => open(page < 0 ? 0 : -1)}
        >
          <LayoutDashboard size={20} />
          {t("غرفة القيادة", "Command centre")} <small>MUHAKI 7.0</small>{" "}
          {page < 0 ? "+" : "−"}
        </button>
        <span>
          {s.org || t("دراسة حالية", "Current study")} · {s.currency}
        </span>
        {install && (
          <button onClick={() => void install.prompt()}>
            {t("تثبيت", "Install")}
          </button>
        )}
      </div>
      {page >= 0 && (
        <>
          <div className="mc-nav">
            {labels.map((v, i) => {
              const Icon = icons[i]!;
              return (
                <button
                  key={i}
                  aria-pressed={page === i}
                  onClick={() => {
                    open(i);
                    warn("");
                  }}
                >
                  <Icon size={17} />
                  {v}
                </button>
              );
            })}
          </div>
          <div className="mc-body">
            <h2>{labels[page]}</h2>
            {error && <p role="alert">{error}</p>}
            {page === 0 && (
              <>
                <div className="mc-kpi">
                  {metrics.map(([k, v], i) => (
                    <button
                      key={i}
                      aria-pressed={i === metric}
                      onClick={() => inspect(i)}
                    >
                      <small>{k}</small>
                      <strong>{v}</strong>
                    </button>
                  ))}
                </div>
                <p className="mc-call">
                  {(metrics[metric] ?? metrics[0])![2]}{" "}
                  <button
                    onClick={() =>
                      open([11, 8, 10, 1, 2, 3, 8, 5, 11][metric]!)
                    }
                  >
                    {t("استكشف", "Explore")}
                  </button>
                </p>
                <h3>{m.compare.title}</h3>
                <Grid sheet={m.compare} />
                {s.plans.length < 4 && (
                  <button
                    onClick={() =>
                      patch({
                        plans: [
                          ...s.plans,
                          {
                            ...s.plans[s.pick]!,
                            name: t("دون تغيير", "No change"),
                            investment: 0,
                            rate: 0,
                            ongoing: 0,
                            delay: 0,
                            targets: null,
                          },
                        ],
                      })
                    }
                  >
                    {t("أضف بديلًا دون تغيير", "Add no-change alternative")}
                  </button>
                )}
                <h3>{t("تقارير حسب الدور", "Reports by audience")}</h3>
                <div className="dl-actions">
                  {m.titles.map((l, i) => (
                    <button key={l} onClick={() => props.reports(i + 4)}>
                      {l}
                    </button>
                  ))}
                </div>
              </>
            )}
            {page === 1 && (
              <>
                <label>
                  {t("الأفق بالسنوات", "Years")} · {c.horizon}
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={c.horizon}
                    onChange={(e) => update({ horizon: +e.target.value })}
                  />
                </label>
                {fields(
                  [
                    "delay",
                    "cut",
                    "cloud",
                    "ai",
                    "acquired",
                    "countries",
                    "unit",
                  ],
                  split(
                    "تأجيل بالسنوات|خفض السقف %|وفر السحابة %|وفر الذكاء %|تكلفة الاستحواذ السنوية|دول إضافية|سنوي لكل دولة",
                    "Delay years|Budget cut %|Cloud savings %|AI savings %|Acquired annual spend|New countries|Annual per country",
                  ),
                  ["cut", "cloud", "ai"],
                )}
                <p>
                  {t(
                    "تطبّق نسب الوفر بالتتابع على المتبقي بعد الترشيد. خفض السقف لا يخفض الإنفاق تلقائيًا. فرق التأجيل مقابل البدء الآن دون خصم.",
                    "Savings apply sequentially after rationalisation. Cuts affect the ceiling. Delay cost compares against starting now without discounting.",
                  )}
                </p>
                <div className="mc-call">
                  {t("صافي الفترة", "Net")} {cash(m.last.net)} ·{" "}
                  {t("فرق التأجيل", "Delay cost")} {cash(m.last.missed)} ·{" "}
                  {t("المتاح آخر سنة", "Final headroom")} {cash(m.last.gap)}
                </div>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  ref={chart}
                  width="700"
                  height="230"
                  viewBox="0 0 700 230"
                  direction="ltr"
                  role="img"
                  aria-label={m.future.title}
                >
                  <rect width="700" height="230" rx="14" fill="#073931" />
                  <text x="20" y="23" fill="white" fontSize="13">
                    MUHAKI · {s.currency} · {cash(scale)}
                  </text>
                  {(["base", "cap", "spent"] as const).map((key, k) => {
                    const color = ["#c8d6d3", "#efbf65", "#57efc3"][k]!;
                    return (
                      <g key={key}>
                        <text
                          x={310 + k * 128}
                          y={24}
                          fill={color}
                          fontSize="14"
                        >
                          {m.future.rows[0]![k + 1]}
                        </text>
                        <polyline
                          points={path(key)}
                          fill="none"
                          strokeWidth="3"
                          stroke={color}
                          strokeDasharray={k === 1 ? "5 5" : undefined}
                        />
                      </g>
                    );
                  })}
                  {m.f.map((v, i) => (
                    <g key={i}>
                      <circle
                        cx={46 + (i * 610) / Math.max(1, m.f.length - 1)}
                        cy={196 - (154 * v.spent) / scale}
                        r="4"
                        fill="#57efc3"
                      />
                      <text
                        x={43 + (i * 610) / Math.max(1, m.f.length - 1)}
                        y={218}
                        fill="white"
                      >
                        {v.year}
                      </text>
                    </g>
                  ))}
                </svg>
                <div className="dl-actions">
                  <button onClick={() => saveChart(false)}>SVG</button>
                  <button onClick={() => saveChart(true)}>PNG</button>
                </div>
                <Grid sheet={m.future} />
                {s.rows.length > 0 && (
                  <>
                    <p>
                      {t(
                        "الأثر على التطبيقات المستهدفة عند بدء الخطة",
                        "Target application impact when the plan starts",
                      )}{" "}
                      · {c.delay >= c.horizon ? 0 : d.a.r.retired}
                    </p>
                    {!s.plans[s.pick]?.targets && (
                      <small>
                        {t(
                          "البديل نسبي. حدد أسماء التطبيقات في السيناريو لتلوين أثر الخطة. يمكنك تتبع كل تطبيق يدويًا.",
                          "Rate-based option. Select named targets in Scenarios to map the plan. Individual tracing remains available.",
                        )}
                      </small>
                    )}
                    <Twin
                      {...props}
                      {...(s.plans[s.pick]?.targets
                        ? {
                            forecastTargets:
                              c.delay >= c.horizon
                                ? []
                                : s.plans[s.pick]!.targets!,
                          }
                        : {})}
                      index={Math.min(focus, s.rows.length - 1)}
                      select={choose}
                      src={robot("Mimari")}
                    />
                  </>
                )}
              </>
            )}
            {page === 2 && (
              <>
                {fields(
                  [
                    "maintenance",
                    "support",
                    "lock",
                    "skills",
                    "rise",
                    "replacement",
                    "run",
                  ],
                  split(
                    "صيانة سنوية|دعم منتهٍ سنوي|تبعية المورد سنويًا|فقد الخبرات سنويًا|نمو سنوي %|تكلفة الإحلال|تشغيل البديل السنوي",
                    "Annual maintenance|Unsupported systems / year|Vendor dependency / year|Skills loss / year|Annual growth %|Replacement cost|New annual run cost",
                  ),
                  ["rise"],
                )}
                <p>
                  {t(
                    "أدخل تكاليف مستقلة دون تكرار. المقارنة على أفق المستقبل دون خصم.",
                    "Enter distinct costs. Comparison uses the future horizon without discounting.",
                  )}
                </p>
                <p className="mc-call">
                  {t(
                    "تكلفة الاستمرار مقارنة بالإحلال الفوري",
                    "Cost of keeping vs immediate replacement",
                  )}{" "}
                  · {cash(m.costs.at(-1)! - m.costs[0]!)} ·{" "}
                  {t("الأقل تكلفة", "Lowest cost")} ·{" "}
                  {m.costs.every((v) => v === m.costs[0])
                    ? "—"
                    : m.debtSheet.rows[m.best + 1]![0]}
                </p>
                <Grid sheet={m.debtSheet} />
              </>
            )}
            {page === 3 && (
              <>
                <p>
                  {t(
                    "تزداد الأولوية عندما يكون التطبيق قديمًا أو مكررًا أو تقييمه التقني ٢ فأقل، وتصبح عاجلة للتطبيقات الحرجة. متوسط التقييم للمقيّم فقط.",
                    "Legacy, duplicate or low-rated apps (≤2) raise priority. Critical ones require urgent review. Average uses rated apps.",
                  )}
                </p>
                {!m.capabilities.length && (
                  <button onClick={() => open(10)}>
                    {t("استيراد التطبيقات", "Import applications")}
                  </button>
                )}
                <div className="mc-map">
                  {m.capabilities.map((v) => (
                    <details key={v.label} data-risk={v.risk}>
                      <summary>
                        {v.label} · {v.next}
                        <br />
                        {cash(v.spend)} · {v.apps.length} · {d.a.fmt(v.rating)}
                        /5
                      </summary>
                      {v.apps.map((a) => (
                        <p key={a.name}>
                          {a.name} · {cash(a.cost)} · {a.depends || "—"} ·{" "}
                          {a.status}
                        </p>
                      ))}
                    </details>
                  ))}
                </div>
              </>
            )}
            {page === 4 && (
              <>
                <div className="dl-fields">
                  {field(t("الميزانية", "Budget"), c.ceiling, (n) =>
                    update({ ceiling: n }),
                  )}
                  {pick(
                    t("الهدف", "Objective"),
                    c.strategy,
                    split(
                      "تعظيم العائد|تقليل المخاطر|التوازن",
                      "Maximise return|Reduce risk|Balance",
                    ),
                    (strategy) => update({ strategy }),
                  )}
                </div>
                <p>
                  {t(
                    "يُحجز الحد الأدنى ثم توزّع الميزانية على أعلى النقاط حتى السقف. يفترض أثرًا خطيًا لكل وحدة تمويل. الأوزان في التخصيص.",
                    "Minimums first, then highest scores up to each cap. Assumes linear impact per unit. Weights are in Settings.",
                  )}
                </p>
                {c.funds.map((v, i) => (
                  <details key={i}>
                    <summary>
                      {m.areas[i]} · {m.opt ? cash(m.opt.amounts[i]!) : "—"}
                    </summary>
                    <div className="dl-fields">
                      {(["min", "max", "roi", "risk", "maturity"] as const).map(
                        (key, j) =>
                          field(
                            split(
                              "الأدنى|السقف|عائد %|تخفيف مخاطر /١٠٠|نضج /١٠٠",
                              "Minimum|Cap|Return %|Risk reduction /100|Maturity /100",
                            )[j]!,
                            v[key],
                            (n) =>
                              update({
                                funds: replace(c.funds, i, { ...v, [key]: n }),
                              }),
                            j < 2 ? 1e13 : 100,
                          ),
                      )}
                    </div>
                  </details>
                ))}
                {m.opt ? (
                  <>
                    <p>
                      {t("المتبقي", "Unallocated")} · {cash(m.opt.left)}
                    </p>
                    <Grid sheet={m.funds} />
                  </>
                ) : (
                  <p role="alert">
                    {t(
                      "راجع الحدود الدنيا والميزانية والأوزان",
                      "Check limits, budget and weights",
                    )}
                  </p>
                )}
              </>
            )}
            {page === 5 && (
              <>
                <p>
                  {t(
                    "٠ غائب · ١ أولي · ٢ جزئي · ٣ مطبق · ٤ مقاس · ٥ محسّن",
                    "0 absent · 1 initial · 2 partial · 3 implemented · 4 measured · 5 optimised",
                  )}
                </p>
                <div className="dl-fields">
                  {m.dimensions.map((v, i) =>
                    pick(
                      v,
                      c.readiness[i]!,
                      ["—", "0", "1", "2", "3", "4", "5"],
                      (n) => update({ readiness: replace(c.readiness, i, n) }),
                      -1,
                    ),
                  )}
                </div>
                <h3>
                  {m.aiSheet.title} · {d.a.fmt(m.readiness, "%")}
                </h3>
                <p>
                  {t(
                    "الفرص مرتبة حسب صافي المنفعة × سهولة التنفيذ. وحّد فترة التكلفة والمنفعة.",
                    "Ranked by net benefit × ease. Use the same period for costs and benefits.",
                  )}
                </p>
                {c.uses.map((v, i) => {
                  const change = (p: Partial<typeof v>) =>
                    update({ uses: replace(c.uses, i, { ...v, ...p }) });
                  return (
                    <div className="dl-fields" key={i}>
                      {str(t("الحالة", "Use case"), v.name, (name) =>
                        change({ name }),
                      )}
                      {field(t("قيمة", "Value"), v.value, (value) =>
                        change({ value }),
                      )}
                      {field(t("تكلفة", "Cost"), v.cost, (cost) =>
                        change({ cost }),
                      )}
                      {field(
                        t("السهولة %", "Ease %"),
                        v.ease,
                        (ease) => change({ ease }),
                        100,
                      )}
                      <button
                        onClick={() =>
                          update({ uses: c.uses.filter((_, k) => k !== i) })
                        }
                      >
                        {t("حذف", "Remove")}
                      </button>
                    </div>
                  );
                })}
                <button
                  disabled={c.uses.length >= 20}
                  onClick={() =>
                    update({
                      uses: [
                        ...c.uses,
                        {
                          name:
                            split(
                              "فرز الطلبات|استخلاص الوثائق|توقع الطلب",
                              "Request triage|Document extraction|Demand forecast",
                            )[c.uses.length] ?? "",
                          cost: 0,
                          value: 0,
                          ease: 50,
                        },
                      ],
                    })
                  }
                >
                  + {t("فرصة", "Opportunity")}
                </button>
                <Grid sheet={m.uses} />
              </>
            )}
            {page === 6 && (
              <>
                <p>
                  {t(
                    "توصيات محلية بقواعد تعتمد على بيانات الدراسة. راجع مصادر المؤشرات قبل اعتماد القرار.",
                    "Local rules interpret this study. Review the evidence before approval.",
                  )}
                </p>
                <div className="mc-map">
                  {m.board.rows.slice(1).map(([bot, v], i) => (
                    <button
                      key={i}
                      onClick={() => open([0, 3, 10, 8, 4, 5, 8, 1][i]!)}
                    >
                      <img
                        alt=""
                        src={robot(bots[i]!)}
                        width="60"
                        height="60"
                      />
                      <b>{bot}</b>
                      <span>{v}</span>
                    </button>
                  ))}
                </div>
                <h3>{t("خطوات تالية", "Next steps")}</h3>
                <p>
                  {m.readiness === null || m.readiness < 60
                    ? t(
                        "راجع حوكمة البيانات قبل توسيع الذكاء الاصطناعي.",
                        "Review data governance before scaling AI.",
                      )
                    : d.a.next}
                </p>
                <div className="dl-actions">
                  <a
                    href="https://www.dt.guide/courses/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    DT.Guide · {t("التعلم", "Training")}
                  </a>
                  <a
                    href="https://www.taqnia.me/"
                    rel="noreferrer"
                    target="_blank"
                  >
                    TAQNIA.ME · {t("الاستشارات", "Consulting")}
                  </a>
                  <a
                    href="https://www.e20e.tools/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    E20E.Tools
                  </a>
                  <a
                    href="https://www.dt.guide/itconsultations/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("طلب جلسة", "Request a session")}
                  </a>
                </div>
                <small>
                  {t(
                    "روابط خارجية دون إرفاق الدراسة",
                    "External links do not include the study",
                  )}
                </small>
              </>
            )}
            {page === 7 && (
              <>
                <p>
                  {t(
                    "تُحسب الفروق بعد توثيق المصدر. استخدم قطاع الدراسة ونفس وحدات القياس.",
                    "Supply a source before comparing. Match the study sector and units.",
                  )}
                </p>
                <div className="dl-fields">
                  {str(
                    t("المصدر والسنة", "Source and year"),
                    c.source,
                    (source) => update({ source }),
                  )}
                  {str(t("الدولة", "Country"), c.country, (country) =>
                    update({ country }),
                  )}
                  {str(t("الحجم", "Size"), c.size, (size) => update({ size }))}
                  {str(t("القطاع", "Sector"), s.sector, (sector) =>
                    patch({ sector }),
                  )}
                </div>
                {fields(
                  ["revenue", "workers", "automation", "hosting"],
                  split(
                    "الإيرادات السنوية|الموظفون|الأتمتة %|السحابة %",
                    "Annual revenue|Employees|Automation %|Cloud %",
                  ),
                  ["automation", "hosting"],
                )}
                <h3>{t("القيم المرجعية", "Peer values")}</h3>
                <div className="dl-fields">
                  {m.refLabels.map((l, i) => (
                    <label key={i}>
                      {l}
                      <input
                        type="number"
                        min="0"
                        value={c.refs[i] ?? ""}
                        onChange={(e) => {
                          const n = +e.target.value;
                          if (
                            n >= 0 &&
                            n <= (i === 1 ? 1e13 : i === 4 ? 5 : 100)
                          )
                            update({
                              refs: replace(
                                c.refs,
                                i,
                                e.target.value ? n : null,
                              ),
                            });
                        }}
                      />
                    </label>
                  ))}
                </div>
                <Grid sheet={m.benchmarks} />
              </>
            )}
            {page === 8 && (
              <>
                <p>
                  {t(
                    "مراجعة داخلية أولية بأسئلة عامة من إعداد محاكي. لا تمنح اعتمادًا ولا تغطي متطلبات الإطار كاملة.",
                    "Original screening prompts for internal review only. No certification or complete standard coverage.",
                  )}
                </p>
                <div className="dl-fields">
                  {pick(t("الإطار", "Framework"), check, frameworks, review)}
                  {str(
                    t("الإصدار أو المرجع", "Version or reference"),
                    fw.version,
                    (version) => modify({ version }),
                  )}
                </div>
                <h3>
                  {m.scopes[check]} · {d.a.fmt(m.gaps[check] ?? null, "%")}
                </h3>
                <div className="dl-fields">
                  {split(
                    "هل يوجد مسؤول ونطاق معتمد؟|هل يتوفر دليل التنفيذ؟|هل تمت مراجعة النتائج؟",
                    "Policy and owner defined?|Implementation documented?|Effectiveness measured?",
                  ).map((l, i) =>
                    pick(
                      i === 1 ? evidence[check]! : l,
                      fw.score[i]!,
                      split(
                        "لم يقيّم|غائب|جزئي|مكتمل",
                        "Unassessed|Absent|Partial|Complete",
                      ),
                      (n) => modify({ score: replace(fw.score, i, n) }),
                      -1,
                    ),
                  )}
                  {str(
                    t(
                      "دليل السياسة والتنفيذ والقياس",
                      "Policy, sample and measurement evidence",
                    ),
                    fw.evidence,
                    (evidence) => modify({ evidence }),
                  )}
                  {str(t("المسؤول", "Owner"), fw.owner, (owner) =>
                    modify({ owner }),
                  )}
                  {str(
                    t("موعد المعالجة", "Due"),
                    fw.due,
                    (due) => modify({ due }),
                    "date",
                  )}
                </div>
                <p className="mc-call">{m.remediation.rows[check + 1]![2]}</p>
                <Grid sheet={m.controls} />
              </>
            )}
            {page === 9 && (
              <>
                <p>
                  {t(
                    "تُحفظ الأهداف عند إضافة الفترة. أرقام المخاطر والإنجاز أهداف يحددها العميل.",
                    "Targets are captured at creation. Enter risk and progress targets for each period.",
                  )}
                </p>
                <button
                  disabled={c.log.length >= 120}
                  onClick={() =>
                    update({
                      log: [
                        ...c.log,
                        {
                          period: new Date().toISOString().slice(0, 7),
                          goal: [d.a.r.gross, d.a.r.retired, 0, 100],
                          actual: [0, 0, 0, 0],
                        },
                      ],
                    })
                  }
                >
                  + {t("شهر أو ربع سنة", "Month or quarter")}
                </button>
                {c.log.map((v, i) => {
                  const change = (p: Partial<typeof v>) =>
                    update({ log: replace(c.log, i, { ...v, ...p }) });
                  return (
                    <details key={i}>
                      <summary>
                        {v.period} · #{i + 1}
                      </summary>
                      {str(t("الفترة", "Period"), v.period, (period) =>
                        change({ period }),
                      )}
                      {m.outcomes.map((l, k) => (
                        <div className="dl-fields" key={k}>
                          {field(
                            l + t(" المستهدف", " target"),
                            v.goal[k]!,
                            (n) => change({ goal: replace(v.goal, k, n) }),
                            k > 1 ? 100 : 1e13,
                            0,
                            k === 1,
                          )}
                          {field(
                            l + t(" الفعلي", " actual"),
                            v.actual[k]!,
                            (n) => change({ actual: replace(v.actual, k, n) }),
                            k > 1 ? 100 : 1e13,
                            0,
                            k === 1,
                          )}
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          if (confirm(t("حذف الفترة؟", "Delete period?")))
                            update({ log: c.log.filter((_, k) => i !== k) });
                        }}
                      >
                        {t("حذف", "Remove")}
                      </button>
                    </details>
                  );
                })}
                <Grid sheet={m.benefits} />
              </>
            )}
            {page === 10 && (
              <>
                <h3>Archi · {t("إدخال سريع", "Quick entry")}</h3>
                <p>
                  {t(
                    "اكتب «لدينا 50 تطبيقًا بتكلفة 900000» أو «الميزانية 250000». الأرقام دون اختصارات.",
                    "Enter “50 apps cost 900000” or “budget 250000”. Use full numbers.",
                  )}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = chat
                      .toLowerCase()
                      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
                      .replace(/[,٬]/g, "");
                    const apps = Number(
                      q.match(/(\d+)\s*(?:تطبيق|apps?|applications?)/)?.[1],
                    );
                    const cost = q.match(
                        /(?:تكلف[ةه]|cost|spend)\s*[:=]?\s*([\d.]+)/,
                      )?.[1],
                      cap = q.match(
                        /(?:ميزاني[ةه]|budget)\s*[:=]?\s*([\d.]+)/,
                      )?.[1];
                    if (/مليون|ألف|الف|million|thousand|[-−]/.test(q))
                      return answer(
                        t(
                          "استخدم أرقامًا كاملة موجبة",
                          "Use full positive numbers",
                        ),
                      );
                    if (cap && +cap <= 1e13) {
                      update({ ceiling: +cap });
                      answer(t("ميزانية", "Budget") + " · " + cash(+cap));
                    } else if (
                      !s.rows.length &&
                      apps >= 1 &&
                      apps <= 1e9 &&
                      cost &&
                      +cost <= 1e13
                    ) {
                      patch({ count: apps, cost: +cost, verified: false });
                      answer(apps + " · " + cash(+cost) + " " + s.currency);
                    } else
                      answer(
                        t(
                          "راجع الصيغة. سجل التطبيقات له الأولوية.",
                          "Check syntax. An imported portfolio takes precedence.",
                        ),
                      );
                  }}
                >
                  <input
                    aria-label="Archi"
                    value={chat}
                    onChange={(e) => ask(e.target.value)}
                  />
                  <button>{t("تطبيق", "Apply")}</button>
                  <p role="status">{reply}</p>
                </form>
                <DataBridge s={s} portfolio={props.portfolio} t={t} />
              </>
            )}
            {page === 11 && (
              <>
                <h3>{t("مساحة الاستشاري", "Consultant workspace")}</h3>
                <p>
                  {t(
                    "خصص دراسة لكل مؤسسة وفرع واحفظها في «دراساتي». الإصدارات المشفرة تخفي الهوية.",
                    "Use a separate study per client and branch. Save in My studies. Locked records hide identity.",
                  )}
                </p>
                <div className="dl-fields">
                  {str(t("العميل", "Client"), c.client, (client) =>
                    update({ client }),
                  )}
                  {str(t("المؤسسة", "Organisation"), s.org, (org) =>
                    patch({ org }),
                  )}
                  {str(t("الفرع", "Branch"), c.branch, (branch) =>
                    update({ branch }),
                  )}
                  {str(
                    t("توقيع التقرير", "Report sign-off"),
                    c.signature,
                    (signature) => update({ signature }),
                  )}
                  {str(t("رقم الإصدار", "Revision"), c.edition, (edition) =>
                    update({ edition }),
                  )}
                  {str(
                    t("لون التقرير", "Report colour"),
                    c.colour,
                    (colour) => update({ colour }),
                    "color",
                  )}
                </div>
                <h3>{t("الأوزان النسبية", "Relative weights")}</h3>
                <p>
                  {t(
                    "تُقسم النقاط على مجموع الأوزان. القيمة صفر تستبعد المؤشر.",
                    "Weighted totals are divided by total weight. Zero excludes a factor.",
                  )}
                </p>
                <div className="dl-fields">
                  {split(
                    "العائد / النضج الرقمي|تخفيف المخاطر / الإنفاق غير القديم|النضج الاستثماري / جاهزية AI",
                    "Return / digital maturity|Risk reduction / non-legacy spend|Investment maturity / AI readiness",
                  ).map((l, i) =>
                    field(
                      l,
                      c.weights[i]!,
                      (n) => update({ weights: replace(c.weights, i, n) }),
                      100,
                    ),
                  )}
                </div>
                <h3>{t("مؤشر مخصص", "Custom indicator")}</h3>
                <div className="dl-fields">
                  {str(
                    t("اسم المؤشر", "Indicator name"),
                    formula.label,
                    (label) => calc({ label }),
                  )}
                  {pick(
                    t("القيمة الأولى", "First metric"),
                    formula.left,
                    terms,
                    (left) => calc({ left }),
                  )}
                  {pick(
                    t("العملية", "Operation"),
                    formula.op,
                    ["+", "−", "×", "÷", "÷ × 100"],
                    (op) => calc({ op }),
                  )}
                  {pick(
                    t("القيمة الثانية", "Second metric"),
                    formula.right,
                    terms,
                    (right) => calc({ right }),
                  )}
                </div>
                {c.formula ? (
                  <p>
                    {metrics[8]![2]} = {metrics[8]![1]}{" "}
                    <button
                      onClick={() => {
                        inspect(0);
                        update({ formula: undefined });
                      }}
                    >
                      {t("حذف المؤشر", "Remove indicator")}
                    </button>
                  </p>
                ) : (
                  <button onClick={() => calc({})}>
                    {t("إضافة المؤشر", "Add indicator")}
                  </button>
                )}
                <h3>{t("قاموس المصطلحات", "Glossary")}</h3>
                {d.a.method.map(([l, v]) => (
                  <details key={l}>
                    <summary>{l}</summary>
                    {v}
                  </details>
                ))}
                {!props.offline && (
                  <p>
                    {t(
                      "من قائمة المتصفح اختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية.",
                      "From the browser menu choose Install app or Add to Home Screen.",
                    )}
                  </p>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
