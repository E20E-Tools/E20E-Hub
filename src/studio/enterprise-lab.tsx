import { useEffect, useRef, useState } from "react";
import { FlaskConical, Printer, RotateCcw, ChevronDown } from "lucide-react";
import { useLanguage } from "@/lib/language";
import type { Product } from "@/lib/catalog";
import {
  scenarios,
  readiness,
  outlook,
  readAmount,
} from "@/lib/enterprise-lab";
import "./enterprise-lab.css";

const areas = [
  {
    id: "landscape",
    question: [
      "هل لدينا سجل محدّث للتقنيات؟",
      "Is our technology inventory up to date?",
    ],
    task: [
      "احصر التقنيات المتكررة وحدّد مالك كل تقنية.",
      "List duplicate technologies and assign each an owner.",
    ],
  },
  {
    id: "archone",
    question: [
      "هل وثّقنا اعتماد الأنظمة على بعضها؟",
      "Have we mapped system dependencies?",
    ],
    task: [
      "ارسم تدفق البيانات وحدّد الأنظمة التي ستتأثر بالإيقاف.",
      "Map data flows and identify systems affected by retirement.",
    ],
  },
  {
    id: "radar",
    question: [
      "هل نراجع مخاطر التقنيات بانتظام؟",
      "Do we review technology risks regularly?",
    ],
    task: [
      "قيّم مخاطر كل بديل وحدّد معايير قبول الانتقال.",
      "Assess each alternative and define migration acceptance criteria.",
    ],
  },
];

const emptyOrganisation = {
  name: "",
  apps: "",
  total: "",
  average: "",
  migration: "",
  currency: "SAR",
  basis: "total" as "total" | "average",
  scores: [-1, -1, -1],
  percent: 20,
};

