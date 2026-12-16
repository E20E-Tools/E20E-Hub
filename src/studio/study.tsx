import { Workspace } from "./workspace-lab";
import { Charts } from "./strategy-charts";
import { strategy } from "@/lib/transformation";
import { word } from "@/lib/lab-word";
import { Command } from "./command";
import { insights } from "@/lib/command";
import { useMemo, useEffect, useState, useRef, type ReactNode } from "react";
import {
  Download,
  FileUp,
  ChevronRight,
  ChevronLeft,
  Copy,
  Trash2,
  ShieldCheck,
} from "lucide-react";
import { readAmount, scenarios } from "@/lib/enterprise-lab";
import {
  studySchema,
  newStudy,
  affected,
  budget,
  review,
  type Plan,
  type App,
  type Study,
} from "@/lib/lab-study";
import { analysis } from "@/lib/lab-report";
import {
  download,
  readSheet,
  inventory,
  excel,
  sampleRows,
  slides,
  type Sheet,
} from "@/lib/lab-files";
import { currencies } from "@/lib/lab-study";
import { decision, redact } from "@/lib/muhaki";
import { unseal } from "@/lib/lab-vault";
import {
  Controls,
  Domain,
  Advisor,
  Uncertainty,
  Matrix,
  Roadmap,
} from "./muhaki";
import { Twin } from "./twin";
import "./study.css";

