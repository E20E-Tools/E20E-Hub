import { initial, type Settings } from "./command-schema";
import { budget, evaluate, type Study } from "./lab-study";
import { decision } from "./muhaki";
import type { Sheet } from "./lab-files";
type T = (ar: string, en: string) => string;
export const frameworks = [
  "TOGAF",
  "COBIT",
  "ITIL",
  "ISO 27001",
  "ISO 42001",
  "NIST",
  "NORA",
  "DGA",
  "NCA",
  "SDAIA",
];
export const bots = [
  "Archi",
  "Mimari",
  "Marji",
  "Marsadi",
  "Mizani",
  "Mulhimi",
  "Manhaji",
  "Nouri",
];
const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
const mean = (x: number[]) => (x.length ? sum(x) / x.length : 0);
export function allocation(c: Settings) {
  const total = sum(c.weights);
  const priority = c.funds.map((v) =>
    c.strategy === 0
      ? v.roi
      : c.strategy === 1
        ? v.risk
        : total
          ? sum([v.roi, v.risk, v.maturity].map((x, i) => x * c.weights[i]!)) /
            total
          : 0,
  );
  const amounts = c.funds.map((v) => v.min);
  let left = c.ceiling - sum(amounts);
  if (
    left < 0 ||
    c.funds.some((v) => v.min > v.max) ||
    (!total && c.strategy === 2)
  )
    return null;
  for (const { k, n } of priority
    .map((n, k) => ({ n, k }))
    .sort((a, b) => b.n - a.n)) {
    if (n <= 0) continue;
    const add = Math.min(left, c.funds[k]!.max - amounts[k]!);
    amounts[k]! += add;
    left -= add;
  }
  return { priority, amounts, left };
}
export function forecast(s: Study, c: Settings) {
  const p = s.plans[s.pick]!,
    { cost } = budget(s),
    start = cost + c.acquired + c.countries * c.unit;
  const gross = evaluate(s, p).gross;
  let net = 0,
    missed = 0;
  return Array.from({ length: c.horizon }, (_, i) => {
    const factor = (1 + s.growth / 100) ** i,
      base = start * factor,
      cap = base * (1 - c.cut / 100);
    const op = p.ongoing * (1 + s.inflation / 100) ** i,
      active = i >= c.delay;
    const gain =
      base - (base - gross * factor) * (1 - c.cloud / 100) * (1 - c.ai / 100);
    const spent =
      base +
      (active ? op - gain * (i === c.delay ? 1 - p.delay / 12 : 1) : 0) +
      (i === c.delay ? p.investment : 0);
    net += base - spent;
    const immediate =
      base +
      op -
      gain * (i === 0 ? 1 - p.delay / 12 : 1) +
      (i === 0 ? p.investment : 0);
    missed += spent - immediate;
    return { year: i + 1, base, cap, spent, gap: cap - spent, net, missed };
  });
}
export function debt(c: Settings) {
  const yearly = c.maintenance + c.skills + c.support + c.lock;
  return Array.from({ length: c.horizon + 1 }, (_, i) => {
    const keep = sum(
      Array.from({ length: i }, (_, j) => yearly * (1 + c.rise / 100) ** j),
    );
    return keep + (i < c.horizon ? c.replacement + (c.horizon - i) * c.run : 0);
  });
}
export function insights(s: Study, t: T, d: ReturnType<typeof decision>) {
  const c = s.command ?? initial(),
    { count, cost } = budget(s),
    { cash, fmt, r, results, name, riskRows } = d.a;
  const parts = (a: string, b: string) => t(a, b).split("|");
  const sheet = (
    title: string,
    header: string[],
    body: Sheet["rows"],
  ): Sheet => ({
    title,
    rows: [header, ...(body.length ? body : [header.map(() => "—")])],
  });
  const pct = (n: number) => cash(n) + "%",
    val = t("القيمة", "Value"),
    metric = t("المؤشر", "Metric"),
    action = t("الإجراء", "Action");
  const ai = c.readiness.filter((v) => v >= 0),
    readiness = ai.length === 6 ? mean(ai) * 20 : null;
  const answered = s.answers.flat().filter((v) => v >= 0),
    maturity = answered.length ? mean(answered) * 2.5 : null;
  const legacy = s.rows.filter((v) => v.status === "legacy"),
    duplicates = s.rows.filter((v) => v.status === "duplicate");
  const burden = sum(legacy.map((v) => v.cost)),
    critical = riskRows.filter((v) => v.value >= 15).length;
  const factors = [
    maturity === null ? null : maturity * 20,
    cost && s.rows.length ? 100 - (100 * burden) / cost : null,
    readiness,
  ];
  const health =
    sum(c.weights) && factors.every((v, i) => v !== null || !c.weights[i])
      ? sum(factors.map((v, i) => (v ?? 0) * c.weights[i]!)) / sum(c.weights)
      : null;
  const metrics = parts(
    "الصحة الرقمية %|النضج من ٥|الإنفاق السنوي|التوفير السنوي الإجمالي|حصة الأنظمة القديمة %|تطبيقات مكررة|مخاطر عالية|جاهزية AI %",
    "Digital health %|Maturity / 5|Annual spend|Gross annual savings|Legacy spend %|Duplicate apps|High risks|AI readiness %",
  );
  const notes = parts(
    "متوسط مرجّح للنضج وحصة الإنفاق غير القديم وجاهزية الذكاء الاصطناعي. أكمل المدخلات الثلاثة.|متوسط الإجابات المكتملة × ٢٫٥. راجع المحاور غير المكتملة.|مجموع تكاليف التطبيقات أو الإجمالي المدخل. راجع أعلى تكلفة.|التكلفة السنوية للمستهدف بالإيقاف قبل تأخير التنفيذ. راجع الاعتماديات.|تكلفة التطبيقات القديمة ÷ إجمالي الإنفاق. راجع خطة الإحلال.|عدد التطبيقات المصنفة مكررة. افحص تداخل العمليات.|عدد المخاطر بدرجة ١٥ من ٢٥ فأكثر. عالج الأعلى أولًا.|متوسط المحاور الستة × ٢٠. ابدأ بأضعف محور.",
    "Weighted maturity, non-legacy spend share and AI readiness. Complete all three inputs.|Mean answered score × 2.5. Review missing areas.|Sum of application costs or manual total. Review largest costs.|Annual targeted cost before delay. Verify dependencies.|Legacy cost / total spend. Check replacement options.|Apps marked duplicate. Review overlapping processes.|Risks scoring at least 15/25. Treat highest first.|Mean of six readiness scores × 20. Start with the weakest area.",
  );
  const values = [
    health,
    maturity,
    cost,
    r.gross,
    s.rows.length && cost ? (100 * burden) / cost : null,
    s.rows.length ? duplicates.length : null,
    critical,
    readiness,
  ];
  if (c.formula) {
    const { left, right, op, label } = c.formula,
      a = values[left],
      b = values[right];
    const value =
      a == null || b == null
        ? null
        : ([a + b, a - b, a * b, b ? a / b : null, b ? (100 * a) / b : null][
            op
          ] ?? null);
    notes.push(
      metrics[left] +
        " " +
        ["+", "−", "×", "÷", "÷"][op] +
        " " +
        metrics[right] +
        (op === 4 ? " × 100" : ""),
    );
    metrics.push(label || "KPI");
    values.push(value);
  }
  const dashboard = sheet(
    t("غرفة القيادة", "Command centre"),
    [metric, val, t("المصدر والخطوة التالية", "Basis and next step")],
    metrics.map((l, i) => [l, fmt(values[i] ?? null), notes[i]!]),
  );
  const f = forecast(s, c),
    last = f.at(-1)!,
    future = sheet(
      t("محاكاة المستقبل", "Future simulation"),
      parts(
        "السنة|دون تغيير|السقف|الإنفاق|المتاح|صافي تراكمي|أثر التأجيل",
        "Year|Baseline|Ceiling|Spend|Headroom|Net to date|Delay cost",
      ),
      f.map((v) => [
        v.year,
        ...[v.base, v.cap, v.spent, v.gap, v.net, v.missed].map(cash),
      ]),
    );
  const costs = debt(c),
    best = costs.indexOf(Math.min(...costs));
  const debtSheet = sheet(
    t("الديون التقنية", "Technical debt"),
    parts(
      "سنوات الانتظار|التكلفة الكلية|فرق الإحلال الفوري",
      "Years before replacement|Total cost|Delta vs now",
    ),
    costs.map((v, i) => [
      i === c.horizon ? t("استمرار", "Keep") : i,
      cash(v),
      cash(v - costs[0]!),
    ]),
  );
  const groups = new Map<string, Study["rows"]>();
  for (const row of s.rows) {
    const n = row.capability || t("غير مصنف", "Unmapped");
    if (!groups.has(n)) groups.set(n, []);
    groups.get(n)!.push(row);
  }
  const capabilities = [...groups]
    .map(([label, apps]) => {
      const ratings = apps.flatMap((a) => (a.technical ? [a.technical] : [])),
        weak = apps.filter(
          (a) => a.status !== "current" || (a.technical ?? 5) <= 2,
        );
      const risk = weak.some((a) => a.critical) ? 2 : weak.length ? 1 : 0;
      return {
        label,
        apps,
        risk,
        rating: ratings.length ? mean(ratings) : null,
        spend: sum(apps.map((a) => a.cost)),
        next: [
          t("مراجعة", "Review"),
          t("تحديث", "Modernise"),
          t("تدخّل عاجل", "Urgent review"),
        ][risk]!,
      };
    })
    .sort((a, b) => b.risk - a.risk || b.spend - a.spend);
  const heat = sheet(
    t("خريطة القدرات", "Capability map"),
    parts(
      "القدرة|التطبيقات|التكلفة|التقييم التقني /٥|الأولوية",
      "Capability|Apps|Cost|Technical /5|Priority",
    ),
    capabilities.map((v) => [
      v.label,
      v.apps.length,
      cash(v.spend),
      fmt(v.rating),
      v.next,
    ]),
  );
  const areas = parts(
      "التحديث|الأمن|السحابة|الذكاء الاصطناعي|البيانات",
      "Modernisation|Security|Cloud|AI|Data",
    ),
    opt = allocation(c);
  const funds = sheet(
    t("توزيع الميزانية", "Budget allocation"),
    parts(
      "المجال|الحد الأدنى|السقف|النقاط|المبلغ|العائد المتوقع",
      "Area|Minimum|Limit|Score|Allocation|Expected return",
    ),
    opt
      ? c.funds.map((v, i) => [
          areas[i]!,
          cash(v.min),
          cash(v.max),
          cash(opt.priority[i]!),
          cash(opt.amounts[i]!),
          cash((opt.amounts[i]! * v.roi) / 100),
        ])
      : [],
  );
  const dimensions = parts(
    "جودة البيانات|البنية التحتية|الحوكمة والأخلاقيات|المهارات|الخصوصية والأمن|قابلية الأتمتة",
    "Data quality|Infrastructure|Governance and ethics|Skills|Privacy and security|Automation potential",
  );
  const aiSheet = sheet(
    t("تقييم الذكاء الاصطناعي", "AI readiness"),
    [metric, val, t("الفجوة إلى ٥", "Gap to 5")],
    dimensions.map((x, i) => [
      x,
      c.readiness[i]! < 0 ? "—" : c.readiness[i]!,
      c.readiness[i]! < 0 ? "—" : 5 - c.readiness[i]!,
    ]),
  );
  const uses = sheet(
    t("فرص الذكاء الاصطناعي", "AI opportunities"),
    parts(
      "الحالة|القيمة|التكلفة|السهولة|صافي مرجح",
      "Use case|Benefit|Cost|Ease|Weighted net",
    ),
    [...c.uses]
      .sort((a, b) => (b.value - b.cost) * b.ease - (a.value - a.cost) * a.ease)
      .map((v) => [
        v.name,
        cash(v.value),
        cash(v.cost),
        pct(v.ease),
        cash(((v.value - v.cost) * v.ease) / 100),
      ]),
  );
  const refLabels = parts(
    "الإنفاق من الإيرادات %|تطبيقات لكل ١٠٠ موظف|الأتمتة %|السحابة %|النضج /٥",
    "Spend / revenue %|Apps per 100 staff|Automation %|Cloud %|Maturity /5",
  );
  const inputs = [
    c.revenue ? (100 * cost) / c.revenue : null,
    c.workers ? (100 * count) / c.workers : null,
    c.automation,
    c.hosting,
    maturity,
  ];
  const benchmarks = sheet(
    t("المقارنة المرجعية", "Benchmarking"),
    [metric, val, t("مرجع", "Reference"), t("الفرق", "Delta")],
    refLabels.map((x, i) => {
      const a = inputs[i] ?? null,
        b = c.source.trim() ? (c.refs[i] ?? null) : null;
      return [x, fmt(a), fmt(b), a !== null && b !== null ? cash(a - b) : "—"];
    }),
  );
  const scopes = parts(
    "معمارية مستهدفة|حقوق القرار|استمرارية الخدمة|مخاطر المعلومات|أثر الذكاء الاصطناعي|التعافي|المعمارية الوطنية|الخدمات الرقمية|إدارة الأصول|حوكمة البيانات",
    "Target architecture|Decision rights|Service continuity|Information risk|AI impact|Recovery|National architecture|Digital services|Asset oversight|Data governance",
  );
  const gaps = c.checks.map((v) =>
    v.score.includes(-1) ? null : (sum(v.score) * 100) / 6,
  );
  const controls = sheet(
    t("مراجعة استرشادية", "Indicative review"),
    parts(
      "الإطار|الإصدار|النطاق|الجاهزية|المسؤول|الموعد",
      "Framework|Version|Focus|Readiness|Owner|Due",
    ),
    frameworks.map((x, i) => {
      const v = c.checks[i]!;
      return [
        x,
        v.version,
        scopes[i]!,
        fmt(gaps[i] ?? null, "%"),
        v.owner,
        v.due,
      ];
    }),
  );
  const fixes = parts(
    "اعتماد سياسة وتعيين مسؤول|توثيق التنفيذ بعينة|قياس الفاعلية وإغلاق الفجوات",
    "Approve policy and assign owner|Document a sample implementation|Measure effectiveness and close gaps",
  );
  const remediation = sheet(
    t("خطة معالجة الفجوات", "Remediation plan"),
    [t("الإطار", "Framework"), t("الدليل", "Evidence"), action],
    c.checks.map((v, i) => [
      frameworks[i]!,
      v.evidence,
      fixes.filter((_, j) => v.score[j] !== 2).join(" · ") || "—",
    ]),
  );
  const outcomes = parts(
    "التوفير|التطبيقات الموقوفة|خفض المخاطر %|الإنجاز %",
    "Savings|Retired apps|Risk reduction %|Progress %",
  );
  const corrections = parts(
    "راجع تأخر التوفير والتكاليف|افحص الاعتماديات|راجع إجراءات المعالجة|أعد جدولة الأعمال",
    "Review delays and costs|Check dependencies|Revisit controls|Reschedule tasks",
  );
  const benefits = sheet(
    t("تحقيق المنافع", "Benefits realisation"),
    parts(
      "الفترة|البند|المستهدف|الفعلي|الفرق|الإجراء",
      "Period|Metric|Target|Actual|Delta|Action",
    ),
    c.log.flatMap((v) =>
      outcomes.map((n, i) => {
        const gap = v.actual[i]! - v.goal[i]!;
        return [
          v.period,
          n,
          cash(v.goal[i]!),
          cash(v.actual[i]!),
          cash(gap),
          gap < 0 ? corrections[i]! : t("متابعة", "Monitor"),
        ];
      }),
    ),
  );
  const board = sheet(
    t("مجلس المستشارين", "Advisory board"),
    [t("المستشار", "Advisor"), action],
    [
      [bots[0]!, d.bestText],
      [
        bots[1]!,
        t("افحص القدرات المتأثرة", "Review impacted capabilities") +
          " · " +
          (capabilities[0]?.label ?? "—"),
      ],
      [bots[2]!, notes[5] + " · " + (s.rows.length ? duplicates.length : "—")],
      [bots[3]!, riskRows[0]!.label + " · " + riskRows[0]!.action],
      [
        bots[4]!,
        "NPV " +
          cash(r.npv) +
          " · " +
          (r.npv > 0
            ? t("راجع تمويل الخطة", "Review funding")
            : t("راجع الجدوى", "Revisit costs")),
      ],
      [
        bots[5]!,
        readiness === null
          ? t("أكمل تقييم الجاهزية", "Complete AI assessment")
          : t("طوّر", "Improve") +
            " · " +
            dimensions[c.readiness.indexOf(Math.min(...c.readiness))],
      ],
      [
        bots[6]!,
        t("مراجعات غير مكتملة", "Incomplete reviews") +
          " · " +
          gaps.filter((g) => g === null).length,
      ],
      [
        bots[7]!,
        t("القرار المشترك", "Joint decision") +
          " · " +
          (r.npv > 0 && (critical || d.a.blocking.length || last.gap < 0)
            ? t(
                "العائد موجب لكن المخاطر أو التمويل تتطلب معالجة",
                "Positive NPV conflicts with risk or funding constraints",
              )
            : r.npv > 0
              ? t("اختبر التنفيذ على نطاق محدود", "Pilot before rollout")
              : t("أعد تقييم الاستثمار", "Reassess investment")),
      ],
    ],
  );
  const compare = sheet(
    t("مقارنة البدائل · حتى أربعة", "Compare up to four alternatives"),
    ["", ...results.slice(0, 4).map((_, i) => name(i))],
    ["TCO", "NPV", "ROI", metrics[3]!, t("المتبقي", "Remaining")].map(
      (label, i) => [
        label,
        ...results
          .slice(0, 4)
          .map(
            (x) =>
              [
                cash(x.tco),
                cash(x.npv),
                fmt(x.roi, "%"),
                cash(x.gross),
                x.remaining,
              ][i]!,
          ),
      ],
    ),
  );
  const titles = parts(
    "مجلس الإدارة|موجز الرئيس التنفيذي|مدير التقنية|المدير المالي|البنية المؤسسية|خارطة التحول|مقترح الاستثمار|سجل المخاطر|خطة تحقيق المنافع",
    "Board report|CEO brief|CIO report|CFO report|EA assessment|Transformation roadmap|Investment proposal|Risk register|Benefits realisation plan",
  );
  const assumptions = sheet(
    t("فرضيات المحاكاة", "Simulation inputs"),
    [metric, val],
    [
      [
        t("المقارنة", "Peer group"),
        [s.sector, c.country, c.size, c.source].filter(Boolean).join(" · ") ||
          "—",
      ],
      [t("تأجيل بالسنوات", "Delay years"), c.delay],
      [
        t("خفض / سحابة / ذكاء", "Cut / cloud / AI"),
        [c.cut, c.cloud, c.ai].map(pct).join(" / "),
      ],
      [
        t("الاستحواذ والتوسع سنويًا", "Annual acquisition and expansion"),
        cash(c.acquired + c.countries * c.unit),
      ],
      [
        t(
          "الصيانة والدعم والمورد والخبرات",
          "Maintenance, support, vendor and skills",
        ),
        [c.maintenance, c.support, c.lock, c.skills].map(cash).join(" / "),
      ],
      [
        t("النمو / الإحلال / التشغيل", "Growth / replacement / run"),
        [pct(c.rise), cash(c.replacement), cash(c.run)].join(" / "),
      ],
      [t("سقف التمويل", "Funding limit"), cash(c.ceiling)],
      [t("الأوزان", "Weights"), c.weights.join(" / ")],
      [
        t("المنهج", "Method"),
        t(
          "التوفير بالتتابع بعد الترشيد. التكاليف تراكمية دون خصم. التقييم استرشادي.",
          "Sequential savings after rationalisation. Undiscounted totals. Indicative review.",
        ),
      ],
    ],
  );
  const packs = [
    [dashboard, board, compare, future, assumptions],
    [d.recommended, dashboard, benchmarks, assumptions],
    [heat, debtSheet, aiSheet, uses, d.roadmap, assumptions],
    [compare, d.a.sheets[2]!, funds, debtSheet, future, assumptions],
    [heat, d.timeSheet, controls, remediation],
    [d.roadmap, future, benefits, assumptions],
    [d.recommended, compare, funds, d.simulation, assumptions],
    [d.a.sheets[3]!, controls, remediation, d.roadmap],
    [benefits, d.roadmap, d.findings],
  ];
  return {
    c,
    dashboard,
    compare,
    f,
    last,
    future,
    costs,
    best,
    debtSheet,
    capabilities,
    heat,
    areas,
    opt,
    funds,
    dimensions,
    aiSheet,
    uses,
    readiness,
    refLabels,
    benchmarks,
    scopes,
    gaps,
    controls,
    fixes,
    remediation,
    outcomes,
    benefits,
    board,
    titles,
    packs,
  };
}