export function EnterpriseLab({ products }: { products: Product[] }) {
  const { language, dir } = useLanguage();
  const i = language === "ar" ? 0 : 1;
  const t = (ar: string, en: string) => (i ? en : ar);
  const [sector, setSector] = useState(0);
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function openLinkedLab() {
      if (window.location.hash !== "#enterprise-lab" || !panel.current) return;
      panel.current.open = true;
      panel.current.scrollIntoView({ block: "start" });
    }
    openLinkedLab();
    window.addEventListener("hashchange", openLinkedLab);
    return () => window.removeEventListener("hashchange", openLinkedLab);
  }, []);
  const [own, setOwn] = useState(emptyOrganisation);
  const custom = sector === -1;
  const [exampleScores, setExampleScores] = useState<number[]>([
    ...scenarios[0].scores,
  ]);
  const [examplePercent, setExamplePercent] = useState(20);
  const { scores, percent } = custom
    ? own
    : { scores: exampleScores, percent: examplePercent };
  function setScores(scores: number[]) {
    if (custom) setOwn({ ...own, scores });
    else setExampleScores(scores);
  }
  function setPercent(percent: number) {
    if (custom) setOwn({ ...own, percent });
    else setExamplePercent(percent);
  }
  function reset(index: number) {
    setSector(index);
    if (index === -1) return;
    setExampleScores([...scenarios[index]!.scores]);
    setExamplePercent(20);
  }
  const apps = readAmount(own.apps, true);
  const amount = readAmount(own[own.basis]);
  const migration = readAmount(own.migration);
  const total =
    own.basis === "total"
      ? amount
      : amount !== null && apps
        ? amount * apps
        : null;
  const model = custom
    ? apps &&
      amount !== null &&
      migration !== null &&
      total !== null &&
      total < 1e13
      ? {
          apps,
          cost: own.basis === "total" ? amount / apps : amount,
          migration,
        }
      : null
    : scenarios[sector]!;
  const assessed = !scores.includes(-1);
  const { score, priorities } = assessed
    ? readiness(scores)
    : { score: null, priorities: [] as number[] };
  const { remaining, retired, annual, net } = outlook(
    model?.apps ?? 0,
    model?.cost ?? 0,
    model?.migration ?? 0,
    percent,
  );
  const money = (n: number) =>
    new Intl.NumberFormat(i ? "en-US" : "ar-SA", {
      style: "currency",
      currency: custom ? own.currency : "SAR",
      minimumFractionDigits: 0,
      maximumFractionDigits: custom ? 2 : 0,
    }).format(n);
  const tasks = !assessed
    ? t(
        "راجع سجل التطبيقات والاعتماديات والمخاطر قبل اختيار التطبيقات المرشحة للإيقاف.",
        "Review inventory, dependencies and risks before shortlisting applications.",
      )
    : priorities.length
      ? priorities.map((k) => areas[k]!.task[i]).join(" ")
      : t(
          "راجع السجل مع مالكي الأنظمة واعتمد قائمة أولية للإيقاف.",
          "Validate the shortlist with system owners.",
        );
  const plan = [
    tasks,
    t(
      "جرّب إيقاف تطبيق واحد في بيئة اختبار، وتحقق من استمرارية الخدمات وإمكانية الرجوع.",
      "Trial one retirement in a test environment. Verify service continuity and rollback.",
    ),
    t(
      "قارن التوفير الفعلي بتكلفة الانتقال قبل اعتماد بقية القائمة.",
      "Compare actual savings with migration costs before approving the remaining retirements.",
    ),
  ];
  return (
    <details ref={panel} className="ea-lab" id="enterprise-lab" dir={dir}>
      <summary>
        <FlaskConical aria-hidden />
        <span>
          <strong>
            {t("مختبر المؤسسة الرقمية", "Digital Enterprise Lab")}
          </strong>
          {t(
            "احسب أثر تقليص عدد التطبيقات ببيانات مؤسستك أو جرّب أحد الأمثلة.",
            "Estimate savings with your own application costs or explore a sample organisation.",
          )}
        </span>
        <ChevronDown aria-hidden />
      </summary>
      <div className="lab-body">
        <a className="lab-deep" href="/lab">
          <strong>{t("محاكي السريع", "MUHAKI Express")} ↗</strong>
          {t(
            "افحص مؤسستك وقدّر الوفر ثم انقل الدراسة إلى محاكي الكامل.",
            "Check your organisation, estimate savings and continue in MUHAKI.",
          )}
        </a>
        <div className="lab-row">
          <label>
            {t("السيناريو", "Scenario")}{" "}
            <select
              value={sector}
              onChange={(e) => reset(Number(e.target.value))}
            >
              <option value="-1">{t("مؤسستي", "My organisation")}</option>
              {scenarios.map((s, k) => (
                <option key={k} value={k}>
                  {s.name[i]}
                </option>
              ))}
            </select>
          </label>
          {custom && own.name.trim() && (
            <bdi className="lab-print-name">{own.name.trim()}</bdi>
          )}
          {!custom && (
            <button
              className="lab-own-start"
              type="button"
              onClick={() => reset(-1)}
            >
              {t("استخدم بيانات مؤسستي", "Use my organisation’s data")}
            </button>
          )}
          <button
            type="button"
            onClick={() => (custom ? setOwn(emptyOrganisation) : reset(sector))}
          >
            <RotateCcw size={16} />
            {custom
              ? t("مسح بياناتي", "Clear my data")
              : t("إعادة التجربة", "Reset scenario")}
          </button>
        </div>
        {custom && (
          <fieldset className="lab-own">
            <legend>{t("بيانات المؤسسة", "Organisation details")}</legend>
            <p>
              {t(
                "تُجرى الحسابات في هذه الصفحة فقط. تُمسح البيانات عند إعادة تحميلها.",
                "Calculations run on this page. Reloading clears your entries.",
              )}
            </p>
            <div className="lab-fields">
              <label>
                {t("اسم المؤسسة (اختياري)", "Organisation name (optional)")}
                <input
                  autoComplete="off"
                  dir="auto"
                  maxLength={64}
                  value={own.name}
                  onChange={(e) => setOwn({ ...own, name: e.target.value })}
                />
              </label>
              <label>
                {t("العملة", "Currency")}
                <select
                  value={own.currency}
                  onChange={(e) => setOwn({ ...own, currency: e.target.value })}
                >
                  {["SAR", "AED", "EGP", "QAR", "USD", "EUR", "GBP"].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label>
                {t("طريقة إدخال التكلفة", "Cost basis")}
                <select
                  value={own.basis}
                  onChange={(e) =>
                    setOwn({
                      ...own,
                      basis: e.target.value === "total" ? "total" : "average",
                    })
                  }
                >
                  <option value="total">
                    {t("إجمالي المحفظة", "Portfolio total")}
                  </option>
                  <option value="average">
                    {t("متوسط التطبيق", "Average per app")}
                  </option>
                </select>
              </label>
              {(["apps", own.basis, "migration"] as const).map((key) => {
                const count = key === "apps";
                const invalid =
                  own[key] !== "" && readAmount(own[key], count) === null;
                return (
                  <label key={key}>
                    {
                      {
                        apps: t("عدد التطبيقات", "Application count"),
                        total: t("إجمالي التكلفة السنوية", "Total annual cost"),
                        average: t(
                          "متوسط التكلفة السنوية للتطبيق",
                          "Annual cost per app",
                        ),
                        migration: t(
                          "تكلفة الانتقال لمرة واحدة",
                          "One-time migration cost",
                        ),
                      }[key]
                    }
                    <input
                      dir="ltr"
                      autoComplete="off"
                      inputMode={count ? "numeric" : "decimal"}
                      required
                      maxLength={24}
                      placeholder={
                        key === "migration"
                          ? t("0 إن لم توجد تكلفة", "0 if none")
                          : count
                            ? "120"
                            : "1,000.00"
                      }
                      value={own[key]}
                      aria-invalid={invalid}
                      onChange={(e) =>
                        setOwn({ ...own, [key]: e.target.value })
                      }
                    />
                    {invalid && (
                      <small>
                        {count
                          ? t(
                              "أدخل عددًا صحيحًا من 1 إلى 999,999,999.",
                              "Enter a whole number from 1 to 999,999,999.",
                            )
                          : t(
                              "أدخل مبلغًا موجبًا أو صفرًا بخانتين عشريتين كحد أقصى.",
                              "Enter zero or a positive amount with up to two decimals.",
                            )}
                      </small>
                    )}
                  </label>
                );
              })}
            </div>
            <small>
              {t(
                "اختر عملة واحدة لجميع التكاليف. تغيير العملة لا يحوّل المبالغ.",
                "Use one currency for all costs. Changing currency does not convert amounts.",
              )}
            </small>
          </fieldset>
        )}
        {!model ? (
          <p role="status" className="lab-incomplete">
            {total !== null && total >= 1e13
              ? t(
                  "يجب أن يقل الإجمالي السنوي عن 10 تريليونات.",
                  "Annual total must be below 10 trillion.",
                )
              : t(
                  "أدخل عدد التطبيقات والتكلفة السنوية وتكلفة الانتقال لعرض النتائج.",
                  "Enter application count, annual cost and migration cost to see results.",
                )}
          </p>
        ) : (
          <>
            <div className="lab-grid">
              <section>
                <h3>
                  {t("جاهزية الفريق", "Team readiness")}{" "}
                  <b aria-live="polite">
                    {score === null
                      ? t("غير مكتمل", "Incomplete")
                      : score + "%"}
                  </b>
                </h3>
                <p>
                  {custom
                    ? t(
                        "التقييم اختياري. أجب عن الأسئلة الثلاثة للحصول على توصيات مخصّصة.",
                        "Optional. Answer all three questions for tailored recommendations.",
                      )
                    : t(
                        "عدّل إجابات المثال. النتيجة تقديرية وتعطي الأسئلة الثلاثة وزنًا متساويًا.",
                        "Edit the sample answers. This indicative score weights all three questions equally.",
                      )}
                </p>
                {areas.map((a, k) => (
                  <label key={a.id}>
                    {a.question[i]}
                    <select
                      value={scores[k]}
                      onChange={(e) =>
                        setScores(
                          scores.map((n, j) =>
                            k === j ? Number(e.target.value) : n,
                          ),
                        )
                      }
                    >
                      {custom && (
                        <option value={-1}>
                          {t("بلا إجابة", "Unanswered")}
                        </option>
                      )}
                      {[
                        t("لا", "No"),
                        t("جزئيًا", "Partly"),
                        t("نعم", "Yes"),
                      ].map((name, j) => (
                        <option key={j} value={j}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </section>
              <section className="lab-finance">
                <h3>{t("محاكاة التوفير", "Savings simulator")}</h3>
                {custom && total !== null && (
                  <div className="lab-row">
                    {t("إجمالي التكلفة السنوية", "Total annual cost")}
                    <bdi>{money(total)}</bdi>
                  </div>
                )}
                <p>
                  {model.apps}{" "}
                  {t(
                    "تطبيقًا بمتوسط تكلفة سنوية للتطبيق الواحد",
                    "apps · average annual cost per app",
                  )}{" "}
                  {money(model.cost)}
                </p>
                <label>
                  {t("النسبة المستهدفة للإيقاف", "Target retirement rate")}{" "}
                  <b>{percent}%</b>
                  <input
                    type="range"
                    min="0"
                    max={custom ? 100 : 50}
                    step={custom ? 1 : 5}
                    value={percent}
                    aria-valuetext={percent + "%"}
                    onChange={(e) => setPercent(Number(e.target.value))}
                  />
                </label>
                <div aria-live="polite">
                  <p>
                    {t("إيقاف", "Retire")} {retired} · {t("متبقٍ", "Remaining")}{" "}
                    {remaining}
                  </p>
                  {[
                    [t("التوفير السنوي", "Annual savings"), annual],
                    [
                      t("تكلفة الانتقال مرة واحدة", "One-time migration"),
                      retired ? model.migration : 0,
                    ],
                    [
                      t("صافي السنة الأولى", "First-year net"),
                      retired ? net : 0,
                    ],
                  ].map(([name, value]) => (
                    <div className="lab-row" key={name}>
                      {name}
                      <bdi>{money(Number(value))}</bdi>
                    </div>
                  ))}
                </div>
                <small>
                  {t(
                    "نفترض إيقاف تطبيقات كاملة من بداية السنة وتوفير تكلفتها بالكامل، مع تقريب العدد لأسفل.",
                    "Assumes full cost avoidance from day one, rounding retired apps down.",
                  )}
                </small>
              </section>
            </div>
            <h3>{t("خطة العمل المقترحة", "Suggested action plan")}</h3>
            <ol>
              {plan.map((task, k) => (
                <li key={k}>
                  <b>
                    {t("اليوم", "Day")} {k * 30 + 1}–{(k + 1) * 30}
                  </b>
                  {!retired && k > 0
                    ? t(
                        k === 1
                          ? "راجع عقود التراخيص ونسب الاستخدام."
                          : "وثّق التكلفة الحالية كمرجع للمراجعة القادمة.",
                        k === 1
                          ? "Review licence agreements and usage."
                          : "Document baseline costs for the next review.",
                      )
                    : task}
                </li>
              ))}
            </ol>
            {assessed && (
              <div className="lab-links">
                {areas
                  .filter(
                    (_, k) => !priorities.length || priorities.includes(k),
                  )
                  .map((a) => {
                    const product = products.find((p) => p.id === a.id);
                    return (
                      product && (
                        <a key={a.id} href={"/product/" + product.id}>
                          {product.name} · {product.label}
                          {product.comingSoon
                            ? t(" (قريبًا)", " (Coming soon)")
                            : ""}
                        </a>
                      )
                    );
                  })}
              </div>
            )}
            <div className="lab-row">
              <div className="lab-links">
                <a href="https://dt.guide/en" rel="noreferrer" target="_blank">
                  {t("التعلّم عبر", "Learn with")} DT.Guide ↗
                </a>
                <a
                  href="https://www.taqnia.me/"
                  rel="noreferrer"
                  target="_blank"
                >
                  {t("استشارات", "Consulting with")} TAQNIA ↗
                </a>
              </div>
              <button type="button" onClick={() => window.print()}>
                <Printer size={17} />
                {t("طباعة أو حفظ PDF", "Print or save PDF")}
              </button>
            </div>
          </>
        )}
      </div>
    </details>
  );
}
