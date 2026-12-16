import { useRef, useState } from "react";
import {
  Route,
  Building2,
  ShieldCheck,
  Goal,
  Activity,
  Layers,
  Coins,
  Users,
  Workflow,
  Presentation,
  Milestone,
  FileChartColumn,
  Share2,
  PanelLeft,
  ChartNoAxesCombined,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { type Context } from "./muhaki";
import { Designer } from "./designer";
import { Charts } from "./strategy-charts";
import { budget, type Study } from "@/lib/lab-study";
import {
  studio,
  words,
  template,
  reverse,
  crisis,
  finance,
  labour,
  service,
  trust,
  project,
  readProject,
  sum,
  products,
  type Studio,
} from "@/lib/transformation";
import {
  emptyStaff,
  emptyInitiative,
  emptyStep,
} from "@/lib/transformation-schema";
import { download } from "@/lib/lab-files";
import { schedule } from "@/lib/muhaki";
import { initial } from "@/lib/command-schema";
const icons = [
  Route,
  Building2,
  ShieldCheck,
  Goal,
  Activity,
  Layers,
  Coins,
  Users,
  Workflow,
  Presentation,
  Milestone,
  FileChartColumn,
  Share2,
  ChartNoAxesCombined,
];
const routes = [
  [2, 3, 6, 9],
  [2, 5, 6, 4, 9],
  [2, 7, 6, 10],
  [2, 13, 10],
  [2, 5, 10, 9],
  [1, 5, 3, 6, 9],
  [8, 7, 10],
  [2, 5, 6, 10, 9],
];
const bots = [
  "Archi",
  "Archi",
  "Marji",
  "Marji",
  "Marsadi",
  "Mimari",
  "Mizani",
  "Mulhimi",
  "Mulhimi",
  "Archi",
  "Nouri",
  "Manhaji",
  "Nouri",
];
type Props = Context & {
  robot: (v: string) => string;
  open: (s: Study) => void;
  page: number;
  go: (n: number) => void;
  report: () => void;
  classic: () => void;
  mask: boolean;
};
export function Workspace(props: Props) {
  const { s, t, d, robot, patch, page, go } = props,
    x = s.studio ?? studio(),
    w = words(t),
    { cash, r, name, results } = d.a;
  const [collapsed, collapse] = useState(false),
    [view, display] = useState(0),
    [alert, warn] = useState(""),
    [full, expand] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  const labels = (a: string, b: string) => t(a, b).split("|");
  const tabs = labels(
    "رحلة التحول|نماذج القطاعات|جودة البيانات|القرارات العكسية|مختبر الأزمات|مصمم المؤسسة|دراسة الاستثمار|القوى العاملة|رحلة المستفيد|غرفة الاجتماعات|محفظة المبادرات|التقارير|تبادل المشاريع|مختبر التحليل",
    "Guided journey|Industry templates|Data trust|Reverse simulation|Crisis lab|Enterprise designer|Investment|Workforce|Customer journey|Boardroom|Initiatives|Reports|Project exchange|Analysis lab",
  );
  const path = routes[x.journey]!,
    board = s.plans[s.pick]!,
    issues = trust(s, x, t),
    plans = reverse(s, x),
    stress = crisis(s, x),
    fin = finance(s, x),
    staff = labour(x),
    serviceRows = service(x),
    target = x.target ?? s.rows;
  const edit = (p: Partial<Studio>) => patch({ studio: { ...x, ...p } });
  const update = <T,>(rows: T[], i: number, v: Partial<T>) =>
    rows.map((o, k) => (i === k ? { ...o, ...v } : o));
  const move = (k: number) => {
    if (k === 13) {
      props.classic();
    } else go(k);
    warn("");
    requestAnimationFrame(() =>
      anchor.current?.scrollIntoView({ block: "start" }),
    );
  };
  const ar = t("a", "b") === "a";
  const next = ar ? <ChevronLeft size={18} /> : <ChevronRight size={18} />;
  const ratio = (n: number | null) => (n === null ? "—" : cash(n));
  const numeric = (
    l: string,
    v: number,
    on: (n: number) => void,
    max = 1e13,
    int = false,
    min = 0,
  ) => (
    <label key={l}>
      {l}
      <input
        type="number"
        min={min}
        max={max}
        value={v}
        step={int ? 1 : "any"}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const n = +e.target.value;
          if (n <= max && n >= min && (!int || Number.isInteger(n))) on(n);
        }}
      />
    </label>
  );
  const fields = (ids: (keyof Studio)[], ls: string[]) => (
    <div className="dl-fields">
      {ids.map((k, j) =>
        numeric(
          ls[j]!,
          x[k] as number,
          (n) => edit({ [k]: n }),
          k==="severity"&&x.crisis===5?1000:["debt", "tax", "interest", "equity", "severity"].includes(k)
            ? 100
            : k === "years"
              ? 10
              : k === "life"
                ? 50
                : k === "lag"
                  ? 120
                  : k === "fx"
                    ? 200
                    : 1e13,
          ["years", "life", "lag", "volume", "people", "transactions"].includes(
            k,
          ),
          ["years", "life"].includes(k) ? 1 : 0,
        ),
      )}
    </div>
  );
  const text = (
    l: string,
    value: string,
    on: (v: string) => void,
    type = "text",
  ) => (
    <label key={l}>
      {l}
      <input
        type={type}
        maxLength={160}
        value={value}
        onChange={(e) => on(e.target.value)}
      />
    </label>
  );
  const pick = (
    l: string,
    v: number,
    list: string[],
    on: (k: number) => void,
  ) => (
    <label key={l}>
      {l}
      <select value={v} onChange={(e) => on(+e.target.value)}>
        {list.map((b, k) => (
          <option key={k} value={k}>
            {b}
          </option>
        ))}
      </select>
    </label>
  );
  const stat = (l: string, v: string | number, tip?: string) => (
    <div className="tr-stat" key={l}>
      <small>{l}</small>
      <strong>{v}</strong>
      {tip && <small>{tip}</small>}
    </div>
  );
  const table = (head: string[], body: (string | number)[][]) => (
    <div className="dl-scroll">
      <table>
        <thead>
          <tr>
            {head.map((v, i) => (
              <th key={i}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, k) => (
            <tr key={k}>
              {row.map((v, i) => (
                <td key={i}>
                  <bdi>{v}</bdi>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  const del = (fn: () => void) => (
    <button
      onClick={() => {
        if (confirm(t("حذف العنصر؟", "Remove entry?"))) fn();
      }}
    >
      {t("حذف", "Remove")}
    </button>
  );
  const log = (msg: string) =>
    [
      ...x.changes,
      (new Date().toISOString().slice(0, 10) + " · " + msg).slice(0, 160),
    ].slice(-60);
  const risky = stress.hit.filter((v) => v.critical);
  const tips = [
    w.journeys[x.journey],
    t("بيانات تدريبية قابلة للتعديل", "Editable training data"),
    t("تنبيهات للمراجعة", "Items to review") + " · " + issues.flags.length,
    t("أقصى صافي ممكن", "Maximum attainable net") + " · " + cash(plans.max),
    t("أنظمة حرجة متأثرة", "Critical systems affected") + " · " + risky.length,
    t("فرق التكلفة السنوية", "Annual cost delta") +
      " · " +
      cash(sum(s.rows.map((a) => a.cost)) - sum(target.map((a) => a.cost))),
    t("أفضل قيمة حالية", "Best NPV") +
      " · " +
      cash(Math.max(...fin.map((v) => v.npv))),
    t("ساعات متاحة", "Released hours") +
      " · " +
      cash(sum(staff.map((v) => v.hours))),
    t("دقائق موفرة للمعاملة", "Minutes saved per transaction") +
      " · " +
      cash(serviceRows[0]!.minutes - serviceRows[1]!.minutes),
    name(s.pick) + " · NPV " + cash(r.npv),
    t("ميزانية المبادرات", "Portfolio budget") +
      " · " +
      cash(sum(x.initiatives.map((v) => v.budget))),
    t("راجع مصدر البيانات قبل الاعتماد", "Review sources before sign-off"),
    t("نقل يدوي دون رفع الملفات", "Manual transfer without uploading files"),
  ];
  const navigate = (k: number) => {
    edit({ stage: k });
    move(path[k]!);
  };
  function addInitiative(title: string, budget = 0, benefit = 0) {
    if (x.initiatives.length >= 50) {
      warn(t("حد المبادرات ٥٠", "50 initiatives maximum"));
      return;
    }
    edit({
      initiatives: [
        ...x.initiatives,
        { ...emptyInitiative(), name: title.slice(0, 160), budget, benefit },
      ],
      changes: log(title),
    });
    move(10);
  }
  const waterfall = t(
    "تُحتسب القيم بعملة الدراسة. افتح تفاصيل الحساب للتحقق من الفرضيات.",
    "Values use the study currency. Expand calculation notes to review assumptions.",
  );
  const feedback = (v: string) => (
    <details className="tr-note">
      <summary>{t("طريقة الحساب والقيود", "Calculation and limits")}</summary>
      <p>{v}</p>
    </details>
  );
  const title =
    page === 0
      ? t("ما القرار الذي تدرسه؟", "What decision are you exploring?")
      : tabs[page];
  return (
    <div
      ref={anchor}
      className={
        "tr-work" +
        (collapsed ? " tr-slim" : "") +
        (full ? " tr-full" : "") +
        (x.motion ? " tr-motion" : "")
      }
    >
      <div className="tr-rail">
        <button
          className="tr-fold"
          aria-expanded={!collapsed}
          aria-label={t("القائمة", "Menu")}
          onClick={() => collapse(!collapsed)}
        >
          <PanelLeft size={18} />
          <span>MUHAKI</span>
        </button>
        {tabs.map((l, i) => {
          const Icon = icons[i]!;
          return (
            <button
              key={i}
              aria-label={l}
              title={l}
              aria-current={page === i ? "page" : undefined}
              onClick={() => move(i)}
            >
              <Icon size={17} />
              <span>{l}</span>
            </button>
          );
        })}
      </div>
      <div className="tr-area">
        <div className="tr-line">
          <span>
            {s.org || t("دراسة حالية", "Current study")} · {s.currency}
          </span>
          <button
            aria-pressed={x.motion}
            onClick={() => edit({ motion: !x.motion })}
          >
            {x.motion
              ? t("إيقاف الحركة", "Pause motion")
              : t("تشغيل الحركة", "Enable motion")}
          </button>
        </div>
        {x.sector<0&&(s.sample??-1)>=0&&<small className="tr-demo">{t("دراسة افتراضية · استبدل المدخلات قبل الاعتماد","Sample study · replace inputs before approval")}</small>}
        {x.sector >= 0 && (
          <small className="tr-demo">
            {t("مثال تدريبي", "Illustration")} · {w.sectors[x.sector]}
          </small>
        )}
        <div key={"title-"+page} className="tr-title">
          <div>
            <h2>{title}</h2>
            <p>
              <b>{bots[page]}</b> · {tips[page]}
            </p>
          </div>
          <img src={robot(bots[page]!)} alt={bots[page]} />
        </div>
        {page !== 0 && !full && (
          <div className="tr-way">
            <button onClick={() => move(0)}>{w.journeys[x.journey]}</button>
            {path.map((k, j) => (
              <button
                key={k}
                aria-pressed={page === k}
                onClick={() => navigate(j)}
              >
                {j + 1} · {tabs[k]}
              </button>
            ))}
          </div>
        )}
        {alert && <p role="alert">{alert}</p>}
      {page===0&&s.rows.length>0&&budget(s).cost>0&&<button className="tr-tip" onClick={()=>move(3)}>Mizani · {t("حصة أكبر ثلاثة تطبيقات من الإنفاق","Top three apps by spend")} {cash(100*sum(s.rows.map(v=>v.cost).sort((a,b)=>b-a).slice(0,3))/budget(s).cost)}% · {t("اختبر الترشيد","Explore savings")}</button>}
        {page === 0 && (
          <>
            <div className="tr-goals">
              {w.journeys.map((v, i) => {
                const Icon = icons[[3, 5, 7, 2, 10, 1, 8, 9][i]!]!;
                return (
                  <button
                    key={i}
                    aria-pressed={x.journey === i}
                    onClick={() => edit({ journey: i, stage: 0 })}
                  >
                    <Icon size={22} />
                    <span>{v}</span>
                    {next}
                  </button>
                );
              })}
            </div>
            <h3>{t("مسارك المقترح", "Your route")}</h3>
            <div className="tr-way">
              {path.map((k, i) => (
                <button key={k} onClick={() => navigate(i)}>
                  {i + 1} · {tabs[k]}
                </button>
              ))}
            </div>
            <div className="dl-actions">
              <button
                className="tr-primary"
                onClick={() => navigate(Math.min(x.stage, path.length - 1))}
              >
                {x.stage
                  ? t("متابعة", "Continue")
                  : t("بدء الرحلة", "Start journey")}
                {next}
              </button>
              <button onClick={() => move(1)}>
                {t("جرّب مثالًا", "Explore a template")}
              </button>
              <button onClick={() => move(13)}>
                {t("إدخال بيانات المؤسسة", "Enter organisation data")}
              </button>
            </div>
            <div className="tr-stats">
              {stat(t("التطبيقات", "Applications"), budget(s).count)}
              {stat(t("الإنفاق السنوي", "Annual spend"), cash(budget(s).cost))}
              {stat("NPV", cash(r.npv), name(s.pick))}
            </div>
          </>
        )}
        {page === 1 && (
          <>
            <p>
              {t(
                "تحميل نموذج يستبدل الدراسة الحالية. احفظ تعديلاتك أولًا. الأرقام افتراضية بالريال السعودي.",
                "Loading replaces this study. Save first. Values are fictional SAR amounts.",
              )}
            </p>
            <div className="tr-goals">
              {w.sectors.map((l, i) => (
                <button
                  key={l}
                  onClick={() => {
                    if (
                      confirm(
                        t(
                          "استبدال الدراسة بالنموذج؟",
                          "Replace study with this template?",
                        ),
                      )
                    ) {
                      const v = template(i, t);
                      v.studio!.journey = x.journey;
                      props.open(v);
                    }
                  }}
                >
                  <span>
                    {l}
                    <small>{w.processes[i]}</small>
                  </span>
                  {next}
                </button>
              ))}
            </div>
          </>
        )}
        {page === 2 && (
          <>
            <div className="tr-stats">
              {stat(
                t("اكتمال السجل", "Inventory coverage"),
                cash(issues.coverage) + "%",
              )}
              {stat(
                t("مصادر مكتملة", "Complete sources"),
                issues.complete + " / " + x.sources.length,
              )}
              {stat(t("تنبيهات", "Alerts"), issues.flags.length)}
            </div>
            {feedback(
              t(
                "نسبة الحقول المتاحة من ثمانية حقول لكل تطبيق. اكتمال المصدر يتطلب البند والمرجع والتاريخ والمسؤول. تكرار التكلفة والعملية يستدعي المراجعة ولا يحذف بيانات.",
                "Eight fields per application. Provenance requires item, source, date and owner. Matching costs and processes trigger review without deletion.",
              ),
            )}
            {issues.flags.length > 0 && (
              <ul className="tr-flags">
                {issues.flags.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            )}
            {x.sources.map((v, i) => {
              const change = (u: Partial<typeof v>) =>
                edit({ sources: update(x.sources, i, u) });
              return (
                <div className="dl-fields" key={i}>
                  {text(t("البند", "Item"), v.label, (label) =>
                    change({ label }),
                  )}
                  {pick(
                    t("نوع البيانات", "Data type"),
                    v.kind,
                    w.kinds,
                    (kind) => change({ kind }),
                  )}
                  {text(t("المرجع", "Source"), v.source, (source) =>
                    change({ source }),
                  )}
                  {text(t("المسؤول", "Owner"), v.owner, (owner) =>
                    change({ owner }),
                  )}
                  {text(
                    t("آخر تحديث", "Updated"),
                    v.date,
                    (date) => change({ date }),
                    "date",
                  )}
                  {del(() =>
                    edit({ sources: x.sources.filter((_, j) => j !== i) }),
                  )}
                </div>
              );
            })}
            <button
              disabled={x.sources.length >= 40}
              onClick={() =>
                edit({
                  sources: [
                    ...x.sources,
                    { label: "", source: "", kind: 1, owner: "", date: "" },
                  ],
                })
              }
            >
              + {t("مصدر", "Source")}
            </button>
            <h3>{t("مصادر المؤشرات", "Indicator lineage")}</h3>
            {d.a.method.map(([l, n]) => (
              <details key={l}>
                <summary>{l}</summary>
                {n}
              </details>
            ))}
          </>
        )}
        {page === 3 && (
          <>
            {fields(
              ["goal", "limit", "years", "fee", "lag"],
              labels(
                "صافي التوفير المستهدف|سقف الاستثمار|السنوات|رسوم إيقاف التطبيق|تأجيل بالأشهر",
                "Target net savings|Investment ceiling|Years|Retirement fee per app|Delay in months",
              ),
            )}
            <label>
              <input
                type="checkbox"
                checked={x.protect}
                onChange={(e) => edit({ protect: e.target.checked })}
              />
              {t(
                "حماية اعتماديات الأنظمة الحرجة",
                "Protect critical dependencies",
              )}{" "}
              · {plans.blocked}
            </label>
            {feedback(
              t(
                "تُستبعد الأنظمة الحرجة دائمًا. نختبر أعلى التطبيقات تكلفة لكل عدد ممكن برسوم موحدة. الصافي يساوي التكلفة السنوية المستبعدة × المدة الفعلية ناقص رسوم الإيقاف. راجع البدائل قبل الإيقاف.",
                "Critical apps are excluded. For each feasible count we rank by annual cost at a uniform fee. Net equals avoided annual cost × effective years less retirement fees. Review before retirement.",
              ),
            )}
            {!s.rows.length ? (
              <button onClick={() => move(1)}>
                {t(
                  "يتطلب سجلًا. اختر نموذجًا",
                  "Inventory required. Choose a template",
                )}
              </button>
            ) : !plans.plans.length ? (
              <p role="alert">
                {t(
                  "لا توجد خطة تحقق الهدف ضمن القيود. راجع السقف أو التأجيل.",
                  "No feasible plan. Review the ceiling or delay.",
                )}
              </p>
            ) : (
              plans.plans.map((v, i) => (
                <div className="tr-plan" key={i}>
                  <h3>
                    {t("خطة", "Plan")} {i + 1} · {v.names.join(" / ")}
                  </h3>
                  <div className="tr-stats">
                    {stat(t("الاستثمار", "Investment"), cash(v.investment))}
                    {stat(t("الصافي", "Net"), cash(v.net))}
                    {stat(t("أشهر للهدف", "Months to target"), v.months)}
                    {stat(
                      t("أنظمة إضافية متأثرة", "Other affected systems"),
                      v.risk,
                    )}
                  </div>
                  <button
                    onClick={() =>
                      addInitiative(
                        t("ترشيد", "Retire") + " · " + v.names.join(" / "),
                        v.investment,
                        v.net,
                      )
                    }
                  >
                    {t("إنشاء مبادرة", "Create initiative")}
                  </button>
                </div>
              ))
            )}
          </>
        )}
        {page === 4 && (
          <>
            <div className="dl-fields">
              {pick(t("الحدث", "Event"), x.crisis, w.risks, (crisis) =>
                edit({
                  crisis,
                  severity: crisis === 3 ? 30 : crisis === 5 ? 200 : 100,
                }),
              )}
              {[0, 2].includes(x.crisis) &&
                pick(
                  t("التطبيق المتأثر", "Affected app"),
                  Math.max(
                    0,
                    s.rows.findIndex((v) => v.name === x.root),
                  ),
                  s.rows.map((v) => v.name),
                  (i) => edit({ root: s.rows[i]!.name }),
                )}
            </div>
            {fields(
              x.crisis === 3
                ? ["severity", "extra"]
                : ["hours", "loss", "severity", "recovery", "extra"],
              x.crisis === 3
                ? labels("نسبة الخفض %|تكلفة الاستجابة", "Cut %|Response cost")
                : labels(
                    "ساعات التعطل المتوقعة|خسارة أساسية للساعة|نسبة الأثر %|هدف التعافي بالساعات|تكلفة الاستجابة",
                    "Estimated hours|Baseline hourly loss|Impact %|Recovery target hours|Response cost",
                  ),
            )}
            <div className="tr-stats">
              {stat(
                x.crisis === 3
                  ? t("فجوة التمويل", "Funding gap")
                  : t("الخسارة المقدرة", "Estimated loss"),
                cash(stress.total),
              )}
              {stat(t("الأنظمة", "Systems"), stress.hit.length)}
              {stat(t("حسابات المستخدمين", "User accounts"), stress.users)}
              {stat(t("العمليات", "Processes"), stress.processes.length)}
              {stat(t("الإدارات", "Departments"), stress.units.length)}
              {x.crisis !== 3 &&
                stat(
                  t("تجاوز الهدف بالساعات", "Hours beyond target"),
                  stress.gap,
                )}
            </div>
            <p className="mc-call">
              {
                labels(
                  "فعّل الإجراء البديل واختبر الاسترجاع|تحقق من استمرارية الخدمة وخطة الانتقال|جهّز موردًا بديلًا وسجل الأصول|رتّب المبادرات حسب المنافع والالتزامات|وثّق المعرفة وعيّن بدلاء|اختبر قدرة الخدمة ورتّب الأولويات|اختبر موقع الاستعادة البديل|راجع المسار الحرج وتواريخ التبعيات",
                  "Test restoration and fallback|Review continuity and migration|Qualify another supplier|Prioritise committed benefits|Document knowledge and appoint deputies|Review capacity and prioritise services|Test the recovery location|Review critical path and dependencies",
                )[x.crisis]
              }
            </p>
            {feedback(
              t(
                "الأثر المالي تقدير المستخدم للساعة × الساعات × نسبة الأثر + الاستجابة. خفض الميزانية يستخدم الإنفاق السنوي. الحسابات قد تتكرر. السحابة حسب حقل التقنية، والأحداث العامة تشمل المحفظة.",
                "Hourly loss × hours × impact plus response. Budget cuts use annual spend. Accounts may overlap. Cloud scope uses technology labels. General shocks cover the portfolio.",
              ),
            )}
            {table(
              labels(
                "التطبيق|الإدارة|العملية|حرج",
                "App|Department|Process|Critical",
              ),
              stress.hit.map((a) => [
                a.name,
                x.departments.find((v) => v.app === a.name)?.unit || "—",
                a.process,
                a.critical ? t("نعم", "Yes") : t("لا", "No"),
              ]),
            )}
          </>
        )}
        {page === 5 && <Designer {...props} x={x} edit={edit} />}
        {page === 6 && (
          <>
            {fields(
              [
                "years",
                "equity",
                "debt",
                "interest",
                "tax",
                "fx",
                "life",
                "opportunity",
                "people",
                "transactions",
                "volume",
              ],
              labels(
                "السنوات|تكلفة حقوق الملكية %|تمويل بالدين %|فائدة %|ضريبة %|زيادة سعر الصرف %|العمر المحاسبي|فرصة بديلة سنوية|المستخدمون|معاملات سنوية|خدمات سنوية",
                "Years|Cost of equity %|Debt share %|Interest %|Tax %|Annual FX increase %|Useful life|Annual opportunity cost|Users|Annual transactions|Annual services",
              ),
            )}
            {numeric(
              t("التضخم السنوي %", "Inflation %"),
              s.inflation,
              (inflation) => patch({ inflation }),
              50,
              true,
            )}
            {x.finance.map((v, i) => (
              <details key={i}>
                <summary>
                  {w.options[i]} · NPV {cash(fin[i]!.npv)}
                </summary>
                <div className="dl-fields">
                  {(
                    [
                      "capex",
                      "transition",
                      "direct",
                      "indirect",
                      "licence",
                      "support",
                      "annual",
                      "foreign",
                    ] as const
                  ).map((k, j) =>
                    numeric(
                      labels(
                        "استثمار رأسمالي|انتقال|تشغيل سنوي مباشر|غير مباشر|تراخيص سنوية|صيانة سنوية|منفعة سنوية|حصة تشغيل أجنبية %",
                        "CAPEX|Transition|Direct OPEX|Indirect OPEX|Annual licences|Annual support|Annual benefit|Foreign cost share %",
                      )[j]!,
                      v[k],
                      (n) =>
                        edit({ finance: update(x.finance, i, { [k]: n }) }),
                      k === "foreign" ? 100 : 1e13,
                    ),
                  )}
                </div>
              </details>
            ))}
            {table(
              [
                "",
                "TCO",
                "NPV",
                "IRR %",
                "WACC %",
                "OPEX",
                t("الإهلاك", "Depreciation"),
              ],
              fin.map((v, i) => [
                w.options[i]!,
                cash(v.total),
                cash(v.npv),
                ratio(v.irr),
                cash(v.wacc),
                cash(v.annual),
                cash(v.dep),
              ]),
            )}
            {table(
              labels(
                "التكلفة السنوية|لكل مستخدم|لكل معاملة|لكل خدمة",
                "Annual cost|Per user|Per transaction|Per service",
              ),
              fin.map((v, i) => [
                w.options[i]!,
                ratio(v.perUser),
                ratio(v.perTransaction),
                ratio(v.perService),
              ]),
            )}
            {feedback(
              t(
                "التكلفة الكلية تجمع الاستثمار والانتقال والتشغيل المعدّل بالتضخم والصرف. إهلاك خطي. صافي القيمة يخصم التدفقات بعد الضريبة وتكلفة الفرصة بمعدل تكلفة رأس المال المرجحة. لا يُعرض العائد الداخلي لتدفقات غير تقليدية أو خارج نطاق البحث.",
                "TCO includes investment, transition and inflation/FX-adjusted operations. Straight-line depreciation. NPV discounts after-tax cash flows less opportunity cost at WACC. IRR is omitted for nonconventional flows or unbounded results.",
              ),
            )}
          </>
        )}
        {page === 7 && (
          <>
            {x.staff.map((v, i) => {
              const change = (p: Partial<typeof v>) =>
                edit({ staff: update(x.staff, i, p) });
              return (
                <div key={i} className="dl-fields">
                  {text(t("الإدارة", "Team"), v.name, (name) =>
                    change({ name }),
                  )}
                  {(
                    [
                      "people",
                      "hours",
                      "wage",
                      "auto",
                      "cash",
                      "training",
                    ] as const
                  ).map((k, j) =>
                    numeric(
                      labels(
                        "الموظفون|ساعات يدوية للفرد سنويًا|تكلفة الساعة|الأتمتة %|نسبة التوفير النقدي %|تدريب للفرد",
                        "Staff|Manual hours per person/year|Cost per hour|Automation %|Cash realisation %|Training per person",
                      )[j]!,
                      v[k],
                      (n) => change({ [k]: n }),
                      k === "auto" || k === "cash"
                        ? 100
                        : k === "hours"
                          ? 8760
                          : 1e13,
                      k === "people",
                    ),
                  )}
                  {text(t("فجوة المهارات", "Skills gap"), v.skill, (skill) =>
                    change({ skill }),
                  )}
                  {del(() =>
                    edit({ staff: x.staff.filter((_, j) => i !== j) }),
                  )}
                </div>
              );
            })}
            <button
              disabled={x.staff.length >= 100}
              onClick={() => edit({ staff: [...x.staff, emptyStaff()] })}
            >
              + {t("إدارة", "Team")}
            </button>
            {table(
              labels(
                "الإدارة|ساعات محررة|قيمة الوقت|التدريب|صافي نقدي",
                "Team|Hours released|Time value|Training|Net cash",
              ),
              staff.map((v, i) => [
                x.staff[i]!.name,
                cash(v.hours),
                cash(v.value),
                cash(v.training),
                cash(v.cash),
              ]),
            )}
            {feedback(
              t(
                "صافي السنة الأولى = قيمة الساعات المحررة × نسبة التحول إلى وفر نقدي ناقص تدريب جميع أفراد الإدارة.",
                "First year cash equals time value × realisation rate less training for all staff.",
              ),
            )}
          </>
        )}
        {page === 8 && (
          <>
            {fields(["volume"], [t("حجم سنوي", "Annual volume")])}
            <div className="tr-way">
              {x.service.map((v, i) => (
                <button
                  key={i}
                  onClick={() =>
                    document
                      .getElementById("service-" + i)
                      ?.scrollIntoView({ block: "center" })
                  }
                >
                  {i + 1} · {v.name} {v.before} → {v.after}
                </button>
              ))}
            </div>
            {x.service.map((v, i) => {
              const change = (p: Partial<typeof v>) =>
                edit({ service: update(x.service, i, p) });
              return (
                <details id={"service-" + i} key={i}>
                  <summary>
                    {i + 1} · {v.name || t("خطوة", "Step")} · {v.before} →{" "}
                    {v.after}
                  </summary>
                  <div className="dl-fields">
                    {text(t("المرحلة", "Stage"), v.name, (name) =>
                      change({ name }),
                    )}
                    {(
                      [
                        "before",
                        "after",
                        "cost",
                        "target",
                        "papers",
                        "digital",
                        "manual",
                        "remaining",
                      ] as const
                    ).map((k, j) =>
                      numeric(
                        labels(
                          "الدقائق الحالية|الدقائق المستهدفة|تكلفة حالية|تكلفة مستهدفة|مستندات حالية|مستندات مستهدفة|يدوي حالي %|يدوي مستهدف %",
                          "Minutes now|Target minutes|Cost now|Target cost|Documents now|Target documents|Manual now %|Target manual %",
                        )[j]!,
                        v[k],
                        (n) => change({ [k]: n }),
                        j > 5 ? 100 : 1e13,
                        j === 4 || j === 5,
                      ),
                    )}
                    {del(() =>
                      edit({ service: x.service.filter((_, j) => i !== j) }),
                    )}
                  </div>
                </details>
              );
            })}
            <button
              disabled={x.service.length >= 100}
              onClick={() => edit({ service: [...x.service, emptyStep()] })}
            >
              + {t("خطوة", "Step")}
            </button>
            {table(
              labels(
                "الوضع|الخطوات|دقائق|تكلفة|مستندات|يدوي %",
                "State|Steps|Minutes|Cost|Documents|Manual %",
              ),
              serviceRows.map((v, i) => [
                i ? "To-Be" : "As-Is",
                v.steps,
                cash(v.minutes),
                cash(v.cost),
                v.papers,
                cash(v.manual),
              ]),
            )}
            <p>
              {t("وفر سنوي", "Annual savings")} ·{" "}
              {cash((serviceRows[0]!.cost - serviceRows[1]!.cost) * x.volume)} ·{" "}
              {t("أطول مرحلة", "Longest step")} ·{" "}
              {[...x.service].sort((a, b) => b.before - a.before)[0]?.name ||
                "—"}
            </p>
            {feedback(
              t(
                "الزمن مجموع المراحل المتتابعة. النسبة اليدوية مرجّحة بالوقت. الصفر يعني إلغاء الخطوة.",
                "Times add sequentially. Manual share is weighted by duration. Zero minutes removes a step.",
              ),
            )}
          </>
        )}
        {page === 9 && (
          <>
            <div className="dl-actions">
              <button
                onClick={() => {
                  if (full) {
                    if (document.fullscreenElement)
                      void document.exitFullscreen();
                    expand(false);
                  } else {
                    expand(true);
                    void anchor.current?.requestFullscreen?.().catch(() => {});
                  }
                }}
              >
                {full
                  ? t("إنهاء العرض", "Exit presentation")
                  : t("عرض بملء الشاشة", "Full screen")}
              </button>
              {results.map((v, i) => (
                <button
                  aria-pressed={i === s.pick}
                  key={i}
                  onClick={() => patch({ pick: i })}
                >
                  {name(i)}
                </button>
              ))}
            </div>
            <div className="tr-stats">
              {stat("TCO", cash(r.tco))}
              {stat("NPV", cash(r.npv))}
              {stat("ROI %", ratio(r.roi))}
            </div>
            <Charts {...props} />
            {!full && (
              <>
                <div className="dl-fields">
                  {numeric(
                    t("استثمار", "Investment"),
                    board.investment,
                    (investment) =>
                      patch({ plans: update(s.plans, s.pick, { investment }) }),
                  )}
                  {numeric(
                    t("تشغيل إضافي", "Extra OPEX"),
                    board.ongoing,
                    (ongoing) =>
                      patch({ plans: update(s.plans, s.pick, { ongoing }) }),
                  )}
                  {text(t("الحضور", "Attendees"), x.attendees, (attendees) =>
                    edit({ attendees }),
                  )}
                </div>
                {(["meeting", "objection", "reason"] as const).map((k, i) => (
                  <label key={k}>
                    {
                      labels(
                        "ملاحظات|اعتراضات|مبررات",
                        "Notes|Objections|Rationale",
                      )[i]
                    }
                    <textarea
                      maxLength={2000}
                      value={x[k]}
                      onChange={(e) => edit({ [k]: e.target.value })}
                    />
                  </label>
                ))}
                <div className="dl-actions">
                  <button
                    className="tr-primary"
                    disabled={!x.reason.trim()}
                    onClick={() => {
                      const stamp = new Date().toISOString().slice(0, 10),
                        approved = (
                          name(s.pick) +
                          " · NPV " +
                          cash(r.npv) +
                          " " +
                          s.currency
                        ).slice(0, 160);
                      edit({
                        approved,
                        stamp,
                        changes: log(approved),
                        minutes: [
                          stamp,
                          x.attendees,
                          approved,
                          x.meeting,
                          x.objection,
                          x.reason,
                        ]
                          .join("\n")
                          .slice(0, 8000),
                      });
                    }}
                  >
                    {t(
                      "تسجيل القرار مع المبررات",
                      "Record decision with rationale",
                    )}
                  </button>
                  <button
                    disabled={!x.minutes}
                    onClick={() =>
                      download(
                        new Blob([x.minutes], {
                          type: "text/plain;charset=utf-8",
                        }),
                        "Minutes.txt",
                      )
                    }
                  >
                    {t("محضر كامل بالأسماء", "Unmasked minutes")}
                  </button>
                  <button
                    onClick={() =>
                      addInitiative(
                        name(s.pick),
                        board.investment,
                        r.net > 0 ? r.net : 0,
                      )
                    }
                  >
                    {t("إنشاء مبادرة", "Create initiative")}
                  </button>
                </div>
                <p>{x.approved}</p>
              </>
            )}
          </>
        )}
        {page === 10 && (
          <>
            <div className="dl-actions">
              {[
                "Kanban",
                "Gantt",
                "Timeline",
                t("لوحة المحفظة", "Dashboard"),
              ].map((l, i) => (
                <button
                  key={i}
                  aria-pressed={view === i}
                  onClick={() => display(i)}
                >
                  {l}
                </button>
              ))}
            </div>
            {view === 0 && (
              <div className="tr-board">
                {w.statuses.map((l, i) => (
                  <div
                    key={l}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const k = +e.dataTransfer.getData("text/plain");
                      if (x.initiatives[k])
                        edit({
                          initiatives: update(x.initiatives, k, {
                            status: i,
                            progress:
                              i === 3
                                ? 100
                                : Math.min(x.initiatives[k]!.progress, 99),
                          }),
                        });
                    }}
                  >
                    <b>{l}</b>
                    {x.initiatives.map(
                      (v, k) =>
                        v.status === i && (
                          <button
                            key={k}
                            draggable
                            onDragStart={(e) =>
                              e.dataTransfer.setData("text/plain", String(k))
                            }
                            onClick={() =>
                              document
                                .getElementById("initiative-" + k)
                                ?.setAttribute("open", "")
                            }
                          >
                            {v.name} · {v.progress}%
                          </button>
                        ),
                    )}
                  </div>
                ))}
              </div>
            )}
            {view === 1 &&
              schedule(tasks(x)).map((v, k, list) => (
                <div key={k}>
                  <b>
                    {v.title} · {v.start}–{v.end}
                  </b>
                  <div className="mu-track">
                    <i
                      style={{
                        marginInlineStart:
                          ((v.start - 1) * 100) /
                            Math.max(...list.map((q) => q.end)) +
                          "%",
                        width:
                          (v.days * 100) / Math.max(...list.map((q) => q.end)) +
                          "%",
                      }}
                    >
                      <em style={{ width: v.progress + "%" }} />
                    </i>
                  </div>
                </div>
              ))}
            {view === 2 &&
              [...x.initiatives]
                .sort((a, b) => a.start.localeCompare(b.start))
                .map((v, k) => (
                  <p key={k}>
                    {v.start} → {v.end} · {v.name} · {v.manager}
                  </p>
                ))}
            {view === 3 && (
              <div className="tr-stats">
                {stat(
                  t("منافع", "Benefits"),
                  cash(sum(x.initiatives.map((v) => v.benefit))),
                )}
                {stat(
                  t("معتمد", "Approved"),
                  x.initiatives.filter((v) => v.approved).length,
                )}
                {stat(
                  t("متوسط الإنجاز", "Mean progress"),
                  cash(
                    sum(x.initiatives.map((v) => v.progress)) /
                      Math.max(1, x.initiatives.length),
                  ) + "%",
                )}
              </div>
            )}
            {x.initiatives.map((v, i) => {
              const change = (p: Partial<typeof v>) =>
                edit({ initiatives: update(x.initiatives, i, p) });
              return (
                <details key={i} id={"initiative-" + i}>
                  <summary>
                    {i + 1} · {v.name || "—"} · {w.statuses[v.status]}
                  </summary>
                  <div className="dl-fields">
                    {(
                      [
                        "name",
                        "sponsor",
                        "manager",
                        "kpi",
                        "risk",
                        "start",
                        "end",
                      ] as const
                    ).map((k, j) =>
                      text(
                        labels(
                          "المبادرة|الراعي|المدير|المؤشر|المخاطر|البداية|النهاية",
                          "Initiative|Sponsor|Manager|KPI|Risk|Start|End",
                        )[j]!,
                        v[k],
                        (n) => change({ [k]: n }),
                        j >= 5 ? "date" : "text",
                      ),
                    )}
                    {numeric(t("الميزانية", "Budget"), v.budget, (budget) =>
                      change({ budget }),
                    )}
                    {numeric(t("المنفعة", "Benefit"), v.benefit, (benefit) =>
                      change({ benefit }),
                    )}
                    {numeric(
                      t("الإنجاز %", "Progress %"),
                      v.progress,
                      (progress) =>
                        change({
                          progress,
                          status: progress === 100 ? 3 : progress ? 2 : 0,
                        }),
                      100,
                      true,
                    )}
                    {pick(
                      t("الحالة", "Status"),
                      v.status,
                      w.statuses,
                      (status) =>
                        change({
                          status,
                          progress:
                            status === 3 ? 100 : Math.min(99, v.progress),
                        }),
                    )}
                    {pick(
                      t("يعتمد على", "After"),
                      v.after + 1,
                      ["—", ...x.initiatives.slice(0, i).map((v) => v.name)],
                      (n) => change({ after: n - 1 }),
                    )}
                    <label>
                      <input
                        type="checkbox"
                        checked={v.approved}
                        onChange={(e) => change({ approved: e.target.checked })}
                      />
                      {t("معتمد", "Approved")}
                    </label>
                    {del(() =>
                      edit({
                        initiatives: x.initiatives
                          .filter((_, k) => i !== k)
                          .map((q) => ({
                            ...q,
                            after:
                              q.after === i
                                ? -1
                                : q.after > i
                                  ? q.after - 1
                                  : q.after,
                          })),
                      }),
                    )}
                  </div>
                  {v.start && v.end && v.end < v.start && (
                    <p role="alert">
                      {t("راجع تواريخ المبادرة", "Check dates")}
                    </p>
                  )}
                </details>
              );
            })}
            <div className="dl-actions">
              <button
                disabled={x.initiatives.length >= 50}
                onClick={() =>
                  addInitiative(t("مبادرة جديدة", "New initiative"))
                }
              >
                + {t("مبادرة", "Initiative")}
              </button>
              <button
                disabled={!x.initiatives.length}
                onClick={() => {
                  if (
                    confirm(
                      t(
                        "استبدال خارطة التنفيذ بالمبادرات؟",
                        "Replace delivery roadmap with initiatives?",
                      ),
                    )
                  )
                    patch({
                      roadmap: tasks(x),
                      studio: {
                        ...x,
                        changes: log(t("تحديث الخارطة", "Roadmap updated")),
                      },
                    });
                }}
              >
                {t("تحديث خارطة التنفيذ", "Sync to roadmap")}
              </button>
            </div>
          </>
        )}
        {page === 11 && (
          <>
            {pick(
              t("تصميم التقرير", "Report design"),
              x.style,
              w.styles,
              (style) => edit({ style }),
            )}
            <div className="dl-fields">
              {text(
                t("العلامة المائية", "Watermark"),
                x.watermark,
                (watermark) => edit({ watermark }),
              )}
              {text(
                t("التوقيع", "Signature"),
                s.command?.signature ?? "",
                (signature) =>
                  patch({
                    command: {
                      ...(s.command ?? initial()),
                      signature: signature.slice(0, 140),
                    },
                  }),
              )}
            </div>
            <p>{waterfall}</p>
            <Charts {...props} />
            <button className="tr-primary" onClick={props.report}>
              {t("إعداد تقرير التحول وتصديره", "Prepare transformation report")}
              {next}
            </button>
            <h3>{t("سجل التغييرات", "Change log")}</h3>
            <button
              onClick={() =>
                edit({
                  changes: log(
                    t("تثبيت نسخة", "Version marked") +
                      " · " +
                      (s.command?.edition || "1"),
                  ),
                })
              }
            >
              {t("تسجيل إصدار", "Record version")}
            </button>
            {x.changes.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </>
        )}
        {page === 12 && (
          <>
            <h3>E20E Project · v1</h3>
            <p>
              {t(
                "تبادل يدوي بصيغة JSON مفتوحة، دون مزامنة تلقائية. يحتاج كل منتج إلى مستورد متوافق. الملف يتضمن الأسماء والبيانات الأصلية دون تشفير.",
                "Manual JSON exchange. Each product needs a compatible importer. This file contains original names and unencrypted data.",
              )}
            </p>
            <div className="tr-way">
              {products.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
            <div className="dl-actions">
              <button
                onClick={() => {
                  try {
                    download(
                      new Blob([project(s)], { type: "application/json" }),
                      "MUHAKI.e20e",
                    );
                  } catch {
                    warn(t("راجع المدخلات", "Check inputs"));
                  }
                }}
              >
                {t("تنزيل المشروع", "Export project")}
              </button>
              <label className="dl-file">
                {t("فتح مشروع", "Open project")}
                <input
                  type="file"
                  accept=".e20e"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      if (file.size > 8000000) throw Error();
                      const v = readProject(await file.text());
                      if (
                        confirm(t("استبدال الدراسة الحالية؟", "Replace study?"))
                      )
                        props.open(v);
                    } catch {
                      warn(
                        t(
                          "صيغة أو إصدار غير صالح",
                          "Invalid project or version",
                        ),
                      );
                    }
                  }}
                />
              </label>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
function tasks(x: Studio) {
  const day = 86400000,
    first = Math.min(
      ...x.initiatives.map((v) => Date.parse(v.start)).filter(Number.isFinite),
    );
  return x.initiatives.map((v, k) => ({
    title: v.name,
    owner: v.manager,
    start: Math.min(
      3650,
      1 +
        (Number.isFinite(Date.parse(v.start))
          ? (Date.parse(v.start) - first) / day
          : k * 30),
    ),
    days: Math.min(
      3650,
      Math.max(1, (Date.parse(v.end) - Date.parse(v.start)) / day + 1 || 30),
    ),
    progress: v.progress,
    after: v.after,
    planned: v.budget,
    actual: 0,
  }));
}
