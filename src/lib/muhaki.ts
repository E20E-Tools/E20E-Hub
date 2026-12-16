import { maskStudio } from "./transformation";
import {
  affected,
  budget,
  evaluate,
  type App,
  type Study,
  type Task,
} from "./lab-study";
import type { Translate } from "./lab-topics";
import type { Sheet } from "./lab-files";
import { analysis } from "./lab-report";

export const timeNames = [
  "Invest",
  "Tolerate",
  "Migrate",
  "Eliminate",
] as const;
export function time(a: App) {
  if (!a.business || !a.technical) return null;
  return a.business >= 3
    ? a.technical >= 3
      ? 0
      : 2
    : a.technical >= 3
      ? 1
      : 3;
}
export function guarded(rows: App[], a: App) {
  return affected(rows, [a.name]).some((r) => r.critical);
}
export function defaults(s: Study) {
  const { cost, count } = budget(s);
  return [
    [count, 0, 0, 0],
    [cost, 0, 0, 0],
    [cost, 0, 0, 0],
    [cost, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
}
export function specialist(s: Study, t: Translate) {
  const fields = [
    t(
      "عدد التطبيقات|عدد المرشحين للمراجعة|تكلفة الانتقال|تشغيل إضافي سنوي",
      "Application count|Review candidates|Transition cost|Extra annual operations",
    ),
    t(
      "التشغيل الداخلي سنويًا|السحابة شهريًا|النقل والشبكات سنويًا|تكلفة الترحيل",
      "On-premises per year|Monthly cloud bill|Annual data transfer|Migration cost",
    ),
    t(
      "صيانة الأنظمة القديمة سنويًا|الصيانة الجديدة سنويًا|تمديد الدعم سنويًا|استثمار التحديث",
      "Annual legacy maintenance|New annual maintenance|Annual support extension avoided|Modernisation cost",
    ),
    t(
      "ميزانية التقنية السنوية|الإنفاق الفعلي|تكلفة التراخيص الخاملة|تكلفة المعالجة",
      "Annual IT budget|Actual spend|Unused licence cost|Remediation cost",
    ),
    t(
      "الممارسات المطلوبة|الممارسات المطبّقة|تكلفة سد الفجوة الواحدة|ميزانية التحسين",
      "Required practices|Implemented practices|Cost per gap|Improvement budget",
    ),
    t(
      "عدد التجارب|نسبة النجاح المتوقعة %|منفعة سنوية للتجربة الناجحة|تكلفة التجربة الواحدة",
      "Experiments|Expected success %|Annual benefit per success|Cost per experiment",
    ),
    t(
      "ساعات موفّرة شهريًا|تكلفة الساعة|اشتراك وتشغيل شهري|تكلفة الإعداد",
      "Hours saved monthly|Hourly cost|Monthly inference and operations|Setup cost",
    ),
    t(
      "المنفعة السنوية المستهدفة|نسبة التبنّي %|تكلفة التشغيل السنوية|استثمار التحول",
      "Target annual benefit|Adoption %|Annual operating cost|Transformation investment",
    ),
  ][s.module]!.split("|");
  const v = s.domain?.[s.module] ?? defaults(s)[s.module]!;
  const [a, b, c, d] = v as [number, number, number, number];
  const equations = [
    t(
      "متوسط تكلفة التطبيق × عدد المرشحين − التشغيل الإضافي",
      "Average app cost × candidates − additional operations",
    ),
    t(
      "التشغيل الداخلي − 12 × الفاتورة الشهرية − النقل السنوي",
      "On-premises − 12 × cloud bill − annual transfer",
    ),
    t(
      "الصيانة القديمة + تمديد الدعم − الصيانة الجديدة",
      "Legacy maintenance + extended support − new maintenance",
    ),
    t(
      "الوفر السنوي المحتمل من التراخيص غير المستخدمة",
      "Potential annual savings from unused licences",
    ),
    t(
      "الميزانية − عدد الفجوات × تكلفة الفجوة",
      "Budget − missing practices × cost per gap",
    ),
    t(
      "التجارب × احتمال النجاح × المنفعة السنوية",
      "Experiments × success probability × annual benefit",
    ),
    t(
      "12 × (قيمة الوقت الشهري − التشغيل الشهري). قيمة الوقت ليست وفرًا نقديًا مضمونًا.",
      "12 × (monthly time value − monthly running cost). Time value is not guaranteed cash savings.",
    ),
    t(
      "المنفعة المستهدفة × التبنّي − التشغيل",
      "Target benefit × adoption − operations",
    ),
  ];
  const annual = [
    (budget(s).cost / Math.max(1, a)) * b - d,
    a - 12 * b - c,
    a + c - b,
    c,
    0,
    (a * b * c) / 100,
    (a * b - c) * 12,
    (a * b) / 100 - c,
  ][s.module]!;
  const upfront = [c, d, d, d, (a - b) * c, a * d, d, d][s.module]!;
  const valid =
    (!(s.module === 0 || s.module === 4) ||
      (a >= 1 && b <= a && Number.isInteger(a) && Number.isInteger(b))) &&
    (![5, 7].includes(s.module) || b <= 100) &&
    (s.module !== 5 || Number.isInteger(a)) &&
    (s.module !== 3 || c <= b);
  const result = s.module === 4 ? d - upfront : annual * s.years - upfront;
  const extra = [
    a - b,
    12 * b + c,
    a + c,
    b - a,
    a - b,
    (a * b) / 100,
    12 * a,
    (a * b) / 100,
  ][s.module]!;
  const label = [
    t("المتبقي", "Remaining"),
    t("تكلفة السحابة السنوية", "Cloud per year"),
    t("عبء الصيانة والدعم", "Legacy burden"),
    t("انحراف الميزانية", "Budget variance"),
    t("فجوات النضج", "Gaps"),
    t("النجاحات المتوقعة", "Expected successes"),
    t("ساعات سنوية", "Hours a year"),
    t("المنفعة المحققة المتوقعة", "Adoption-adjusted benefit"),
  ][s.module]!;
  return {
    fields,
    v,
    valid,
    result,
    annual,
    upfront,
    extra,
    label,
    formula: equations[s.module]!,
  };
}
export function schedule(tasks: Task[]) {
  const end: number[] = [];
  return tasks.map((task, k) => {
    const start = Math.max(task.start, (end[task.after] ?? 0) + 1);
    end[k] = start + task.days - 1;
    return { ...task, start, end: end[k]! };
  });
}
export function range(s: Study) {
  const v = s.plans[s.pick]!.investment;
  return (
    s.uncertainty ?? {
      low: v * 0.8,
      likely: v,
      high: v * 1.2,
      delayChance: 20,
      months: 3,
      overrun: 15,
      extra: 20,
      spread: 15,
      goal: 0,
    }
  );
}
export function simulate(s: Study) {
  const p = s.plans[s.pick]!,
    q = range(s),
    g = evaluate(s, p).gross,
    limit = budget(s).cost;
  if (q.low > q.likely || q.likely > q.high) return null;
  let seed = 41863;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const draw = (l: number, m: number, h: number) => {
    const u = rand();
    return h === l
      ? m
      : u < (m - l) / (h - l)
        ? l + Math.sqrt(u * (h - l) * (m - l))
        : h - Math.sqrt((1 - u) * (h - l) * (h - m));
  };
  const values: number[] = [];
  let hit = 0;
  for (let j = 0; j < 5000; j++) {
    let net =
      -draw(q.low, q.likely, q.high) *
      (rand() * 100 < q.overrun ? 1 + q.extra / 100 : 1);
    const delay = p.delay + (rand() * 100 < q.delayChance ? q.months : 0);
    const saving = Math.min(
      limit,
      g * draw(1 - q.spread / 100, 1, 1 + q.spread / 100),
    );
    for (let k = 0; k < s.years; k++)
      net +=
        saving *
          (1 + s.growth / 100) ** k *
          Math.max(0, Math.min(1, 1 + k - delay / 12)) -
        p.ongoing * (1 + s.inflation / 100) ** k;
    if (net >= q.goal) hit++;
    values.push(net);
  }
  values.sort((a, b) => a - b);
  return {
    chance: hit / 50,
    low: values[499]!,
    median: values[2499]!,
    high: values[4499]!,
  };
}
export function quality(s: Study) {
  const known = s.answers[s.module]!.filter((x) => x >= 0).length;
  const coverage = s.rows.length
    ? s.rows.filter((a) => a.business && a.technical && a.process && a.tech)
        .length / s.rows.length
    : 0;
  const checks = [
    !!s.org,
    !!s.sector,
    budget(s).cost > 0,
    known === 3,
    !!s.evidence,
    s.verified === true,
    !!s.problem,
    !!s.roadmap?.length,
  ];
  const complete = Math.round(
    (100 * checks.filter(Boolean).length) / checks.length,
  );
  return {
    complete,
    coverage: Math.round(coverage * 100),
    quality: Math.round(
      40 * coverage +
        (20 * known) / 3 +
        (s.evidence ? 20 : 0) +
        (s.verified ? 20 : 0),
    ),
  };
}
export function redact(s: Study): Study {
  const aliases = new Map(
    s.rows.map((a, k) => [a.name, "APP-" + String(k + 1).padStart(3, "0")]),
  );
  const alias = (n: string) => aliases.get(n) ?? "—";
  return {
    ...s,
    org: "—",
    studio: maskStudio(s.studio),
    classification: "",
    command: s.command
      ? {
          ...s.command,
          formula: s.command.formula
            ? { ...s.command.formula, label: "KPI" }
            : undefined,
          client: "",
          branch: "",
          country: "",
          size: "",
          signature: "",
          source: s.command.source ? "—" : "",
          edition: "",
          uses: s.command.uses.map((u, i) => ({ ...u, name: "#" + (i + 1) })),
          checks: s.command.checks.map((c) => ({
            ...c,
            version: "",
            evidence: "",
            owner: "",
            due: "",
          })),
          log: s.command.log.map((v, i) => ({ ...v, period: "#" + (i + 1) })),
        }
      : undefined,
    author: "",
    reference: "",
    sector: "",
    problem: "",
    evidence: "",
    rows: s.rows.map((a) => ({
      ...a,
      name: alias(a.name),
      depends: a.depends
        .split(";")
        .map((n) => n.trim())
        .filter(Boolean)
        .map(alias)
        .join(";"),
      data: "",
      tech: "",
      process: "",
      goal: "",
      capability: a.capability
        ? "C-" +
          (1 +
            [...new Set(s.rows.map((r) => r.capability))].indexOf(a.capability))
        : "",
    })),
    plans: s.plans.map((p) => ({
      ...p,
      name: "",
      targets: p.targets?.map(alias) ?? null,
    })),
    roadmap: s.roadmap?.map((v, k) => ({
      ...v,
      owner: "—",
      title: "#" + (k + 1),
    })),
  };
}
export function actionPlan(s: Study, t: Translate) {
  return (
    s.roadmap ??
    analysis(s, t, false).steps.map((step, k) => ({
      title: step[1]!,
      owner: "",
      start: 1 + 30 * k,
      days: 30,
      after: k - 1,
      planned: 0,
      actual: 0,
      progress: 0,
    }))
  );
}
export function decision(s: Study, t: Translate, ar: boolean) {
  const a = analysis(s, t, ar),
    { r, results, name, cash, fmt, topic, riskRows } = a,
    plan = s.plans[s.pick]!;
  const mc = simulate(s),
    q = quality(s),
    engine = specialist(s, t),
    { cost, count } = budget(s);
  const ranked = results
    .map((v, k) => ({ k, ...v }))
    .filter(
      (v) =>
        v.npv > 0 &&
        !affected(s.rows, s.plans[v.k]!.targets ?? []).some((x) => x.critical),
    )
    .sort((x, y) => y.npv - x.npv);
  const best = ranked[0];
  const bestText = best
    ? t(
        "الأعلى بالقيمة الحالية بين البدائل ذات العائد الموجب دون اعتماديات حرجة معروفة",
        "Highest positive NPV without known critical dependencies",
      ) +
      " · " +
      name(best.k) +
      " · " +
      cash(best.npv) +
      " " +
      s.currency
    : t(
        "لا يوجد بديل موجب مؤهل. راجع التكلفة والاعتماديات.",
        "No eligible positive option. Review costs and dependencies.",
      );
  const stop = a.blocking.length || r.npv <= 0 || riskRows[0]!.value >= 15;
  const request = stop
    ? t(
        "تأجيل الاعتماد ومراجعة الجدوى والمخاطر.",
        "Defer approval for risk and viability review.",
      )
    : t(
        "الموافقة على تجربة محدودة بعد التحقق من المدخلات والاعتماديات.",
        "Approve a limited pilot after validating inputs and dependencies.",
      );
  const sensitivity = (scale: number) =>
    -plan.investment +
    r.flows.reduce(
      (sum, f, k) =>
        sum +
        (Math.min(cost * (1 + s.growth / 100) ** k, f.benefit * scale) -
          f.running) /
          (1 + s.discount / 100) ** (k + 1),
      0,
    );
  const goal = t("هدف صافي التوفير", "Net savings target");
  const tasks = schedule(actionPlan(s, t));
  const timeSheet: Sheet = {
    title: t("مصفوفة التطبيقات", "Application TIME matrix"),
    rows: [
      [
        t("التطبيق", "Application"),
        t("أعمال", "Business"),
        t("تقنية", "Technical"),
        "TIME",
        t("اعتمادية حرجة", "Critical path"),
        t("تكلفة", "Cost"),
      ],
      ...s.rows.map((x) => [
        x.name,
        x.business ?? "—",
        x.technical ?? "—",
        time(x) == null ? "—" : timeNames[time(x)!],
        guarded(s.rows, x) ? t("نعم", "Yes") : t("لا", "No"),
        cash(x.cost),
      ]),
    ],
  };
  const roadmap: Sheet = {
    title: t("خارطة التنفيذ", "Delivery roadmap"),
    rows: [
      [
        t("المهمة", "Task"),
        t("المسؤول", "Owner"),
        t("الأيام", "Days"),
        t("يعتمد على", "After"),
        t("تقدير", "Budget"),
        t("فعلي", "Actual"),
        "%",
      ],
      ...tasks.map((v, k) => [
        k + 1 + ". " + v.title,
        v.owner || "—",
        v.start + "–" + v.end,
        v.after < 0 ? "—" : v.after + 1,
        cash(v.planned),
        cash(v.actual),
        v.progress,
      ]),
    ],
  };
  const metric = t("البند", "Measure"),
    value = t("النتيجة", "Result");
  const recommended: Sheet = {
    title: t("مذكرة القرار", "Decision brief"),
    rows: [
      [metric, value],
      [
        t("إلى الإدارة العليا", "To the executive team"),
        t("نقترح مراجعة البديل", "Review the selected option") +
          " · " +
          name(s.pick) +
          " · " +
          s.currency,
      ],
      [
        t("المشكلة", "Problem"),
        s.problem ||
          t(
            "تقييم تكلفة المحفظة وفرص الترشيد",
            "Evaluate portfolio spend and rationalisation opportunities",
          ),
      ],
      [
        t("الوضع الحالي", "Baseline"),
        count +
          " " +
          t("تطبيق", "apps") +
          " · " +
          cash(cost) +
          " " +
          s.currency,
      ],
      [
        t("مبرر الاستثمار", "Investment rationale"),
        t(
          "توفير سنوي محتمل قبل التأخير",
          "Potential annual savings before delay",
        ) +
          " · " +
          cash(r.gross),
      ],
      [t("الاستثمار", "Upfront investment"), cash(plan.investment)],
      ["NPV / ROI", cash(r.npv) + " / " + fmt(r.roi, "%")],
      [t("الترشيح", "Recommendation"), bestText],
      [
        t("قوة الأدلة", "Evidence strength"),
        (q.quality >= 80 && s.verified
          ? t("مرتفعة", "High")
          : q.quality >= 50
            ? t("متوسطة", "Medium")
            : t("محدودة", "Limited")) +
          " · " +
          q.quality +
          "% " +
          t("اكتمال الأدلة", "evidence coverage"),
      ],
      [t("القرار المطلوب", "Decision requested"), request],
      [t("إجراء", "Action"), a.next],
    ],
  };
  const findings: Sheet = {
    title: t("أهم خمس نتائج", "Five findings"),
    rows: [
      [metric, value],
      [
        t("التكلفة قبل / بعد", "TCO before / after"),
        cash(r.baseline) + " / " + cash(r.tco),
      ],
      [t("استرداد بالأشهر", "Payback in months"), fmt(r.payback)],
      [
        t("أعلى خطر", "Highest risk"),
        riskRows[0]!.label + " · " + riskRows[0]!.value + "/25",
      ],
      [t("اعتماديات حرجة", "Critical dependencies"), a.blocking.length],
      [
        t("جودة المدخلات", "Input quality"),
        q.quality +
          "% · " +
          t(
            "مؤشر اكتمال الأدلة، وليس احتمال نجاح",
            "Evidence coverage, not a success probability",
          ),
      ],
    ],
  };
  const simulation: Sheet = {
    title: t("تحليل الحساسية والاحتمالات", "Sensitivity and uncertainty"),
    rows: [
      [metric, value],
      ["NPV · −20%", cash(sensitivity(0.8))],
      ["NPV · +20%", cash(sensitivity(1.2))],
      [goal, cash(range(s).goal)],
      [
        t("احتمال بلوغ الهدف", "Target probability"),
        mc ? fmt(mc.chance, "%") : t("نطاق غير صالح", "Invalid range"),
      ],
      [
        "P10 / P50 / P90",
        mc ? [mc.low, mc.median, mc.high].map(cash).join(" / ") : "—",
      ],
      [
        t("المنهجية", "Method"),
        t(
          "٥٠٠٠ سحب مستقل، توزيع مثلثي للاستثمار والتوفير، دون خصم التدفقات.",
          "5,000 independent trials, triangular investment and savings, undiscounted cash flows.",
        ),
      ],
      [
        t("مصدر البيانات", "Evidence"),
        s.evidence || t("مدخلات غير موثقة", "Unverified inputs"),
      ],
    ],
  };
  const domain: Sheet = {
    title: topic.title,
    rows: [
      [metric, value],
      ...engine.fields.map((v, k) => [v, cash(engine.v[k]!)]),
      [engine.formula, engine.valid ? cash(engine.result) : "—"],
      [
        t("الأساس", "Basis"),
        t(
          "حساب مستقل دون نمو أو خصم. النتيجة صافي الفترة أو رصيد ميزانية النضج.",
          "Independent model without growth or discount. Horizon net or maturity budget balance.",
        ),
      ],
    ],
  };
  const details = [
    recommended,
    findings,
    a.sheets[1]!,
    a.sheets[2]!,
    simulation,
    domain,
    a.sheets[3]!,
    roadmap,
    a.sheets[8]!,
    ...(s.rows.length ? [timeSheet] : []),
  ];
  return {
    a,
    details,
    roadmap,
    timeSheet,
    simulation,
    findings,
    recommended,
    bestText,
    request,
    mc,
    q,
    engine,
    domain,
    tasks,
  };
}
