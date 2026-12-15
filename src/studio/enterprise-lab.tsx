import { useEffect, useRef, useState } from "react";
import { FlaskConical, Printer, RotateCcw, ChevronDown } from "lucide-react";
import { useLanguage } from "@/lib/language";
import type { Product } from "@/lib/catalog";
import { scenarios, readiness, outlook } from "@/lib/enterprise-lab";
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
  const model = scenarios[sector]!;
  const [scores, setScores] = useState<number[]>([...model.scores]);
  const [percent, setPercent] = useState(20);
  function reset(index: number) {
    setSector(index);
    setScores([...scenarios[index]!.scores]);
    setPercent(20);
  }
  const { score, priorities } = readiness(scores);
  const { remaining, retired, annual, net } = outlook(
    model.apps,
    model.cost,
    model.migration,
    percent,
  );
  const money = (n: number) =>
    new Intl.NumberFormat(i ? "en-US" : "ar-SA", {
      style: "currency",
      currency: "SAR",
      maximumFractionDigits: 0,
    }).format(n);
  const tasks = priorities.length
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
            "جرّب تقليص عدد التطبيقات في مؤسسة افتراضية واحسب الأثر المالي.",
            "Explore the financial impact of retiring applications in a fictional organisation.",
          )}
        </span>
        <ChevronDown aria-hidden />
      </summary>
      <div className="lab-body">
        <div className="lab-row">
          <label>
            {t("المؤسسة الافتراضية", "Sample organisation")}{" "}
            <select
              value={sector}
              onChange={(e) => reset(Number(e.target.value))}
            >
              {scenarios.map((s, k) => (
                <option key={k} value={k}>
                  {s.name[i]}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => reset(sector)}>
            <RotateCcw size={16} />
            {t("إعادة التجربة", "Reset scenario")}
          </button>
        </div>
        <div className="lab-grid">
          <section>
            <h3>
              {t("جاهزية الفريق", "Team readiness")}{" "}
              <b aria-live="polite">{score}%</b>
            </h3>
            <p>
              {t(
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
                  {[t("لا", "No"), t("جزئيًا", "Partly"), t("نعم", "Yes")].map(
                    (name, j) => (
                      <option key={j} value={j}>
                        {name}
                      </option>
                    ),
                  )}
                </select>
              </label>
            ))}
          </section>
          <section className="lab-finance">
            <h3>{t("محاكاة التوفير", "Savings simulator")}</h3>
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
                max="50"
                step="5"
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
                [t("صافي السنة الأولى", "First-year net"), retired ? net : 0],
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
        <div className="lab-links">
          {areas
            .filter((_, k) => !priorities.length || priorities.includes(k))
            .map((a) => {
              const product = products.find((p) => p.id === a.id);
              return (
                product && (
                  <a key={a.id} href={"/product/" + product.id}>
                    {product.name} · {product.label}
                    {product.comingSoon ? t(" (قريبًا)", " (Coming soon)") : ""}
                  </a>
                )
              );
            })}
        </div>
        <div className="lab-row">
          <div className="lab-links">
            <a href="https://dt.guide/en" rel="noreferrer" target="_blank">
              {t("التعلّم عبر", "Learn with")} DT.Guide ↗
            </a>
            <a href="https://www.taqnia.me/" rel="noreferrer" target="_blank">
              {t("استشارات", "Consulting with")} TAQNIA ↗
            </a>
          </div>
          <button type="button" onClick={() => window.print()}>
            <Printer size={17} />
            {t("طباعة أو حفظ PDF", "Print or save PDF")}
          </button>
        </div>
      </div>
    </details>
  );
}
