import { evaluate, budget, affected, type Study } from "./lab-study";
import { topics, risks, type Translate } from "./lab-topics";
import { readiness } from "./enterprise-lab";
import type { Sheet } from "./lab-files";

export function analysis(s: Study, t: Translate, ar: boolean) {
  const cash = (n: number) =>
    new Intl.NumberFormat(ar ? "ar-SA" : "en-US", {
      maximumFractionDigits: ["KWD", "BHD", "OMR", "JOD"].includes(s.currency)
        ? 3
        : 2,
    }).format(n);
  const fmt = (n: number | null, suffix = "") =>
    n === null ? "—" : cash(n) + suffix;
  const modules = topics(t),
    topic = modules[s.module]!;
  const labels = t(
    "متحفظ|متوازن|طموح",
    "Conservative|Balanced|Ambitious",
  ).split("|");
  const name = (k: number) =>
    s.plans[k]!.name || labels[k] || t("بديل ", "Option ") + (k + 1);
  const top = s.plans[s.pick]!,
    results = s.plans.map((p) => evaluate(s, p)),
    r = results[s.pick]!;
  const riskRows = s.risks
    .map(({ likelihood: l, impact: d }, k) => ({
      k,
      l,
      d,
      value: l * d,
      label: risks(t)[k]![0],
      action: risks(t)[k]![1],
    }))
    .sort((a, b) => b.value - a.value);
  const scores = s.answers.map((a) =>
    a.includes(-1) ? null : readiness(a).score,
  );
  const answers = s.answers[s.module]!;
  const gaps = topic.questions.filter((_, i) => answers[i] !== 2);
  const impacted = affected(s.rows, top.targets ?? []);
  const blocking = impacted.filter((a) => a.critical);
  const next = blocking.length
    ? t(
        "أوقف التنفيذ حتى مراجعة الأثر على الخدمات الحرجة.",
        "Pause implementation pending critical service review.",
      )
    : riskRows[0]!.value >= 15
      ? riskRows[0]!.action
      : gaps.length
        ? t("ابدأ بمراجعة ", "Start by reviewing ") + gaps[0]
        : topic.task;
  const { count, cost } = budget(s);
  const timing = t("المدة", "Period"),
    measure = t("المؤشر", "Metric"),
    value = t("القيمة", "Value"),
    plan = t("السيناريو", "Scenario"),
    year = t("السنة", "Year"),
    net = t("الصافي", "Net"),
    ready = t("الجاهزية", "Readiness"),
    task = t("الإجراء", "Action");
  const steps = [
    ["1–30", next],
    [
      "31–60",
      r.retired
        ? t(
            "اختبر التغيير على نطاق محدود وتحقق من الاعتماديات وخطة الرجوع.",
            "Pilot the change and verify dependencies and rollback.",
          )
        : t(
            "راجع استخدام التراخيص وعقود الدعم.",
            "Audit licences and support contracts.",
          ),
    ],
    [
      "61–90",
      t(
        "قارن التوفير الفعلي بالتقدير واعرض النتائج على مالك القرار.",
        "Compare realised savings to estimates and review with the decision owner.",
      ),
    ],
  ];
  const method = [
    [
      t("خط الأساس", "Baseline"),
      t(
        "تكلفة سنوية تنمو بالمعدل المحدد. التقدير النسبي يقرّب عدد التطبيقات لأسفل.",
        "Annual cost grows at the selected rate. Percentage scenarios round application counts down.",
      ),
    ],
    [
      t("التوفير", "Savings"),
      t(
        "متوسط التكلفة × عدد التطبيقات أو مجموع تكاليف الاختيار الفعلي، بعد تأخير البداية.",
        "Average cost × count or actual selected costs, prorated for delay.",
      ),
    ],
    [
      "TCO",
      t(
        "الاستثمار + تكاليف السنوات بعد التوفير والتشغيل الإضافي.",
        "Investment plus annual costs after savings and additional operations.",
      ),
    ],
    [
      "ROI",
      t(
        "صافي الأفق ÷ الاستثمار. غير معرّف إذا كان الاستثمار صفرًا.",
        "Horizon net divided by upfront investment. Undefined for zero investment.",
      ),
    ],
    [
      "NPV",
      t(
        "صافي التدفقات المخصومة بنهاية كل سنة ناقص الاستثمار الأولي.",
        "Year-end discounted cash flows less upfront investment.",
      ),
    ],
    [
      t("التعادل", "Break-even"),
      t(
        "أول استرداد للاستثمار بتدفقات شهرية منتظمة. الشرطة تعني عدم تحقق الاسترداد خلال المدة.",
        "First recovery using uniform monthly flows. A dash means no recovery within the horizon.",
      ),
    ],
  ];
  const sheets: Sheet[] = [
    {
      title: t("الملخص التنفيذي", "Executive summary"),
      rows: [
        [measure, value],
        [plan, name(s.pick)],
        [
          t("التطبيقات الحالية / المتبقية", "Current / remaining apps"),
          count + " / " + r.remaining,
        ],
        [t("التكلفة السنوية", "Annual baseline"), cash(cost)],
        [
          t("صافي السنة الأولى", "First-year net"),
          cash(r.flows[0]!.cumulative),
        ],
        [net + " · " + s.years + " " + t("سنوات", "years"), cash(r.net)],
        ["ROI / NPV", fmt(r.roi, "%") + " / " + cash(r.npv)],
        [t("الاسترداد بالأشهر", "Payback in months"), fmt(r.payback)],
        [topic.title, fmt(scores[s.module] ?? null, "%")],
        [task, next],
      ],
    },
    {
      title: t("مقارنة السيناريوهات", "Scenario comparison"),
      rows: [
        [plan, t("المتبقي", "Left"), "TCO", net, "NPV", "ROI"],
        ...results.map((a, k) => [
          name(k),
          a.remaining,
          cash(a.tco),
          cash(a.net),
          cash(a.npv),
          fmt(a.roi, "%"),
        ]),
      ],
    },
    {
      title: t("التدفقات النقدية", "Cash flow"),
      rows: [
        [
          year,
          t("التوفير", "Savings"),
          t("تشغيل إضافي", "Extra costs"),
          net,
          t("التراكمي", "Cumulative"),
        ],
        [0, "—", "—", cash(-top.investment), cash(-top.investment)],
        ...r.flows.map((f) => [
          f.year,
          cash(f.benefit),
          cash(f.running),
          cash(f.cash),
          cash(f.cumulative),
        ]),
      ],
    },
    {
      title: t("سجل المخاطر", "Risk register"),
      rows: [
        [
          t("المجال", "Area"),
          t("احتمال", "Likelihood"),
          t("أثر", "Impact"),
          "/25",
          task,
        ],
        ...riskRows.map((a) => [a.label, a.l, a.d, a.value, a.action]),
      ],
    },
    {
      title: t("خطة التنفيذ", "Implementation plan"),
      rows: [
        [timing, task],
        ...steps,
        [topic.bot, topic.task],
        [
          t("الاعتماديات الحرجة", "Critical dependencies"),
          blocking.length
            ? blocking.map((a) => a.name).join(", ")
            : t(
                "تحقق مع مالكي الخدمات قبل التنفيذ.",
                "Confirm with service owners before implementation.",
              ),
        ],
      ],
    },
    {
      title: t("افتراضات الدراسة", "Study assumptions"),
      rows: [
        [measure, value],
        [t("نمو التكاليف", "Cost growth"), s.growth + "%"],
        [t("التضخم التشغيلي", "Operating inflation"), s.inflation + "%"],
        [t("الخصم", "Discount"), s.discount + "%"],
        ["TCO · " + t("قبل التغيير", "Before"), cash(r.baseline)],
        [t("نمو التكلفة المتجنب", "Avoided cost growth"), cash(r.avoided)],
        [t("عدد التطبيقات قيد الدراسة", "Applications in scope"), r.retired],
      ],
    },
    {
      title: t("تفاصيل البدائل", "Option inputs"),
      rows: [
        [
          plan,
          t("عدد التطبيقات", "Apps"),
          t("استثمار", "Upfront"),
          t("تشغيل سنوي", "Annual run"),
          t("تأخير بالأشهر", "Delay (mo)"),
        ],
        ...s.plans.map((p, k) => [
          name(k),
          results[k]!.retired,
          cash(p.investment),
          cash(p.ongoing),
          p.delay,
        ]),
      ],
    },
    {
      title: t("جاهزية المؤسسة", "Enterprise readiness"),
      rows: [
        [t("المختبر", "Lab"), ready, task],
        ...modules.map((m, k) => [
          m.title,
          fmt(scores[k] ?? null, "%"),
          m.task,
        ]),
      ],
    },
    {
      title: t("منهجية الحساب", "Methodology"),
      rows: [[measure, t("طريقة الحساب", "Calculation")], ...method],
    },
    {
      title: t("نطاق التأثير", "Change impact"),
      rows: [
        [
          t("التطبيق", "Application"),
          t("العملية", "Process"),
          t("المستخدمون", "Users"),
          t("حرج", "Critical"),
        ],
        ...(impacted.length
          ? impacted.map((a) => [
              a.name,
              a.process,
              a.users,
              a.critical ? t("نعم", "Yes") : t("لا", "No"),
            ])
          : [
              [
                t("لم يحدّد تطبيق بعينه", "No named application selected"),
                "—",
                "—",
                "—",
              ],
            ]),
      ],
    },
  ];
  return {
    sheets,
    steps,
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
    impacted,
    blocking,
  };
}
