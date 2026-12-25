import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Coins,
  Network,
  BrainCircuit,
  Cloud,
  Workflow,
  Activity,
  Check,
  ArrowRight,
  Printer,
  Download,
  ShieldCheck,
} from "lucide-react";
import {
  currencies,
  goals,
  samples,
  content,
  historySchema,
  readStudy,
  evaluate,
  scenario,
  fresh,
  schema,
  transfer,
  type Study,
  type T,
} from "../lib/express";
import { products, type Product } from "../lib/products";
import { size, path } from "./express-qr";
import "./express.css";
import {signal} from "@/lib/command-client"
export const completeURL = "https://muhaki.e20e.tools";
const key = "e20e.express.v2";
const icons = [Coins, Network, BrainCircuit, Cloud, Workflow, Activity];
type Entry = { time: number; data: Study };
function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  if (url.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function json(data: unknown, name: string) {
  download(
    URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    ),
    name + ".json",
  );
}
async function image(ar: boolean, name: string, rows: string[][]) {
  await document.fonts.ready;
  const c = document.createElement("canvas");
  c.width = 1500;
  c.height = 960;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 1500, 850);
  bg.addColorStop(0, "#052c2a");
  bg.addColorStop(1, "#07665a");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1500, 960);
  g.fillStyle = "#efc279";
  g.fillRect(72, 80, 10, 65);
  g.font = "bold 46px Cairo,Arial";
  g.fillText("MUHAKI  /  Express 2.0", 112, 128);
  g.direction = ar ? "rtl" : "ltr";
  g.textAlign = ar ? "right" : "left";
  g.fillStyle = "white";
  g.fillText(name, ar ? 1420 : 80, 236, 1330);
  rows.forEach(([label, value], i) => {
    const x = (ar ? 1 - (i % 2) : i % 2) * 690 + 70,
      y = 290 + Math.floor(i / 2) * 162;
    g.fillStyle = "#ffffff10";
    g.fillRect(x, y, 665, 144);
    g.fillStyle = "#9fefda";
    g.font = "32px Cairo,Arial";
    g.fillText(label!, ar ? x + 635 : x + 30, y + 50, 604);
    g.fillStyle = "white";
    g.font = "bold 40px Cairo,Arial";
    g.fillText(value!, ar ? x + 635 : x + 30, y + 111, 604);
  });
  download(c.toDataURL(), "MUHAKI-Express.png");
}
function Handoff({
  d,
  language,
  preferred,
  t,
}: {
  d: Study;
  language: string;
  preferred: string;
  t: T;
}) {
  const [include, I] = useState(false),
    [agree, Y] = useState(false),
    [status, S] = useState(0);
  const dest = preferred;
  const popup = useRef<Window | null>(null);
  const payload = transfer(d, include);
  const offline = location.protocol === "file:";
  useEffect(() => {
    if (!agree || status !== 1) return;
    let sent = false;
    function receive(e: MessageEvent) {
      if (!popup.current || e.origin !== dest || e.source !== popup.current)
        return;
      if (e.data === "muhaki:ready" && !sent) {
        sent = true;
        popup.current.postMessage(
          { type: "express:study", data: payload },
          dest,
        );
      }
      if (sent && e.data === "muhaki:received") {
        popup.current = null;
        S(2);
      }
    }
    const timer = setTimeout(() => {
      popup.current = null;
      S(3);
    }, 20000);
    window.addEventListener("message", receive);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [agree, status, d, include, dest]);
  return (
    <details className="mx-transfer">
      <summary>
        {t("استكمال الدراسة في MUHAKI الكامل", "Continue in full MUHAKI")}
      </summary>
      <p>
        {t(
          "لن تنتقل تفاصيل الرخص أو المصدر أو السؤالان المتخصصان. أعد التحقق من التقدير في التطبيق الكامل.",
          "Licence details, source and the two specialist answers stay here. Validate the estimate in the full app.",
        )}
      </p>
      {d.name && (
        <label>
          <input
            type="checkbox"
            checked={include}
            onChange={(e) => {
              I(e.target.checked);
              Y(false);
              S(0);
              popup.current = null;
            }}
          />
          {t("تضمين اسم المؤسسة", "Include organisation name")}
        </label>
      )}
      <p className="mx-note">
        {dest} · {payload.name || t("بدون اسم", "Anonymous")} · {d.count}{" "}
        {t("تطبيق", "apps")} ·{" "}
        {d.cost.toLocaleString("en-US", { maximumFractionDigits: 15 })}{" "}
        {d.currency} · {d.rate}% ·{" "}
        {t("الأهداف والتكاليف والملكية", "Alignment, cost and ownership")}{" "}
        <bdi>{d.check.join(" / ")}</bdi>
      </p>
      {offline ? (
        <p>
          {t(
            "المعاينة المحلية تدعم النقل بالملف فقط.",
            "Local preview supports file transfer only.",
          )}
        </p>
      ) : (
        <label>
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => {
              Y(e.target.checked);
              S(0);
              popup.current = null;
            }}
          />
          {t(
            "أوافق على إرسال البيانات المعروضة إلى الوجهة أعلاه.",
            "I consent to sending the preview above to this destination.",
          )}
        </label>
      )}
      <div className="mx-row">
        {!offline && (
          <button
            disabled={!agree || status === 1}
            className="primary"
            onClick={() => {
              signal("express_open")
              popup.current = window.open(
                dest + "/?from=express&lang=" + language,
                "_blank",
              );
              S(popup.current ? 1 : 3);
            }}
          >
            {t("نقل إلى محاكي", "Transfer to MUHAKI")}
          </button>
        )}
        <button onClick={() => json(payload, "MUHAKI-Transfer")}>
          {t("تنزيل ملف النقل", "Download transfer file")}
        </button>
        <a target="_blank" rel="noreferrer" onClick={()=>signal("express_open")} href={dest + "/?lang=" + language}>
          {t("فتح دون بيانات ↗", "Open without data ↗")}
        </a>
      </div>
      <p role="status">
        {
          [
            "",
            t("بانتظار التأكيد…", "Awaiting confirmation…"),
            t("تم استلام الدراسة.", "Study received."),
            t(
              "لم يتأكد الاستلام. استخدم الملف أو أعد المحاولة.",
              "No confirmation. Use the file or retry.",
            ),
          ][status]
        }
      </p>
    </details>
  );
}
export function Express({
  language,
  destination = completeURL,
  catalog = products,
  images = {},
}: {
  language: "ar" | "en";
  destination?: string;
  catalog?: Product[];
  images?: Record<string, string>;
}) {
  const ar = language === "ar",
    t: T = (a, b) => (ar ? a : b),
    dir = ar ? "rtl" : "ltr";
  const [d, set] = useState(() => fresh()),
    [step, stepTo] = useState(0),
    [hide, H] = useState(false),
    [saved, L] = useState<Entry[]>([]),
    [compare, B] = useState(-1),
    [notice, N] = useState(""),
    [help, F] = useState(false),
    [card, P] = useState(false);
  useEffect(() => {
    const reset = () => P(false);
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);
  const root = useRef<HTMLElement>(null);
  const patch = (fields: Partial<Study>) => {
    set({ ...d, ...fields });
    N("");
  };
  function go(i: number) {
    if(i===1&&step===0)signal("express_start")
    if(i===3&&step===2)signal("express_complete")
    if (i !== 3) H(false);
    stepTo(i);
    N("");
    F(false);
    requestAnimationFrame(() => {
      root.current?.focus({ preventScroll: true });
      root.current?.scrollIntoView({ block: "start" });
    });
  }
  useEffect(() => {
    try {
      L(historySchema.parse(JSON.parse(localStorage.getItem(key) || "[]")));
    } catch {
      N(t("تعذّر قراءة السجل المحلي.", "Local history unavailable."));
    }
  }, []);
  const { titles, questions, reasons } = content(t),
    q = questions(d.goal),
    r = evaluate(d);
  const valid = schema.safeParse(d).success,
    done = valid && r.complete === 100;
  const demo = d.sample >= 0,
    example = samples[d.sample],
    org = hide
      ? t("عرض خاص", "Private view")
      : d.name.trim() || t("مؤسستي", "My organisation");
  const label = demo
    ? t("مثال افتراضي", "Demo") + " · " + example?.[ar ? 0 : 1]
    : org;
  const fmt = (n: number) =>
      n.toLocaleString("en-US", {
        maximumFractionDigits: d.currency === "KWD" ? 3 : 2,
      }),
    money = (n: number) => (hide ? "••••" : fmt(n) + " " + d.currency);
  const stage = [
    t("الهدف", "Goal"),
    t("البيانات", "Data"),
    t("التقييم", "Assessment"),
    t("النتائج", "Results"),
  ];
  const quality = [
    t("أولية", "Preliminary"),
    t("متوسطة", "Moderate"),
    t("موثّقة ذاتيًا", "Self-verified"),
  ][r.quality]!;
  const maturity =
    r.score < 40
      ? t("ناشئة", "Emerging")
      : r.score < 70
        ? t("نامية", "Developing")
        : r.score < 90
          ? t("منظّمة", "Established")
          : t("متقدمة", "Advanced");
  const priority = q[r.order[0]!]![0]!;
  const rows = [
    [
      t("الصحة الأولية", "Preliminary health"),
      r.score + t(" من 100 · ", " / 100 · ") + maturity,
    ],
    [t("الأولوية", "Priority"), priority],
    [t("التطبيقات", "Applications"), fmt(d.count)],
    [t("الإنفاق السنوي", "Annual spend"), money(d.cost)],
    [
      t("وفر محتمل", "Potential savings") + " · " + d.rate + "%",
      money(r.saving),
    ],
    [t("بعد الترشيد", "After optimisation"), money(r.after)],
    [t("اكتمال المدخلات", "Input completeness"), r.complete + "%"],
    [t("جودة البيانات", "Data quality"), quality],
  ];
  const assumptions = t(
    "تقدير سنوي بافتراض تكلفة متساوية لكل تطبيق وتقريب عدد التطبيقات لأسفل، قبل تكاليف الانتقال. التقييم الذاتي = مجموع الدرجات × ٤.",
    "Annual estimate at equal cost per app, rounding app count down, before migration costs. Self-assessment = sum of ratings × 4.",
  );
  const weeks = [
    t("الأسبوع الأول", "Week 1"),
    t("الأسبوع الثاني", "Week 2"),
    t("الأسبوعان ٣ و٤", "Weeks 3–4"),
  ];
  const plan = [
    ...new Set([
      r.order[0]!,
      r.order[1]!,
      r.order.find((i) => i >= 3)!,
      ...r.order,
    ]),
  ].slice(0, 3);
  const scenarios = [
    t("متحفظ", "Conservative"),
    t("متوازن", "Balanced"),
    t("طموح", "Ambitious"),
  ].map((title, i) => ({
    title,
    rate: (i + 1) * 10,
    ...scenario(d, (i + 1) * 10),
  }));
  const licence =
    t("قيمة الرخص غير المستخدمة سنويًا", "Annual idle licence value") +
    " · " +
    (d.licences ? money(r.unused) : "—") +
    " · " +
    t(
      "راجع التجديد، لا تُضاف للوفر.",
      "Check renewals. Excluded from savings.",
    );
  function restore(data: Study) {
    set(data);
    H(false);
    B(-1);
    go(evaluate(data).complete === 100 ? 3 : 1);
  }
  function field(
    k: "cost" | "count" | "paid" | "used" | "price",
    title: string,
  ) {
    return (
      <label>
        {title}
        <input
          type="number"
          min={k === "used" || k === "cost" || k === "price" ? 0 : 1}
          step={k === "price" || k === "cost" ? "any" : 1}
          value={d[k] === 0 && k !== "used" ? "" : d[k]}
          onChange={(e) =>
            patch({
              [k]: Number(e.target.value),
              ...(k === "cost" || k === "count"
                ? { source: "estimate" as const }
                : {}),
            })
          }
        />
      </label>
    );
  }
  const art = (name: string) => images[name] || "/family/" + name + ".webp";
  const metrics = (
    <div className="mx-metrics">
      {rows.map(([a, b]) => (
        <div key={a}>
          <small>{a}</small>
          <strong>
            <bdi>{b}</bdi>
          </strong>
        </div>
      ))}
    </div>
  );
  const actions = (
    <div className="mx-plan">
      {plan.map((j, i) => (
        <div key={j}>
          <small>
            {weeks[i]} · {q[j]![0]} <bdi>{r.values[j]}/5</bdi>
          </small>
          <p>{q[j]![1]}</p>
        </div>
      ))}
    </div>
  );
  return (
    <section
      className="mx13"
      ref={root}
      tabIndex={-1}
      dir={dir}
      lang={language}
    >
      <header>
        <div>
          <small dir="ltr">MUHAKI　/　Express 2.0</small>
          <h1>{t("محاكي المؤسسة الرقمية", "Digital enterprise simulator")}</h1>
          <p>
            {t(
              "من التقييم الأولي إلى خطة عمل في ٣٠ يومًا",
              "From a quick assessment to a 30-day plan",
            )}
          </p>
        </div>
        <b>
          {
            [
              t("٣–٥ دقائق", "3–5 min"),
              t("٣ دقائق متبقية", "3 min left"),
              t("دقيقتان متبقيتان", "2 min left"),
              t("اكتمل التقييم", "Complete"),
            ][step]
          }
        </b>
      </header>
      <nav>
        {stage.map((s, i) => (
          <button
            key={i}
            aria-current={step === i ? "step" : undefined}
            disabled={i > step}
            onClick={() => go(i)}
          >
            <span>{step > i ? <Check size={15} /> : i + 1}</span>
            {s}
          </button>
        ))}
      </nav>
      <div className="mx-body">
        <div className="mx-archi">
          <img
            src={art("Archi")}
            alt="Archi"
            style={{ transform: "rotate(" + [-6, 3, -3, 6][step] + "deg)" }}
          />
          <div>
            <b>Archi　{["✦", "✎", "?", "✓"][step]}</b>　
            {
              [
                t(
                  "ما القرار الذي تريد اتخاذه؟",
                  "Which decision are you exploring?",
                ),
                t(
                  "استخدم تكلفة سنة كاملة بعملة واحدة.",
                  "Use one year of costs in a single currency.",
                ),
                t(
                  "قيّم ما يطبّقه فريقك اليوم.",
                  "Rate what your team actually does today.",
                ),
                t(
                  "ابدأ بالأولوية الأولى ثم اختبر أثرها.",
                  "Start with the first priority and test its impact.",
                ),
              ][step]
            }{" "}
            <button aria-expanded={help} onClick={() => F(!help)}>
              {help ? t("إغلاق", "Close") : t("اشرح لي", "Explain")}
            </button>
            {help && (
              <p>
                {
                  [
                    t(
                      "الهدف يغيّر آخر سؤالين وخطة العمل والأدوات المقترحة.",
                      "Your goal shapes two questions, the plan and recommended tools.",
                    ),
                    t(
                      "اجمع تكاليف تشغيل التطبيقات ودعمها ورخصها مرة واحدة. تغيير العملة لا يحوّل المبالغ.",
                      "Include operations, support and licensing once. Switching currency does not convert amounts.",
                    ),
                    t(
                      "١ = غائبة، ٢ = فردية، ٣ = متكررة، ٤ = موثقة، ٥ = تُقاس وتُحسّن.",
                      "1 absent, 2 ad hoc, 3 repeated, 4 documented, 5 measured and improved.",
                    ),
                    assumptions,
                  ][step]
                }
              </p>
            )}
          </div>
        </div>
        {step === 0 && (
          <>
            <h2>{t("اختر هدفك", "Choose your goal")}</h2>
            <div className="mx-grid">
              {goals.map((g, i) => {
                const Icon = icons[i]!;
                return (
                  <button
                    key={g}
                    aria-pressed={d.goal === g}
                    onClick={() =>
                      patch({ goal: g, extra: g === d.goal ? d.extra : [0, 0] })
                    }
                  >
                    <Icon />
                    {titles[g]}
                    {d.goal === g && <Check size={17} />}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <h2>{titles[d.goal]}</h2>
            <div className="mx-fields">
              <label>
                {t("مصدر المثال", "Starting point")}
                <select
                  value={d.sample}
                  onChange={(e) => set(fresh(d.goal, Number(e.target.value)))}
                >
                  <option value={-1}>{t("مؤسستي", "My organisation")}</option>
                  {samples.map((s, i) => (
                    <option key={i} value={i}>
                      {s[ar ? 0 : 1]} · {t("افتراضي", "Demo")}
                    </option>
                  ))}
                </select>
              </label>
              {!demo ? (
                <label>
                  {t("اسم المؤسسة (اختياري)", "Organisation (optional)")}
                  <input
                    maxLength={120}
                    value={d.name}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                </label>
              ) : (
                <p>
                  {t(
                    "هذه أرقام توضيحية وليست متوسطات للقطاع.",
                    "Illustrative figures, not sector benchmarks.",
                  )}
                </p>
              )}
              {field(
                "count",
                t("عدد التطبيقات · 1–100,000", "Apps · 1–100,000"),
              )}
              {field("cost", t("إجمالي التكلفة السنوية", "Total annual cost"))}
              <label>
                {t("العملة دون تحويل", "Currency (no conversion)")}
                <select
                  value={d.currency}
                  onChange={(e) =>
                    patch({ currency: e.target.value as Study["currency"] })
                  }
                >
                  {currencies.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              {!demo && (
                <label>
                  {t("أساس الأرقام", "Basis of figures")}
                  <select
                    value={d.source}
                    onChange={(e) =>
                      patch({ source: e.target.value as Study["source"] })
                    }
                  >
                    <option value="estimate">{t("تقدير", "Estimate")}</option>
                    <option value="records">
                      {t("سجلات داخلية", "Internal records")}
                    </option>
                    <option value="verified">
                      {t("راجعتها مع المالية", "Checked with finance")}
                    </option>
                  </select>
                </label>
              )}
            </div>
            <label className="mx-note">
              <input
                type="checkbox"
                checked={d.licences}
                onChange={(e) =>
                  patch({
                    licences: e.target.checked,
                    paid: 0,
                    used: 0,
                    price: 0,
                  })
                }
              />
              {t(
                "فحص اختياري لرخص منتج واحد",
                "Optional licence check for one product",
              )}
            </label>
            {d.licences && (
              <>
                <div className="mx-grid">
                  {field("paid", t("المقاعد المدفوعة", "Paid seats"))}
                  {field("used", t("المستخدمة", "Used seats"))}
                  {field("price", t("سعر المقعد سنويًا", "Annual seat price"))}
                </div>
                {valid && <p>{licence}</p>}
              </>
            )}
            {!valid && (
              <p role="status">
                {t(
                  "أدخل عددًا صحيحًا للتطبيقات وتكلفة سنوية موجبة حتى 10 تريليونات. عند فحص الرخص، أدخل السعر وعدد المقاعد بحيث لا يتجاوز المستخدم المدفوع.",
                  "Enter a whole app count and positive annual cost up to 10 trillion. For licences enter a price and whole seat counts, used ≤ paid.",
                )}
              </p>
            )}
          </>
        )}
        {step === 2 && (
          <>
            <h2>
              {titles[d.goal]} · {r.values.filter(Boolean).length}/5
            </h2>
            <p>
              {t(
                "١ غائبة · ٢ فردية · ٣ متكررة · ٤ موثّقة · ٥ تُقاس وتُحسّن",
                "1 Absent · 2 Ad hoc · 3 Repeated · 4 Documented · 5 Measured and improved",
              )}
            </p>
            {q.map(([question], i) => (
              <div
                className="mxrate"
                role="group"
                aria-label={question!}
                key={i}
              >
                <b>{question}</b>
                <div dir="ltr">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      aria-pressed={r.values[i] === v}
                      onClick={() => {
                        const answers = [...r.values];
                        answers[i] = v;
                        patch({
                          check: answers.slice(0, 3),
                          extra: answers.slice(3),
                        });
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
        {step < 3 ? (
          <div className="mx-row end">
            {step > 0 && (
              <button onClick={() => go(step - 1)}>
                {t("السابق", "Back")}
              </button>
            )}
            <button
              className="primary"
              disabled={step === 1 ? !valid : step === 2 && !done}
              onClick={() => go(step + 1)}
            >
              {step === 2
                ? t("اعرض النتائج", "Show results")
                : t("التالي", "Next")}
              <ArrowRight
                size={18}
                style={{ transform: ar ? "rotate(180deg)" : "" }}
              />
            </button>
          </div>
        ) : (
          <>
            <div className="mx-row">
              <h2>
                {label} · {titles[d.goal]}
              </h2>
              <label>
                <input
                  type="checkbox"
                  checked={hide}
                  onChange={(e) => H(e.target.checked)}
                />
                {t("إخفاء الاسم والمبالغ", "Hide name and amounts")}
              </label>
            </div>
            <div className="mx-id">{metrics}</div>
            <small>
              {t(
                "التقييم يشمل خمس ممارسات. يعيد التطبيق الكامل حساب الصحة حسب نطاقه.",
                "This score covers five practices. Full MUHAKI recalculates health using its own scope.",
              )}
            </small>
            <div className="mx-row">
              <button
                onClick={() => image(ar, label + " · " + titles[d.goal], rows)}
              >
                <Download size={16} /> PNG
              </button>
              {[true, false].map((isCard) => (
                <button
                  key={String(isCard)}
                  onClick={() => {
                    P(isCard);
                    requestAnimationFrame(() =>
                      requestAnimationFrame(() => window.print()),
                    );
                  }}
                >
                  <Printer size={16} />
                  {isCard
                    ? t("بطاقة PDF", "Card PDF")
                    : t("طباعة التقرير / PDF", "Print report / PDF")}
                </button>
              ))}
            </div>
            <details>
              <summary>
                {t("كيف حُسبت النتيجة؟", "How was this calculated?")}
              </summary>
              <p>{assumptions}</p>
              <p>
                {t(
                  "الجودة أولية للأمثلة والتقديرات، ومتوسطة للسجلات، وتصبح موثّقة ذاتيًا عند مراجعة المالية وإكمال التقييم وتفصيل الرخص. لا تمثل ضمانًا للدقة.",
                  "Examples and estimates are preliminary. Records give moderate support. Check with finance, complete the ratings and add licence details for self-verified status. This does not guarantee accuracy.",
                )}
              </p>
            </details>
            <h2>
              {t(
                "ماذا لو خفّضنا عدد التطبيقات؟",
                "What if we reduced the app count?",
              )}
            </h2>
            <div className="mx-grid">
              {scenarios.map((s) => (
                <button
                  key={s.rate}
                  className="mx-bar"
                  aria-pressed={d.rate === s.rate}
                  onClick={() => patch({ rate: s.rate })}
                >
                  <b>
                    {s.title} · {s.rate}%
                  </b>
                  <span style={{ width: (s.apps / d.count) * 300 + "%" }} />
                  <bdi>{money(s.saving)}</bdi>
                </button>
              ))}
            </div>
            <label>
              {t("نسبة مخصصة", "Custom rate")} · {d.rate}%
              <input
                type="range"
                min="0"
                max="100"
                value={d.rate}
                onChange={(e) => patch({ rate: Number(e.target.value) })}
              />
            </label>
            <p aria-live="polite">
              {r.apps} {t("تطبيق مرشّح", "candidate apps")} ·{" "}
              {t("قبل", "Before")} {money(d.cost)} · {t("بعد", "After")}{" "}
              {money(r.after)} · {t("وفر محتمل", "Potential savings")}{" "}
              {money(r.saving)}
            </p>
            <small>{assumptions}</small>
            {d.licences && <p className="mx-note">{licence}</p>}
            <h2>{t("أولويات الثلاثين يومًا", "30-day priorities")}</h2>
            {actions}
            <h2>{t("أدوات تناسب هدفك", "Tools for your goal")}</h2>
            <div className="mx-grid">
              {Array.from(
                new Set([...plan, 3, 4, ...r.order].map((i) => q[i]![2]!)),
              )
                .map((name) =>
                  catalog.find(
                    (p) => p.name.toLowerCase() === name.toLowerCase(),
                  ),
                )
                .filter((p): p is Product => !!p)
                .slice(0, 3)
                .map((p) => (
                  <a
                    key={p.id}
                    target="_blank"
                    rel="noreferrer"
                    href={"https://www.e20e.tools/product/" + p.id}
                  >
                    <img src={art(p.name)} alt="" />
                    <b>{p.name}</b>
                    <small>
                      {p.comingSoon
                        ? t("قريبًا", "Coming soon")
                        : t("متاح", "Available")}
                    </small>
                    <p>{reasons[p.name as keyof typeof reasons]}</p>
                  </a>
                ))}
            </div>
            <div className="mx-row">
              <a href="https://dt.guide/" target="_blank" rel="noreferrer">
                {t("تعلّم عن", "Explore")} {titles[d.goal]} · DT.Guide ↗
              </a>
              <a href="https://taqnia.me/" target="_blank" rel="noreferrer">
                {t("استشارة حول", "Get advice on")} {priority} · TAQNIA.ME ↗
              </a>
            </div>
            {!hide && (
              <Handoff
                key={JSON.stringify(d)}
                d={d}
                language={language}
                t={t}
                preferred={destination}
              />
            )}
            {createPortal(
              <article lang={language} dir={dir} className="mx-paper">
                <header>
                  <b>MUHAKI　/　Express 2.0</b>
                  <span>
                    {new Date().toLocaleDateString(ar ? "ar-EG" : "en-GB")}
                  </span>
                </header>
                <h1>{label}</h1>
                <h2>
                  {titles[d.goal]} ·{" "}
                  {card
                    ? t("بطاقة المؤسسة", "Enterprise profile")
                    : t("التقرير التنفيذي", "Executive report")}
                </h2>
                {metrics}
                {!card && (
                  <>
                    <h2>
                      {t("سيناريوهات سنوية", "Annual scenarios")} · {d.currency}
                    </h2>
                    {scenarios.map((s) => (
                      <div className="mx-line" key={s.rate}>
                        <b>
                          {s.title} · {s.rate}%
                        </b>
                        <span>
                          {s.apps} {t("تطبيق", "apps")}
                        </span>
                        <span>
                          {t("وفر", "Save")} {money(s.saving)}
                        </span>
                        <span>
                          {t("بعد", "After")} {money(s.after)}
                        </span>
                      </div>
                    ))}
                    {d.licences && <p>{licence}</p>}
                    <h2>
                      {t(
                        "ثلاث فرص وخطة ٣٠ يومًا",
                        "Three opportunities and a 30-day plan",
                      )}
                    </h2>
                    {actions}
                  </>
                )}
                <footer>
                  <div>
                    {assumptions}
                    <br />
                    <b dir="ltr">muhaki.e20e.tools</b>
                  </div>
                  <svg viewBox={"0 0 " + size + " " + size}>
                    <path d={path} />
                  </svg>
                </footer>
              </article>,
              document.body,
            )}
          </>
        )}
        {!hide && (
          <details className="mx-history">
            <summary>
              {t("الحفظ والاستيراد والمقارنة", "Save, import and compare")}
            </summary>
            <p>
              <ShieldCheck size={16} />
              {t(
                "الحفظ اختياري وغير مشفر على هذا الجهاز لآخر ١٠ دراسات. ملفات Express تتضمن كل الحقول. الاستيراد يستبدل الدراسة الحالية.",
                "Optional unencrypted storage on this device for the last 10 studies. Express files include all inputs. Import replaces the current study.",
              )}
            </p>
            <div className="mx-row">
              <button
                disabled={!valid}
                onClick={() => {
                  try {
                    const entries = [
                      { time: Date.now(), data: d },
                      ...saved,
                    ].slice(0, 10);
                    localStorage.setItem(key, JSON.stringify(entries));
                    L(entries);
                    B(-1);
                    N(t("تم الحفظ محليًا", "Saved locally"));
                  } catch {
                    N(
                      t(
                        "تعذّر الحفظ، نزّل الملف.",
                        "Storage unavailable. Download a file.",
                      ),
                    );
                  }
                }}
              >
                {t("حفظ محلي", "Save locally")}
              </button>
              <button
                disabled={!valid}
                onClick={() => json(d, "MUHAKI-Express-2")}
              >
                {t("تنزيل دراسة Express", "Export Express study")}
              </button>
              <label>
                {t("استيراد", "Import")}
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    try {
                      if (f.size > 50000) throw Error();
                      restore(readStudy(JSON.parse(await f.text())));
                    } catch {
                      N(
                        t(
                          "ملف غير صالح أو كبير.",
                          "Invalid or oversized file.",
                        ),
                      );
                    }
                  }}
                />
              </label>
            </div>
            {saved.map(({ time, data }, i) => (
              <div className="mx-row" key={time}>
                <span>
                  {data.name || titles[data.goal]} ·{" "}
                  {new Date(time).toLocaleString(ar ? "ar-EG" : "en-GB")}
                </span>
                <button onClick={() => restore(data)}>
                  {t("استئناف", "Resume")}
                </button>
                {step === 3 && (
                  <button
                    disabled={evaluate(data).complete !== 100}
                    onClick={() => B(i)}
                  >
                    {t("مقارنة", "Compare")}
                  </button>
                )}
              </div>
            ))}
            {step === 3 &&
              saved[compare] &&
              (() => {
                const prev = saved[compare]!.data,
                  old = evaluate(prev);
                return (
                  <p className="mx-note">
                    {t("التغير عن", "Change from")}{" "}
                    {prev.name || titles[prev.goal]} ·{" "}
                    {prev.goal === d.goal
                      ? t("فرق النقاط", "Score change") +
                        " " +
                        (r.score - old.score)
                      : t("هدف مختلف", "Different goal")}{" "}
                    · {t("فرق عدد التطبيقات", "App change")}{" "}
                    {d.count - prev.count} ·{" "}
                    {prev.currency === d.currency
                      ? t("فرق الإنفاق", "Spend change") +
                        " " +
                        money(d.cost - prev.cost)
                      : t("عملتان مختلفتان", "Different currencies")}
                  </p>
                );
              })()}
            <button
              onClick={() => {
                try {
                  localStorage.removeItem(key);
                  L([]);
                  restore(fresh());
                  go(0);
                  N(t("تم المسح", "Cleared"));
                } catch {
                  N(t("تعذّر المسح", "Unable to clear"));
                }
              }}
            >
              {t("مسح الدراسة والسجل المحلي", "Clear study and local history")}
            </button>
            <p role="status">{notice}</p>
          </details>
        )}
      </div>
    </section>
  );
}