function NumberBox({
  label,
  value,
  on,
  min = 0,
  max = 1e13,
  integer = false,
}: {
  label: string;
  value: number;
  on: (n: number) => void;
  min?: number;
  max?: number;
  integer?: boolean;
}) {
  const [draft, edit] = useState<string | null>(null);
  const n = readAmount(draft ?? String(value)),
    bad = n === null || n < min || n > max || (integer && !Number.isInteger(n));
  return (
    <label>
      {label}
      <input
        dir="ltr"
        inputMode={integer ? "numeric" : "decimal"}
        value={draft ?? String(value)}
        aria-invalid={bad}
        onChange={(e) => {
          const v = e.target.value;
          edit(v);
          const x = readAmount(v);
          if (
            x !== null &&
            x >= min &&
            x <= max &&
            (!integer || Number.isInteger(x))
          )
            on(x);
        }}
        onBlur={() => edit(null)}
      />
      {bad && (
        <small role="alert">
          {min} – {max} · ↶ {value}
        </small>
      )}
    </label>
  );
}
function Table({ sheet }: { sheet: Sheet }) {
  return (
    <div className="dl-scroll">
      <table>
        <thead>
          <tr>
            {sheet.rows[0]?.map((v, i) => (
              <th key={i}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.slice(1).map((row, k) => (
            <tr key={k}>
              {row.map((v, j) => (
                <td key={j}>
                  <bdi
                    className={
                      /^[\u061c\u200e\u200f+−-]*[0-9٠-٩][0-9٠-٩,٬.٫%٪\u061c\u200e\u200f]*$/.test(
                        String(v),
                      )
                        ? "dl-amount"
                        : undefined
                    }
                  >
                    {v}
                  </bdi>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function StudyLab({
  language,
  images,
}: {
  language: "ar" | "en";
  images?: Record<string, string>;
}) {
  const ar = language === "ar",
    dir = ar ? "rtl" : "ltr",
    t = (a: string, b: string) => (ar ? a : b);
  const robot = (bot: string) => images?.[bot] ?? "/family/" + bot + ".webp";
  const [panel, switchPanel] = useState(0);
  const [mounted, mount] = useState(false);
  useEffect(() => {
    mount(true);
    date(new Date().toLocaleDateString("sv-SE"));
  }, []);
  const [s, set] = useState<Study>(() => newStudy()),
    [step, go] = useState(0),
    [example, choose] = useState(0),
    [focus, select] = useState(0),
    [message, say] = useState(""),
    [mode, setMode] = useState(0),
    [logo, brand] = useState(""),
    [previous, compare] = useState<Study | null>(null),
    [busy, wait] = useState(false);
  const [stamp, date] = useState(""),
    [average, basis] = useState(false);
  const root = useRef<HTMLElement>(null);

  const [past, history] = useState<Study[]>([]),
    [future, forward] = useState<Study[]>([]);
  const [night, darken] = useState(false),
    [mask, anonymise] = useState(false),
    [showcase, present] = useState(false),
    [quick, simple] = useState(false);
  const [secret, password] = useState(""),
    [revision, bump] = useState(0);
  const snapshot = useMemo(
    () => ({ ...s, issued: stamp, sample: example }),
    [s, stamp, example],
  );
  function patch(p: Partial<Study>) {
    history((a) => [...a.slice(-39), s]);
    forward([]);
    set((old) => ({ ...old, ...p }));
  }
  function travel(back: boolean) {
    const stack = back ? past : future,
      v = stack.at(-1);
    if (!v) return;
    if (back) {
      forward([...future, s]);
      history(stack.slice(0, -1));
    } else {
      history([...past, s]);
      forward(stack.slice(0, -1));
    }
    set(v);
    select(0);
  }
  const d = useMemo(() => decision(s, t, ar), [s, ar]);
  const ctx = { d, s, t, patch };
  const safe = mask || showcase;
  const reportStudy = useMemo(() => (safe ? redact(s) : s), [safe, s]);
  const report = useMemo(
    () => (safe ? decision(reportStudy, t, ar) : d),
    [reportStudy, safe, d, ar],
  );
  const current = useMemo(() => insights(s, t, d), [s, d, ar]);
  const filtered = useMemo(
    () => (safe ? insights(reportStudy, t, report) : current),
    [reportStudy, report, current, safe, ar],
  );
  const transformTitle = t("تقرير التحول المؤسسي", "Transformation report");
  const custom =
    mode === 13
      ? strategy(reportStudy, t, report.a.cash, safe ? s : undefined)
      : filtered.packs[mode - 4];
  const heading = mode === 13 ? transformTitle : filtered.titles[mode - 4];
  const jump = (k: number) => {
    switchPanel(13);
    go(k);
    say("");
    root.current?.scrollIntoView({ block: "start" });
  };
  const {
    sheets,
    method,
    riskRows,
    scores,
    topic,
    modules,
    name,
    results,
    r,
    cash,
    fmt,
    next,
    blocking,
  } = d.a;
  const plan = s.plans[s.pick]!,
    { count, cost } = budget(s),
    rows = s.rows,
    app = rows[focus] ?? rows[0];
  const update = (p: Partial<Plan>) =>
    patch({
      plans: s.plans.map((a, k) => (k === s.pick ? { ...a, ...p } : a)),
    });
  const labels = t(
    "مؤسستي|الوضع الحالي|السيناريوهات|المحاكاة|التوصيات",
    "Organisation|Portfolio|Scenarios|Simulation|Recommendations",
  ).split("|");
  const amounts = (v: number) =>
    cash(Math.round(v * 100) / 100) + " " + s.currency;
  const buttons = (
    options: string[],
    value: number,
    fn: (k: number) => void,
  ) => (
    <div className="dl-options">
      {options.map((label, k) => (
        <button key={k} aria-pressed={value === k} onClick={() => fn(k)}>
          {label}
        </button>
      ))}
    </div>
  );
  const field = (
    key:
      | "problem"
      | "evidence"
      | "org"
      | "sector"
      | "author"
      | "classification"
      | "reference",
    label: string,
  ) => (
    <label>
      {label}
      <input
        maxLength={90}
        value={s[key]}
        onChange={(e) => patch({ [key]: e.target.value })}
      />
    </label>
  );
  const ask = () =>
    window.confirm(
      t(
        "سيُستبدل العمل الحالي. هل تريد المتابعة؟",
        "Replace the current study?",
      ),
    );
  function replace(value: Study, ex = -1) {
    if (value.studio || panel!==13) switchPanel(0);
    history([]);
    forward([]);
    bump((k) => k + 1);
    setMode(0);
    password("");
    set(value);
    choose(value.sample ?? ex);
    brand("");
    select(0);
    basis(false);
    compare(null);
    go(0);
    date(value.issued ?? new Date().toLocaleDateString("sv-SE"));
  }
  function portfolio(data: App[]) {
    if (
      (rows.length || s.plans.some((p) => p.targets)) &&
      !window.confirm(
        t(
          "سيُستبدل السجل وتعود السيناريوهات إلى النسب. متابعة؟",
          "Replace inventory and revert scenarios to rates?",
        ),
      )
    )
      return;
    select(0);
    patch({
      ...(s.studio
        ? {
            studio: {
              ...s.studio,
              target: undefined, futureUnits:undefined,
              root: "",
              departments: [],
              sector: -1,
              change: 0,
            },
          }
        : {}),
      verified: false,
      rows: data,
      plans: s.plans.map((p) => ({ ...p, targets: null })),
    });
  }
  async function run(fn: () => Promise<void>) {
    wait(true);
    say("");
    try {
      await fn();
    } catch {
      say(
        t(
          "تعذّر التنفيذ. راجع الملف والاعتماديات أو أدخل كلمة المرور في «دراساتي».",
          "Check file format and dependencies or enter the password in My studies.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  const upload = (
    label: string,
    accept: string,
    fn: (file: File) => Promise<void>,
  ) => (
    <label className="dl-file">
      <FileUp size={16} />
      {label}
      <input
        type="file"
        disabled={busy}
        accept={accept}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void run(() => fn(f));
        }}
      />
    </label>
  );
  async function read(file: File) {
    if (file.size > 8000000) throw Error();
    return unseal(await file.text(), secret);
  }
  const answers = s.answers[s.module]!;
  const linked = app ? affected(rows, [app.name]) : [];
  const meta = safe
    ? ["MUHAKI", stamp, s.currency].join(" · ")
    : [
        s.org ||
          (example >= 0
            ? scenarios[example]!.name[ar ? 0 : 1]
            : t("مؤسستي", "My organisation")),
        s.sector,
        s.author,
        s.reference,
        s.classification,
        s.command?.client,
        s.command?.branch,
        s.command?.edition,
        s.command?.signature,
        stamp,
        s.currency,
      ]
        .filter(Boolean)
        .join(" · ");
  const base = report.a.sheets;
  const selected =
    custom ??
    (mode === 3
      ? report.details
      : mode === 2
        ? [
            ...base.filter((_, i) => i !== 4),
            report.recommended,
            report.findings,
            report.simulation,
            report.domain,
            report.roadmap,
            ...(rows.length
              ? [
                  report.timeSheet,
                  {
                    title: t("سجل التطبيقات", "Application inventory"),
                    rows: [
                      [
                        t("التطبيق", "Application"),
                        t("المستخدمون", "Users"),
                        t("الحالة", "Status"),
                        t("حرج", "Critical"),
                        t("يعتمد على", "Depends on"),
                      ],
                      ...reportStudy.rows.map((x) => [
                        x.name,
                        x.users,
                        x.status === "legacy"
                          ? t("قديم", "Legacy")
                          : x.status === "duplicate"
                            ? t("مكرر", "Duplicate")
                            : t("حالي", "Current"),
                        x.critical ? t("نعم", "Yes") : t("لا", "No"),
                        x.depends || "—",
                      ]),
                    ],
                  },
                  {
                    title: t(
                      "ارتباطات الأعمال والتقنية",
                      "Business and technology mapping",
                    ),
                    rows: [
                      [
                        t("التطبيق", "Application"),
                        t("الهدف", "Goal"),
                        t("القدرة", "Capability"),
                        t("العملية", "Process"),
                        t("البيانات", "Data"),
                        t("التقنية", "Technology"),
                      ],
                      ...reportStudy.rows.map((x) =>
                        [
                          x.name,
                          x.goal,
                          x.capability,
                          x.process,
                          x.data,
                          x.tech,
                        ].map((v) => v || "—"),
                      ),
                    ],
                  },
                ].slice(0, safe ? 2 : 3)
              : []),
          ]
        : mode === 0
          ? base.slice(0, 1)
          : [...base.slice(0, 4), report.roadmap]);

  const reports = selected.flatMap((sheet) => {
    const pages: Sheet[] = [];
    const limit =
      sheet === report.roadmap ? 5 : sheet.rows[0]!.length > 4 ? 8 : 10;
    for (let n = 1; n < sheet.rows.length; n += limit)
      pages.push({
        title: sheet.title,
        rows: [sheet.rows[0]!, ...sheet.rows.slice(n, n + limit)],
      });
    return pages;
  });
  const reportData = [
    {
      title: t("بيانات الدراسة", "Study details"),
      rows: [
        [t("الدراسة", "Study"), "E20E.Tools"],
        [mode === 13 ? transformTitle : topic.title, meta],
        [
          t("المدة بالسنوات", "Years"),
          mode === 13 ? (s.studio?.years ?? 3) : s.years,
        ],
      ],
    },
    ...selected,
  ];
  const score = fmt(scores[s.module] ?? null, "%");
  const cards = (pairs: [string, ReactNode][]) => (
    <div className="dl-cards">
      {pairs.map(([label, v]) => (
        <div key={label}>
          <small title={method.find(([term]) => term === label)?.[1]}>
            {label}
          </small>
          <strong dir="auto">{v}</strong>
        </div>
      ))}
    </div>
  );
  const options = buttons(
    s.plans.map((_, k) => name(k)),
    s.pick,
    (k) => patch({ pick: k }),
  );
  const advisor = (bot: string, advice: string) => (
    <div className="dl-advice">
      <img alt="" src={robot(bot)} />
      <div>
        <strong>{bot}</strong>
        <p>{advice}</p>
      </div>
    </div>
  );
  return (
    <main
      className={
        "dl mu tr-root" +
        (night ? " mu-night" : "") +
        (showcase ? " mu-show" : "")
      }
      dir={dir}
      ref={root}
      data-ready={mounted}
    >
      {showcase ? (
        <article className="dl-screen mu-present">
          <button onClick={() => present(false)}>
            {t("إنهاء العرض", "Exit presentation")}
          </button>
          <h1>MUHAKI · {s.currency}</h1>
          <Table sheet={filtered.dashboard} />
          <Table sheet={report.recommended} />
          <Table sheet={base[1]!} />
          <Table sheet={report.findings} />
        </article>
      ) : (
        <div className="dl-screen">
          <div className="dl-hero">
            <div>
              <a href="/#enterprise-lab">
                E20E.Tools &nbsp; / &nbsp;{" "}
                {t("الحاسبة السريعة", "Quick calculator")} ↗
              </a>
              <h1>
                {t("محاكي", "MUHAKI")}{" "}
                <small>
                  7.0 · {t("مختبر المؤسسة الرقمية", "Digital Enterprise Lab")}
                </small>
              </h1>
              <p>
                {t(
                  "اكتشف مؤسستك، اختبر قراراتك، وصمّم مستقبلها.",
                  "Explore your enterprise, test decisions and design its future.",
                )}
              </p>
              <div className="dl-actions">
                <button
                  onClick={() =>
                    download(
                      new Blob(
                        [
                          JSON.stringify(
                            { ...s, issued: stamp, sample: example },
                            null,
                            2,
                          ),
                        ],
                        {
                          type: "application/json",
                        },
                      ),
                      "E20E-study.json",
                    )
                  }
                >
                  <Download size={16} />
                  {t("حفظ الدراسة JSON", "Save study JSON")}
                </button>
                {!images && (
                  <a href="/E20E-Lab.html" download="E20E-Lab.html">
                    <Download size={16} />
                    {t("نسخة دون إنترنت", "Offline lab")}
                  </a>
                )}
                {upload(t("فتح دراسة", "Open study"), ".json", async (f) => {
                  const data = await read(f);
                  if (ask()) replace(data);
                })}
                <button
                  onClick={() => {
                    if (ask())
                      replace({
                        ...newStudy(),
                        count: 1,
                        cost: 0,
                        plans: newStudy().plans.map((p) => ({
                          ...p,
                          investment: 0,
                        })),
                        answers: newStudy().answers.map(() => [-1, -1, -1]),
                      });
                  }}
                >
                  {t("دراسة جديدة", "New study")}
                </button>
              </div>
            </div>
            <img src={robot("Archi")} alt="Archi" />
          </div>
          <div className="dl-note">
            <ShieldCheck size={18} />
            {t(
              "حفظ JSON العادي غير مشفّر. للتشفير والحفظ التلقائي افتح «دراساتي». الشعار لا يُحفظ. إخفاء الأسماء يخص التقارير فقط.",
              "Standard JSON is unencrypted. Use My studies for encryption and autosave. Logos are excluded. Masking applies to reports only.",
            )}
          </div>
          <Controls
            s={snapshot}
            t={t}
            open={replace}
            back={!!past.length}
            forward={!!future.length}
            undo={() => travel(true)}
            redo={() => travel(false)}
            night={night}
            toggleNight={() => darken(!night)}
            present={() => present(true)}
            mask={mask}
            toggleMask={() => anonymise(!mask)}
            quick={quick}
            changeMode={() => simple(!quick)}
            jump={jump}
            lockedKey={secret}
            password={password}
            revision={revision}
          />
          {!quick && panel !== 13 ? (
            <Workspace
              key={"workspace-" + revision}
              {...ctx}
              s={snapshot}
              robot={robot}
              page={panel}
              go={switchPanel}
              open={replace}
              mask={mask}
              classic={() => jump(0)}
              report={() => {
                setMode(13);
                jump(4);
                requestAnimationFrame(() =>
                  root.current
                    ?.querySelector("#mc-reports")
                    ?.scrollIntoView({ block: "center" }),
                );
              }}
            />
          ) : (
            <>
              {!quick && (
                <button className="tr-return" onClick={() => switchPanel(0)}>
                  {t(
                    "العودة لمساحة التحول",
                    "Back to transformation workspace",
                  )}
                </button>
              )}
              {!quick && (
                <Command
                  key={"command-" + revision}
                  {...ctx}
                  model={current}
                  robot={robot}
                  portfolio={portfolio}
                  reports={(i) => {
                    setMode(i);
                    jump(4);
                    requestAnimationFrame(() =>
                      root.current
                        ?.querySelector("#mc-reports")
                        ?.scrollIntoView({ block: "center" }),
                    );
                  }}
                  offline={!!images}
                />
              )}
              <nav>
                {labels.map((l, k) => (
                  <button
                    key={l}
                    aria-current={k === step ? "step" : undefined}
                    onClick={() => jump(k)}
                  >
                    <span>0{k + 1}</span>
                    {l}
                  </button>
                ))}
              </nav>
              {example >= 0 && (
                <div className="dl-notice">
                  {t("تستخدم مثالًا افتراضيًا", "Sample study")} ·{" "}
                  {scenarios[example]!.name[ar ? 0 : 1]} ·{" "}
                  {t(
                    "التكاليف والافتراضات قابلة للتعديل",
                    "Editable costs and assumptions",
                  )}
                </div>
              )}
              <article key={step}>
                {step >= 2 && (
                  <details className="mu-glossary">
                    <summary>{t("دليل المؤشرات", "Metric guide")}</summary>
                    {method.map(([l, v]) => (
                      <p key={l}>
                        <b>{l}</b> · {v}
                      </p>
                    ))}
                  </details>
                )}
                {step === 0 && (
                  <>
                    <h2>
                      {t(
                        "ابدأ بمؤسستك أو بمثال",
                        "Start with your organisation or a sample",
                      )}
                    </h2>
                    {buttons(
                      [
                        t("مؤسستي", "My organisation"),
                        ...scenarios.map((m) => m.name[ar ? 0 : 1]),
                      ],
                      example + 1,
                      (k) => {
                        if (k === example + 1 || !ask()) return;
                        const value = newStudy(Math.max(0, k - 1));
                        if (!k) {
                          value.count = 1;
                          value.cost = 0;
                          value.answers[0] = [-1, -1, -1];
                          value.plans.forEach((p) => (p.investment = 0));
                        }
                        replace(value, k - 1);
                      },
                    )}
                    <div className="dl-fields">
                      {field("org", t("اسم المؤسسة", "Organisation"))}
                      {field("sector", t("القطاع", "Sector"))}
                      <label>
                        {t("العملة دون تحويل", "Currency (no conversion)")}
                        <select
                          value={s.currency}
                          onChange={(e) =>
                            patch({
                              currency: e.target.value as Study["currency"],
                            })
                          }
                        >
                          {currencies.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="dl-fields">
                      {field(
                        "problem",
                        t("المشكلة أو الهدف", "Problem or goal"),
                      )}
                      {field("evidence", t("مصدر البيانات", "Evidence source"))}
                      <label>
                        <input
                          type="checkbox"
                          checked={s.verified ?? false}
                          onChange={(e) =>
                            patch({ verified: e.target.checked })
                          }
                        />
                        {t(
                          "راجعت البيانات والافتراضات",
                          "I reviewed the inputs and assumptions",
                        )}
                      </label>
                    </div>
                    <h2>{t("اختر مجال التقييم", "Select an assessment")}</h2>
                    <p>
                      {t(
                        "لكل مجال أسئلة وحساب مستقل. تظل مقارنة البدائل خاصة بمحفظة التطبيقات.",
                        "Each domain has its own assessment and model. Scenario comparisons cover the application portfolio.",
                      )}
                    </p>
                    <div className="dl-topics">
                      {modules.map((m, k) => (
                        <button
                          key={m.bot}
                          aria-pressed={s.module === k}
                          onClick={() => patch({ module: k })}
                        >
                          <img src={robot(m.bot)} alt="" />
                          <span>
                            <small>
                              {m.bot} · {fmt(scores[k] ?? null, "%")}
                            </small>
                            {m.title}
                          </span>
                        </button>
                      ))}
                    </div>
                    <h3>
                      {topic.title} · {score}
                    </h3>
                    {topic.questions.map((q, k) => (
                      <div className="dl-question" key={q}>
                        {q}
                        {buttons(
                          t(
                            "بلا إجابة|لا|جزئيًا|نعم",
                            "Unanswered|No|Partly|Yes",
                          ).split("|"),
                          answers[k]! + 1,
                          (v) =>
                            patch({
                              answers: s.answers.map((a, j) =>
                                j === s.module
                                  ? a.map((n, x) => (x === k ? v - 1 : n))
                                  : a,
                              ),
                            }),
                        )}
                      </div>
                    ))}
                    {advisor(topic.bot, topic.task)}
                    {!quick && <Domain {...ctx} />}
                  </>
                )}
                {step === 1 && (
                  <>
                    <h2>{t("محفظة التطبيقات", "Application portfolio")}</h2>
                    {!rows.length && (
                      <>
                        {buttons(
                          [
                            t("الإجمالي السنوي", "Annual total"),
                            t("متوسط التطبيق", "Average per app"),
                          ],
                          +average,
                          (k) => basis(!!k),
                        )}
                        <div className="dl-fields">
                          <NumberBox
                            integer
                            min={1}
                            max={1e9}
                            label={t("عدد التطبيقات", "Applications")}
                            value={s.count}
                            on={(n) =>
                              patch({
                                count: n,
                                cost: average
                                  ? Math.min(1e13, (s.cost * n) / s.count)
                                  : s.cost,
                              })
                            }
                          />
                          <NumberBox
                            label={
                              (average
                                ? t(
                                    "متوسط التكلفة السنوية",
                                    "Average annual cost",
                                  )
                                : t(
                                    "تكلفة المحفظة السنوية",
                                    "Annual portfolio cost",
                                  )) +
                              " · " +
                              s.currency
                            }
                            max={average ? 1e13 / s.count : 1e13}
                            value={
                              average
                                ? Math.round((cost / count) * 100) / 100
                                : cost
                            }
                            on={(n) => patch({ cost: average ? n * count : n })}
                          />
                        </div>
                      </>
                    )}
                    {cards([
                      [t("التطبيقات", "Applications"), count],
                      [t("الإنفاق السنوي", "Annual spend"), amounts(cost)],
                      [
                        t("متوسط التطبيق", "Cost per app"),
                        amounts(cost / count),
                      ],
                    ])}
                    <h3>{t("الوضع المتقدم · Excel", "Advanced · Excel")}</h3>
                    <p>
                      {t(
                        "استخدم القالب حتى 500 تطبيق و3 ميجابايت. البيانات المستوردة تحل محل الإجماليات في الحساب. اكتب الأرقام دون معادلات، وافصل أسماء الاعتماديات بعلامة ;",
                        "Use the template for up to 500 applications and 3 MB. Imported costs override quick totals. Use numeric cells without formulas and separate dependencies with ;",
                      )}
                    </p>
                    <div className="dl-actions">
                      <button
                        onClick={() =>
                          run(() =>
                            excel(
                              [inventory(sampleRows)],
                              "E20E-Template",
                              false,
                            ),
                          )
                        }
                      >
                        {t("تحميل قالب Excel", "Download Excel template")}
                      </button>
                      {upload(
                        t("استيراد Excel", "Import Excel"),
                        ".xlsx",
                        async (f) => portfolio(await readSheet(f)),
                      )}
                      <button onClick={() => portfolio(sampleRows)}>
                        {t("تجربة سجل نموذجي", "Try sample inventory")}
                      </button>
                      {!!rows.length && (
                        <button onClick={() => portfolio([])}>
                          {t("العودة للإجماليات", "Use quick totals")}
                        </button>
                      )}
                    </div>
                    <details>
                      <summary>
                        {t(
                          "حقول القالب ومؤشرات المراجعة",
                          "Template and review rules",
                        )}
                      </summary>
                      <p>
                        {t(
                          "name اسم فريد، cost تكلفة سنوية، users عدد المستخدمين، critical حرج yes/no، status الحالة current/legacy/duplicate. بقية الأعمدة للهدف والقدرة والعملية والبيانات والتقنية والاعتماديات. تكرار العملية مؤشر للتشابه فقط. تظهر التكلفة المرتفعة إذا تجاوزت المتوسط وكانت تكلفة المستخدم فوق الوسيط أو دون مستخدمين.",
                          "Unique name, annual cost, users, critical yes/no, status current/legacy/duplicate. Remaining fields describe goals, capabilities, processes, data, technology and dependencies. Shared process suggests overlap. High spend flags above-average cost with no users or above-median cost per user.",
                        )}
                      </p>
                    </details>
                    {app && (
                      <>
                        <h3>
                          {t(
                            "التوأم الرقمي · أثر إيقاف تطبيق",
                            "Digital twin · retirement impact",
                          )}
                        </h3>
                        <label>
                          {t("التطبيق قيد المراجعة", "Review application")}
                          <select
                            value={focus}
                            onChange={(e) => select(+e.target.value)}
                          >
                            {rows.map((a, k) => (
                              <option key={a.name} value={k}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        {!quick && (
                          <>
                            <Matrix {...ctx} index={focus} select={select} />
                            <Twin
                              {...ctx}
                              index={focus}
                              select={select}
                              src={robot("Mimari")}
                            />
                          </>
                        )}
                        <div className="dl-chain">
                          {[
                            t("الهدف", "Goal"),
                            t("القدرة", "Capability"),
                            t("العملية", "Process"),
                            t("التطبيق", "App"),
                            t("البيانات", "Data"),
                            t("التقنية", "Technology"),
                          ].map((l, k) => (
                            <div key={k}>
                              <small>{l}</small>
                              {[
                                app.goal,
                                app.capability,
                                app.process,
                                app.name,
                                app.data,
                                app.tech,
                              ][k] || "—"}
                            </div>
                          ))}
                        </div>
                        {cards([
                          [
                            t("التطبيقات المتأثرة", "Affected apps"),
                            linked.length,
                          ],
                          [
                            t(
                              "مجموع المستخدمين مع التكرار",
                              "User seats incl. overlaps",
                            ),
                            linked.reduce((v, a) => v + a.users, 0),
                          ],
                          [
                            t("تكلفة النطاق المتأثر", "Affected spend"),
                            amounts(linked.reduce((v, a) => v + a.cost, 0)),
                          ],
                        ])}
                        <p
                          className={
                            linked.some((a) => a.critical) ? "dl-warn" : ""
                          }
                        >
                          {t(
                            "الأثر المباشر وغير المباشر",
                            "Direct and indirect impact",
                          )}{" "}
                          ·{" "}
                          {linked
                            .map(
                              (a) =>
                                a.name +
                                " (" +
                                (a.process || "—") +
                                ")" +
                                (a.critical ? t(" حرج", " Critical") : ""),
                            )
                            .join(" · ")}
                        </p>
                        <Table
                          sheet={{
                            title: "",
                            rows: [
                              [
                                t("التطبيق", "App"),
                                t("التكلفة", "Cost"),
                                t("المستخدمون", "Users"),
                                t("لكل مستخدم", "Per user"),
                                t("يعتمد على", "Depends on"),
                                t("المراجعة", "Review"),
                              ],
                              ...rows.map((a) => {
                                const q = review(rows, a);
                                return [
                                  a.name,
                                  cash(a.cost),
                                  a.users,
                                  fmt(q.userCost),
                                  a.depends || "—",
                                  [
                                    a.critical && t("حرج", "Critical"),
                                    q.duplicate && t("تشابه", "Overlap"),
                                    q.high && t("تكلفة عالية", "High cost"),
                                    a.status === "legacy" &&
                                      t("تحديث", "Modernise"),
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") || "—",
                                ];
                              }),
                            ],
                          }}
                        />
                      </>
                    )}
                    {advisor("Marji", modules[0]!.task)}
                  </>
                )}
                {step === 2 && (
                  <>
                    <h2>{t("افتراضات الدراسة", "Study assumptions")}</h2>
                    <div className="dl-fields">
                      <label>
                        {t("مدة الدراسة بالسنوات", "Years")}
                        <select
                          value={s.years}
                          onChange={(e) =>
                            patch({ years: +e.target.value === 3 ? 3 : 5 })
                          }
                        >
                          <option>3</option>
                          <option>5</option>
                        </select>
                      </label>
                      {(["growth", "inflation", "discount"] as const).map(
                        (key, k) => (
                          <NumberBox
                            key={key}
                            label={
                              [
                                t("نمو التكلفة السنوي", "Baseline growth"),
                                t("تضخم التشغيل", "Running cost inflation"),
                                t("معدل الخصم", "Discount rate"),
                              ][k] + " %"
                            }
                            value={s[key]}
                            integer
                            max={50}
                            on={(v) => patch({ [key]: v })}
                          />
                        ),
                      )}
                    </div>
                    <h3>
                      {t("تعديل السيناريو المفضّل", "Edit preferred scenario")}
                    </h3>
                    {options}
                    <div className="dl-fields" key={s.pick}>
                      <label>
                        {t("اسم السيناريو", "Scenario name")}
                        <input
                          maxLength={48}
                          placeholder={name(s.pick)}
                          value={plan.name}
                          onChange={(e) => update({ name: e.target.value })}
                        />
                      </label>
                      <NumberBox
                        label={t("استثمار أولي", "Upfront investment")}
                        value={plan.investment}
                        on={(investment) => update({ investment })}
                      />
                      <NumberBox
                        label={t("تشغيل سنوي إضافي", "Additional annual cost")}
                        value={plan.ongoing}
                        on={(ongoing) => update({ ongoing })}
                      />
                      <NumberBox
                        integer
                        max={12}
                        label={t(
                          "تأخير التوفير بالأشهر",
                          "Savings delay (months)",
                        )}
                        value={plan.delay}
                        on={(delay) => update({ delay })}
                      />
                    </div>
                    {!!rows.length &&
                      buttons(
                        [
                          t("نسبة تقديرية", "Estimate by rate"),
                          t("تحديد التطبيقات", "Select applications"),
                        ],
                        plan.targets ? 1 : 0,
                        (k) => update({ targets: k ? [] : null }),
                      )}
                    {!plan.targets ? (
                      <label>
                        {t("الإيقاف المستهدف", "Retirement target")} ·{" "}
                        {plan.rate}% · {r.retired} / {count}
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={plan.rate}
                          onChange={(e) => update({ rate: +e.target.value })}
                        />
                      </label>
                    ) : (
                      <div className="dl-checks">
                        {rows.map((a) => (
                          <label key={a.name}>
                            <input
                              type="checkbox"
                              disabled={a.critical}
                              checked={plan.targets!.includes(a.name)}
                              onChange={(e) =>
                                update({
                                  targets: e.target.checked
                                    ? [...plan.targets!, a.name]
                                    : plan.targets!.filter((n) => n !== a.name),
                                })
                              }
                            />
                            {a.name} · {cash(a.cost)}{" "}
                            {a.critical && t("حرج", "Critical")}
                          </label>
                        ))}
                      </div>
                    )}
                    <p>
                      {t(
                        "الاستثمار والتشغيل الإضافي يُحتسبان حتى عند نسبة صفر. لا تعني النسب اعتماد إيقاف أي تطبيق.",
                        "Upfront and operating costs apply even at zero savings. Rates do not authorise individual retirements.",
                      )}
                    </p>
                    <div className="dl-actions">
                      <button
                        disabled={s.plans.length >= 6}
                        onClick={() =>
                          patch({
                            plans: [
                              ...s.plans,
                              {
                                ...plan,
                                name: (
                                  name(s.pick) +
                                  " · " +
                                  (s.plans.length + 1)
                                ).slice(0, 160),
                              },
                            ],
                            pick: s.plans.length,
                          })
                        }
                      >
                        <Copy size={15} />
                        {t("نسخ السيناريو", "Duplicate scenario")}
                      </button>
                      <button
                        disabled={s.plans.length === 1}
                        onClick={() =>
                          patch({
                            plans: s.plans.filter((_, k) => k !== s.pick),
                            pick: 0,
                          })
                        }
                      >
                        <Trash2 size={15} />
                        {t("حذف السيناريو", "Remove scenario")}
                      </button>
                    </div>
                    {advisor(
                      "Mizani",
                      t("صافي السنة الأولى", "First-year net") +
                        " · " +
                        amounts(r.flows[0]!.cumulative),
                    )}
                    <h2>{t("تقييم المخاطر", "Risk assessment")}</h2>
                    <p>
                      {t(
                        "القيم الابتدائية 3 من 5 للتوضيح. عدّل الاحتمال والأثر لكل خطر.",
                        "Initial 3/5 values are illustrative. Rate likelihood and impact for each risk.",
                      )}
                    </p>
                    {s.risks.map((risk, k) => (
                      <div key={k} className="dl-risk">
                        <strong>
                          {riskRows.find((a) => a.k === k)!.label}
                        </strong>
                        {(["likelihood", "impact"] as const).map((key, j) => (
                          <label key={key}>
                            {j
                              ? t("الأثر", "Impact")
                              : t("الاحتمال", "Likelihood")}
                            <select
                              value={risk[key]}
                              onChange={(e) =>
                                patch({
                                  risks: s.risks.map((v, i) =>
                                    i === k
                                      ? { ...v, [key]: +e.target.value }
                                      : v,
                                  ),
                                })
                              }
                            >
                              {[1, 2, 3, 4, 5].map((v) => (
                                <option key={v}>{v}</option>
                              ))}
                            </select>
                          </label>
                        ))}
                        <b>{risk.impact * risk.likelihood}/25</b>
                      </div>
                    ))}
                  </>
                )}
                {step === 3 && (
                  <>
                    <h2>
                      {t("لوحة القرار", "Decision dashboard")} · {s.currency}
                    </h2>
                    {options}
                    {cards([
                      [t("صافي الفترة", "Horizon net"), cash(r.net)],
                      ["ROI", fmt(r.roi, "%")],
                      ["NPV", cash(r.npv)],
                      [t("أشهر الاسترداد", "Payback months"), fmt(r.payback)],
                      [t("النمو المتجنب", "Avoided growth"), cash(r.avoided)],
                      [t("المتبقي", "Remaining"), r.remaining],
                    ])}
                    <h3>
                      {t("التكلفة الكلية للملكية", "Total cost of ownership")} ·{" "}
                      {s.years} {t("سنوات", "years")}
                    </h3>
                    {[r.baseline, ...results.map((x) => x.tco)].map((v, k) => (
                      <button
                        className="dl-bar"
                        key={k}
                        disabled={!k}
                        aria-pressed={k === s.pick + 1}
                        onClick={() => patch({ pick: k - 1 })}
                      >
                        <span>
                          {k ? name(k - 1) : t("قبل التغيير", "Baseline")}
                        </span>
                        <meter
                          min={0}
                          max={Math.max(
                            1,
                            r.baseline,
                            ...results.map((x) => x.tco),
                          )}
                          value={Math.max(v, 0)}
                        />
                        <b>{cash(v)}</b>
                      </button>
                    ))}
                    <Table sheet={sheets[1]!} />
                    <h3>{t("التدفق التراكمي", "Cumulative cash flow")}</h3>
                    <div className="dl-flow">
                      {[
                        -plan.investment,
                        ...r.flows.map((f) => f.cumulative),
                      ].map((v, k) => (
                        <div key={k}>
                          <small>
                            {t("السنة", "Year")} {k}
                          </small>
                          <meter
                            min={0}
                            max={Math.max(
                              1,
                              plan.investment,
                              ...r.flows.map((f) => Math.abs(f.cumulative)),
                            )}
                            value={Math.abs(v)}
                            data-loss={v < 0}
                          />
                          <bdi>{cash(v)}</bdi>
                        </div>
                      ))}
                    </div>
                    <Table sheet={sheets[2]!} />
                    <details>
                      <summary>
                        {t(
                          "المعادلات والافتراضات",
                          "Calculations and assumptions",
                        )}
                      </summary>
                      {method.map(([a, b]) => (
                        <p key={a}>
                          <strong>{a}</strong> · {b}
                        </p>
                      ))}
                    </details>
                    <h3>{t("مصفوفة المخاطر", "Risk matrix")}</h3>
                    <p>
                      {t(
                        "الاحتمال من 5 إلى 1 لأسفل، والأثر من 1 إلى 5 باتجاه القراءة. الرقم عدد المخاطر. مرتفع من 15 ومتوسط من 6.",
                        "Likelihood decreases from 5 to 1 downwards. Impact rises from 1 to 5 across. Counts by cell. High ≥15, moderate ≥6.",
                      )}
                    </p>
                    <div className="dl-map">
                      {Array.from({ length: 25 }, (_, k) => {
                        const l = 5 - Math.floor(k / 5),
                          d = (k % 5) + 1,
                          items = riskRows.filter(
                            (a) => a.l === l && a.d === d,
                          );
                        return (
                          <span
                            key={k}
                            title={items.map((a) => a.label).join(", ")}
                            data-risk={
                              l * d >= 15 ? "high" : l * d >= 6 ? "mid" : "low"
                            }
                          >
                            {items.length || "·"}
                          </span>
                        );
                      })}
                    </div>
                    <Table sheet={sheets[3]!} />
                    {!quick && <Uncertainty {...ctx} />}
                    <div className="dl-actions">
                      {upload(
                        t("مقارنة بدراسة سابقة", "Compare saved study"),
                        ".json",
                        async (f) => {
                          const v = await read(f);
                          compare(v);
                        },
                      )}
                    </div>
                    {previous && (
                      <>
                        {previous.currency !== s.currency ||
                        previous.years !== s.years ? (
                          <p role="alert">
                            {t(
                              "وحّد المدة والعملة للمقارنة.",
                              "Match the currency and horizon to compare.",
                            )}
                          </p>
                        ) : (
                          <Table
                            sheet={{
                              title: "",
                              rows: [
                                [
                                  t("الدراسة", "Study"),
                                  t("التكلفة السنوية", "Annual cost"),
                                  "TCO",
                                  "NPV",
                                ],
                                ...[previous, s].map((v, k) => {
                                  const m = analysis(v, t, ar);
                                  return [
                                    k
                                      ? t("الحالية", "Current")
                                      : t("السابقة", "Previous"),
                                    cash(budget(v).cost),
                                    cash(m.r.tco),
                                    cash(m.r.npv),
                                  ];
                                }),
                              ],
                            }}
                          />
                        )}
                      </>
                    )}
                    {advisor(
                      "Marsadi",
                      riskRows[0]!.label + " · " + riskRows[0]!.action,
                    )}
                  </>
                )}
                {step === 4 && (
                  <>
                    <h2>
                      {t("التوصيات والتقارير", "Recommendations and reports")}
                    </h2>
                    {options}
                    {advisor(topic.bot, next)}
                    <Table sheet={s.roadmap ? d.roadmap : sheets[4]!} />
                    {!quick && <Roadmap {...ctx} />}
                    <details className="mu-case">
                      <summary>
                        {t("إنشاء دراسة جدوى", "Generate business case")}
                      </summary>
                      <Table sheet={d.recommended} />
                      <button onClick={() => setMode(3)}>
                        {t(
                          "اختيار دراسة الجدوى للتصدير",
                          "Select business case for export",
                        )}
                      </button>
                    </details>
                    <h3>{t("الخطوة التالية", "Next step")}</h3>
                    {scores[s.module] == null ? (
                      <p>
                        {t(
                          "أكمل تقييم الجاهزية للحصول على مسار مناسب.",
                          "Complete the readiness questions for a tailored path.",
                        )}
                      </p>
                    ) : scores[s.module]! < 60 ? (
                      <a href="/courses" target="_blank" rel="noreferrer">
                        {t("ابدأ بالتدريب على", "Start with training in")}{" "}
                        {s.module === 3 ? "FinOps" : "Enterprise Architecture"}{" "}
                        · DT.Guide ↗
                      </a>
                    ) : blocking.length ||
                      riskRows[0]!.value >= 15 ||
                      r.npv < 0 ? (
                      <a
                        href="https://www.taqnia.me/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t(
                          "راجع المخاطر والجدوى مع مستشار",
                          "Review risk and feasibility with an adviser",
                        )}{" "}
                        · TAQNIA ↗
                      </a>
                    ) : (
                      <a
                        href="/enterprise-services"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t(
                          "خطّط لورشة تنفيذ تجريبية",
                          "Plan an implementation workshop",
                        )}{" "}
                        ↗
                      </a>
                    )}
                    <div className="dl-actions">
                      <a href="/courses" target="_blank" rel="noreferrer">
                        {t("تدريب DT.Guide", "DT.Guide courses")} ↗
                      </a>
                      <a
                        href="https://www.taqnia.me/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("استشارات تقنية", "TAQNIA consulting")} ↗
                      </a>
                      <a
                        href="/enterprise-services"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("خدمات التنفيذ", "Implementation services")} ↗
                      </a>
                      <a href="/#catalog" target="_blank" rel="noreferrer">
                        {t("دليل الأدوات", "Tool catalogue")} ↗
                      </a>
                    </div>
                    <div className="dl-fields">
                      {field("author", t("إعداد", "Prepared by"))}
                      {field("reference", t("المرجع", "Reference"))}
                      {field("classification", t("السرية", "Classification"))}
                      <label>
                        {t("تاريخ الإصدار", "Issue date")}
                        <input
                          type="date"
                          value={stamp}
                          onChange={(e) => date(e.target.value)}
                        />
                      </label>
                    </div>
                    <div className="dl-actions">
                      {upload(
                        t(
                          "شعار المؤسسة PNG أو JPG",
                          "Organisation logo PNG or JPG",
                        ),
                        "image/png,image/jpeg",
                        async (f) => {
                          if (
                            f.size > 1000000 ||
                            !["image/png", "image/jpeg"].includes(f.type)
                          )
                            throw Error();
                          const bitmap = await createImageBitmap(f);
                          const canvas = document.createElement("canvas");
                          const scale = Math.min(
                            1,
                            400 / bitmap.width,
                            200 / bitmap.height,
                          );
                          canvas.width = Math.max(1, bitmap.width * scale);
                          canvas.height = Math.max(1, bitmap.height * scale);
                          canvas
                            .getContext("2d")!
                            .drawImage(
                              bitmap,
                              0,
                              0,
                              canvas.width,
                              canvas.height,
                            );
                          bitmap.close();
                          brand(canvas.toDataURL());
                        },
                      )}
                      {logo && (
                        <button onClick={() => brand("")}>
                          {t("حذف الشعار", "Remove logo")}
                        </button>
                      )}
                    </div>
                    <h3>{t("نوع التقرير", "Report type")}</h3>
                    {mask && (
                      <p>
                        {t(
                          "سيُحذف الشعار وتُستبدل أسماء التطبيقات برموز في التصدير.",
                          "Exports omit the logo and replace app names with codes.",
                        )}
                      </p>
                    )}
                    <label id="mc-reports">
                      {t("اختر التقرير", "Select report")}
                      <select
                        value={mode}
                        onChange={(e) => setMode(+e.target.value)}
                      >
                        {[
                          ...t(
                            "تنفيذي|إداري|تفصيلي|دراسة جدوى",
                            "Executive|Management|Detailed|Business case",
                          ).split("|"),
                          ...filtered.titles,
                          transformTitle,
                        ].map((v, i) => (
                          <option key={i} value={i}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                    {buttons(
                      t(
                        "تنفيذي|إداري|تفصيلي|دراسة جدوى",
                        "Executive|Management|Detailed|Business case",
                      ).split("|"),
                      mode,
                      setMode,
                    )}
                    <div className="dl-actions">
                      <button
                        title={t(
                          "طباعة التقرير المحدد",
                          "Print selected report",
                        )}
                        onClick={() => window.print()}
                      >
                        {t("طباعة أو حفظ PDF", "Print or save PDF")}
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          run(() =>
                            excel(
                              [
                                ...reportData,
                                ...(rows.length && !custom
                                  ? [inventory(reportStudy.rows)]
                                  : []),
                              ],
                              "E20E-Lab",
                              ar,
                            ),
                          )
                        }
                      >
                        Excel
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          run(() =>
                            slides(
                              reportData,
                              ar,
                              safe ? "" : logo,
                              heading ??
                                (mode === 3
                                  ? t("دراسة الجدوى", "Business case")
                                  : mode === 2
                                    ? t(
                                        "تقرير القرار المؤسسي",
                                        "Enterprise decision report",
                                      )
                                    : undefined),
                            ),
                          )
                        }
                      >
                        PowerPoint
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          run(() =>
                            word(
                              reportData,
                              ar,
                              heading ?? selected[0]?.title ?? "MUHAKI",
                              reportStudy.command?.colour.slice(1) ?? "075446",
                              reportStudy.studio?.watermark ?? "",
                            ),
                          )
                        }
                      >
                        Word
                      </button>
                    </div>
                    <small>
                      {t(
                        "يتضمن ملف Excel سجل التطبيقات المستورد. راجع المحتوى قبل مشاركته.",
                        "Excel includes the imported portfolio. Review before sharing.",
                      )}
                    </small>
                  </>
                )}
                {step >= 3 && <Advisor {...ctx} src={robot("Archi")} />}
                {!!blocking.length && (
                  <div className="dl-warn">
                    {t(
                      "تنبيه · اعتماديات حرجة",
                      "Warning · critical dependencies",
                    )}{" "}
                    · {blocking.map((a) => a.name).join(", ")}
                  </div>
                )}
                {busy && (
                  <p role="status">
                    {t("جارٍ إعداد الملف…", "Processing file…")}
                  </p>
                )}
                {message && <p role="alert">{message}</p>}
              </article>
              <div className="dl-footer">
                <button disabled={!step} onClick={() => jump(step - 1)}>
                  {t("السابق", "Back")}
                </button>
                <span>
                  {name(s.pick)} · {amounts(r.net)} / {s.years}{" "}
                  {t("سنوات", "years")}
                </span>
                {step < 4 ? (
                  <button onClick={() => jump(step + 1)}>
                    {labels[step + 1]} {ar ? <ChevronLeft /> : <ChevronRight />}
                  </button>
                ) : (
                  <button onClick={() => jump(0)}>
                    {t("مراجعة الدراسة", "Review study")}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
      <div className={"dl-report tr-style-" + (reportStudy.studio?.style ?? 0)}>
        {mode >= 2 && (
          <section className="mu-cover">
            <div
              className="dl-brand"
              style={{
                backgroundColor: reportStudy.command?.colour ?? "#075446",
                color:
                  reportStudy.command?.colour &&
                  [1, 3, 5].reduce(
                    (a, i, k) =>
                      a +
                      parseInt(
                        reportStudy.command!.colour.slice(i, i + 2),
                        16,
                      ) *
                        [0.299, 0.587, 0.114][k]!,
                    0,
                  ) > 145
                    ? "#102b25"
                    : "white",
              }}
            >
              <strong>MUHAKI · E20E.Tools</strong>
              {logo && !safe && <img src={logo} alt="" />}
            </div>
            <h1>
              {heading ??
                (mode === 3
                  ? t("دراسة الجدوى", "Business case")
                  : t("تقرير القرار المؤسسي", "Enterprise decision report"))}
            </h1>
            <p>{meta}</p>
            <h2>{mode === 13 ? (safe || !reportStudy.org ? t("دراسة التحول", "Transformation study") : reportStudy.org) : topic.title}</h2>
            <p>{report.request}</p>
            <strong>{report.bestText}</strong>
            {custom && (
              <ol>
                {custom.map((sheet, i) => (
                  <li key={i}>
                    <a
                      href={
                        "#sheet-" +
                        reports.findIndex((p) => p.title === sheet.title)
                      }
                    >
                      {sheet.title}
                    </a>{" "}
                    · {reports.findIndex((p) => p.title === sheet.title) + 1}
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
        {reports.map((sheet, k) => (
          <section key={k} id={"sheet-" + k}>
            {reportStudy.studio?.watermark && (
              <div className="tr-watermark">{reportStudy.studio.watermark}</div>
            )}
            <div
              className="dl-brand"
              style={{
                backgroundColor: reportStudy.command?.colour ?? "#075446",
                color:
                  reportStudy.command?.colour &&
                  [1, 3, 5].reduce(
                    (a, i, k) =>
                      a +
                      parseInt(
                        reportStudy.command!.colour.slice(i, i + 2),
                        16,
                      ) *
                        [0.299, 0.587, 0.114][k]!,
                    0,
                  ) > 145
                    ? "#102b25"
                    : "white",
              }}
            >
              <strong>E20E.Tools</strong>
              {logo && !safe && <img src={logo} alt="" />}
              <span dir="ltr">
                {k + 1} / {reports.length}
              </span>
            </div>
            <h2>{sheet.title}</h2>
            <p>{meta}</p>
            <Table sheet={sheet} />
            {mode === 13 && k === 0 && reportStudy.studio?.style === 2 && (
              <Charts s={reportStudy} t={t} d={report} />
            )}
            {sheet.title === report.roadmap.title && (
              <div style={{ printColorAdjust: "exact" }}>
                <p>
                  {t(
                    "الجدول الزمني بالأيام · الذهبي للمدة المخططة والأخضر للإنجاز",
                    "Timeline in days · Gold shows duration and green shows progress",
                  )}
                </p>
                {sheet.rows.slice(1).map((row) => {
                  const index = parseInt(String(row[0]), 10) - 1;
                  const v = report.tasks[index]!;
                  const end = Math.max(
                    1,
                    ...report.tasks.map((task) => task.end),
                  );
                  return (
                    <div
                      key={index}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "32px 1fr 120px",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <b>#{index + 1}</b>
                      <span className="mu-track">
                        <i
                          style={{
                            marginInlineStart:
                              (100 * (v.start - 1)) / end + "%",
                            width: (100 * v.days) / end + "%",
                          }}
                        >
                          <em style={{ width: v.progress + "%" }} />
                        </i>
                      </span>
                      <bdi dir="ltr">
                        {v.start}–{v.end} · {v.progress}%
                      </bdi>
                    </div>
                  );
                })}
              </div>
            )}
            {k === 0 && !custom && (
              <>
                <div className="dl-spark">
                  {report.a.results.map((item, j) => (
                    <div key={j}>
                      {report.a.name(j)} · TCO {cash(item.tco)}
                      <meter
                        min={0}
                        value={Math.max(0, item.tco)}
                        max={Math.max(1, ...results.map((v) => v.tco))}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
            <small>
              {t(
                "محاكاة تقديرية تعتمد على المدخلات. تحقّق من الاعتماديات قبل اتخاذ القرار.",
                "Estimates based on supplied assumptions. Verify dependencies before acting.",
              )}{" "}
              · www.e20e.tools
            </small>
          </section>
        ))}
      </div>
    </main>
  );
}
