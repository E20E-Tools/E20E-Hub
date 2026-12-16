import {
  affected,
  budget,
  dependencies,
  evaluate,
  newStudy,
  studySchema,
  type Study,
  type App,
} from "./lab-study";
import { emptyOption, emptyStep, emptyStaff } from "./transformation-schema";
import type { Translate } from "./lab-topics";
import type { Sheet } from "./lab-files";
export type Studio = NonNullable<Study["studio"]>;
export const products = [
  "Mimari",
  "Marji",
  "Marsadi",
  "Mizani",
  "Mulhimi",
  "Manahaji",
  "Nouri",
];
export const sum = (a: number[]) => a.reduce((v, x) => v + x, 0);
export function studio(): Studio {
  return {
    journey: 0,
    stage: 0,
    motion: true,
    sector: -1,
    departments: [],futureUnits:undefined,
    change: 0,
    goal: 0,
    limit: 0,
    years: 3,
    fee: 0,
    lag: 0,
    protect: true,
    crisis: 0,
    root: "",
    hours: 8,
    loss: 0,
    recovery: 4,
    severity: 100,
    extra: 0,
    finance: Array.from({ length: 4 }, emptyOption),
    equity: 10,
    interest: 5,
    tax: 0,
    debt: 30,
    fx: 0,
    life: 5,
    opportunity: 0,
    transactions: 0,
    people: 0,
    staff: [],
    service: [],
    volume: 0,
    sources: [],
    initiatives: [],
    meeting: "",
    objection: "",
    reason: "",
    attendees: "",
    approved: "",
    minutes: "",
    stamp: "",
    changes: [],
    style: 0,
    watermark: "",
  };
}
export function words(t: Translate) {
  const l = (a: string, b: string) => t(a, b).split("|");
  return {
    sectors: l(
      "حكومة|صحة|تعليم|خدمات مالية|صناعة|تجزئة|اتصالات|طاقة ومرافق|لوجستيات|بلديات|تقنية|شركة ناشئة",
      "Government|Healthcare|Education|Finance|Manufacturing|Retail|Telecom|Utilities|Logistics|Municipal|Technology|Startup",
    ),
    processes: l(
      "إصدار التصاريح|حجز المواعيد|تسجيل الطلاب|طلب تمويل|تخطيط الإنتاج|تجهيز الطلبات|تفعيل الخطوط|قراءة العدادات|تتبع الشحنات|رخص البناء|إدارة الإصدارات|تسجيل المشتركين",
      "Permitting|Appointments|Enrolment|Loan requests|Production planning|Order fulfilment|Line activation|Meter reading|Shipment tracking|Building permits|Release management|Subscriber onboarding",
    ),
    journeys: l(
      "خفض التكاليف|التحول السحابي|تبنّي الذكاء الاصطناعي|النضج الرقمي|مكتب البنية المؤسسية|الاندماج والاستحواذ|تجربة المستفيد|الاستراتيجية الرقمية",
      "Reduce costs|Cloud migration|AI adoption|Digital maturity|Establish EA office|Merger and acquisition|Customer experience|Digital strategy",
    ),
    risks: l(
      "توقف نظام|تعطل السحابة|فقد المورد|خفض الميزانية|خروج الخبرات|ارتفاع الطلب|تعطل مركز البيانات|تأخر مشروع",
      "System outage|Cloud disruption|Vendor loss|Budget cut|Staff departure|Demand surge|Data centre outage|Project delay",
    ),
    actions: l(
      "فعّل الإجراء البديل واختبر استرجاع الخدمة",
      "Activate the fallback process and test restoration",
    ),
    options: l(
      "تطوير داخلي|شراء|اشتراك|تعهيد",
      "Build|Buy|Subscribe|Outsource",
    ),
    styles: l("تنفيذي|استشاري|بصري", "Executive|Consulting|Visual"),
    statuses: l("مقترح|مخطط|قيد التنفيذ|مكتمل", "Proposed|Planned|Active|Done"),
    kinds: l("فعلية|تقديرية|افتراضية", "Actual|Estimated|Sample"),
    layers: l(
      "الأهداف|الإدارات|القدرات|العمليات|التطبيقات|البيانات|التقنيات",
      "Goals|Departments|Capabilities|Processes|Applications|Data|Infrastructure",
    ),
  };
}
export function template(i: number, t: Translate) {
  const labels = words(t),
    process = labels.processes[i]!,
    s = newStudy(),
    x = studio();
  const weight = [6, 5, 3, 8, 4, 3, 9, 10, 4, 3, 2, 1][i]!;
  const names = ["ERP", "Identity", "Portal", "CRM", "Legacy", "Archive"];
  const teams = t(
    "المالية|التقنية|الخدمات|العلاقات|العمليات|الوثائق",
    "Finance|IT|Services|Relations|Operations|Records",
  ).split("|");
  s.rows = names.map((name, k) => ({
    name,
    cost: [76000, 29000, 42000, 38000, 25000, 16000][k]! * weight,
    users: (20 + k * 31) * weight,
    critical: k === 1 || k === 2,
    status: k === 4 ? "legacy" : k === 5 ? "duplicate" : "current",
    goal:
      k < 2
        ? t("الاستمرارية", "Continuity")
        : t("رفع جودة الخدمة", "Service quality"),
    capability: k < 2 ? teams[k]! : process,
    process:
      k === 0
        ? t("الفوترة", "Billing")
        : k === 1
          ? t("الدخول", "Sign-in")
          : process,
    data: k === 0 ? "Ledger" : process,
    tech: ["SQL", "SSO", "Cloud", "Cloud", "Local", "Local"][k]!,
    depends: ["Identity", "", "Identity;ERP", "Portal", "ERP", "Legacy"][k]!,
    business: k < 3 ? 5 : 2,
    technical: k < 4 ? 4 : 1,
  }));
  x.departments = names.map((app, k) => ({ app, unit: teams[k]! }));
  x.sector = i;
  x.fee = 15000 * weight;
  x.limit = 50000 * weight;
  x.goal = 50000 * weight;
  x.loss = 1200 * weight;
  x.root = "ERP";
  x.volume = 5000 * weight;
  x.staff = [
    {
      ...emptyStaff(),
      name: teams[2]!,
      people: 5 * weight,
      hours: 450,
      wage: 75,
      auto: 35,
      cash: 20,
      training: 1200,
      skill: t("تحليل البيانات", "Data analysis"),
    },
  ];
  x.service = t("تقديم|تدقيق|اعتماد", "Submit|Verify|Approve")
    .split("|")
    .map((name, j) => ({
      ...emptyStep(),
      name,
      before: 60 * (j + 1),
      after: 10 * (j + 1),
      cost: 30,
      target: 10,
      papers: 2,
      digital: 1,
      manual: 80,
      remaining: 20,
    }));
  x.finance = x.finance.map((v, j) => ({
    ...v,
    capex: [120000, 80000, 5000, 20000][j]! * weight,
    annual: 90000 * weight,
    direct: (10 + j * 5) * 1000 * weight,
    licence: [0, 12000, 26000, 3000][j]! * weight,
    transition: 9000 * weight,
  }));
  x.sources = [
    { label: process, kind: 2, source: "MUHAKI", date: "", owner: "" },
  ];
  s.org = t("نموذج تدريبي", "Demo") + " · " + labels.sectors[i];
  s.sector = labels.sectors[i]!;
  s.studio = x;
  s.sample = -1;
  s.risks[0]!.impact = 3 + (i % 3);
  s.plans = s.plans.map((v, k) => ({
    ...v,
    investment: (k + 1) * x.fee,
    targets: [["Archive"], ["Legacy", "Archive"], ["Legacy", "Archive", "CRM"]][
      k
    ]!,
  }));
  return studySchema.parse(s);
}
export function reverse(s: Study, x: Studio) {
  const banned = new Set(s.rows.filter((a) => a.critical).map((a) => a.name));
  if (x.protect) {
    let changed = true;
    while (changed) {
      changed = false;
      for (const a of s.rows)
        if (banned.has(a.name))
          for (const n of dependencies(a))
            if (!banned.has(n)) {
              banned.add(n);
              changed = true;
            }
    }
  }
  const items = s.rows
    .filter((a) => !banned.has(a.name))
    .sort((a, b) => b.cost - a.cost);
  // Each prefix adds one retirement. Visit every reachable dependency at most once.
  const reverseLinks=new Map<string,string[]>(), seen=new Set<string>()
  for(const a of s.rows)for(const n of dependencies(a)){
   if(!reverseLinks.has(n))reverseLinks.set(n,[])
   reverseLinks.get(n)!.push(a.name)
  }
  const include=(root:string)=>{
    const stack=[root]
    while(stack.length){const node=stack.pop()!;if(seen.has(node))continue;seen.add(node);stack.push(...(reverseLinks.get(node)??[]))}
  }
  const periods = Math.max(0, x.years - x.lag / 12);
  const alternatives: {
    names: string[];
    investment: number;
    net: number;
    months: number;
    risk: number;
  }[] = [];
  let max = 0;
  for (let k = 1; k <= items.length && k * x.fee <= x.limit; k++) {
    include(items[k-1]!.name)
    const group = items.slice(0, k),
      annual = sum(group.map((a) => a.cost)),
      investment = k * x.fee,
      net = periods * annual - investment;
    max = Math.max(net, max);
    if (net >= x.goal && annual > 0 && periods > 0) {
      const names = group.map((a) => a.name),
        risk = seen.size-k;
      alternatives.push({
        names,
        investment,
        net,
        months: Math.ceil((12 * (x.goal + investment)) / annual + x.lag),
        risk,
      });
    }
  }
  const picks = alternatives.length
    ? [
        alternatives[0]!,
        [...alternatives].sort((a, b) => b.net - a.net)[0]!,
        [...alternatives].sort(
          (a, b) => a.risk - b.risk || a.months - b.months,
        )[0]!,
        ...alternatives,
      ]
    : [];
  return { max, blocked: banned.size, plans: [...new Set(picks)].slice(0, 3) };
}
export function crisis(s: Study, x: Studio) {
  const root = s.rows.find((a) => a.name === x.root) ?? s.rows[0];
  const set = [1, 6].includes(x.crisis)
    ? s.rows
        .filter((a) =>
          x.crisis === 1
            ? /cloud|سحاب/i.test(a.tech)
            : !/cloud|سحاب/i.test(a.tech),
        )
        .map((a) => a.name)
    : [3, 4, 5, 7].includes(x.crisis)
      ? s.rows.map((a) => a.name)
      : root
        ? [root.name]
        : [];
  const hit = affected(s.rows, set);
  const units = [...new Set(hit.map((a) => unit(x, a)).filter(Boolean))];
  const processes = [...new Set(hit.map((a) => a.process).filter(Boolean))];
  const ratio = x.severity / 100,
    hourly = x.loss * ratio;
  return {
    hit,
    units,
    processes,
    hourly,
    users: sum(hit.map((a) => a.users)),
    total:
      (x.crisis === 3 ? budget(s).cost * ratio : hourly * x.hours) + x.extra,
    gap: Math.max(0, x.hours - x.recovery),
  };
}
export function unit(x: Studio, a: App) {
  return x.departments.find((v) => v.app === a.name)?.unit ?? "";
}
export function finance(s: Study, x: Studio) {
  const wacc =
    (x.debt * x.interest * (1 - x.tax / 100) + (100 - x.debt) * x.equity) / 100;
  return x.finance.map((o) => {
    const start = o.capex + o.transition,
      op = o.direct + o.indirect + o.licence + o.support;
    const annual = Array.from(
      { length: x.years },
      (_, j) =>
        op *
        (1 + s.inflation / 100) ** j *
        (1 + (o.foreign / 100) * ((1 + x.fx / 100) ** j - 1)),
    );
    const flows = annual.map((v, i) => {
      const margin = o.annual - v - x.opportunity;
      return (
        margin -
        (Math.max(0, margin - (i < x.life ? o.capex / x.life : 0)) * x.tax) /
          100
      );
    });
    const present = (rate: number) =>
      sum(flows.map((a, i) => a / (1 + rate) ** (i + 1))) - start;
    let lo = -0.999,
      hi = 100,
      irr: number | null = null;
    if (
      start > 0 &&
      flows.every((a) => a >= 0) &&
      present(lo) >= 0 &&
      present(hi) <= 0
    ) {
      for (let j = 0; j < 90; j++) {
        const mid = (lo + hi) / 2;
        if (present(mid) > 0) lo = mid;
        else hi = mid;
      }
      irr = (100 * (hi + lo)) / 2;
    }
    const total = start + sum(annual);
    return {
      wacc,
      start,
      annual: op,
      total,
      dep: o.capex / x.life,
      irr,
      npv: present(wacc / 100),
      perUser: x.people ? total / x.years / x.people : null,
      perTransaction: x.transactions ? total / x.years / x.transactions : null,
      perService: x.volume ? total / x.years / x.volume : null,
    };
  });
}
export function labour(x: Studio) {
  return x.staff.map((v) => {
    const hours = (v.people * v.hours * v.auto) / 100,
      value = hours * v.wage,
      training = v.training * v.people;
    return { hours, value, training, cash: (value * v.cash) / 100 - training };
  });
}
export function service(x: Studio) {
  return [false, true].map((after) => {
    const minutes = sum(x.service.map((v) => (after ? v.after : v.before))),
      cost = sum(x.service.map((v) => (after ? v.target : v.cost)));
    return {
      steps: x.service.filter((v) => (after ? v.after : v.before)).length,
      minutes,
      cost,
      papers: sum(x.service.map((v) => (after ? v.digital : v.papers))),
      manual: minutes
        ? sum(
            x.service.map((v) =>
              after ? v.after * v.remaining : v.before * v.manual,
            ),
          ) / minutes
        : 0,
    };
  });
}
export function trust(s: Study, x: Studio, t: Translate) {
  const flags: string[] = [];
  const keys = new Set<string>();
  for (const a of s.rows) {
    const k = a.name.trim().toLowerCase();
    if (keys.has(k))
      flags.push(t("اسم متكرر", "Duplicate name") + " · " + a.name);
    keys.add(k);
    if (!a.cost || !a.users)
      flags.push(
        t("راجع التكلفة والمستخدمين", "Check spend and users") + " · " + a.name,
      );
    if (
      s.rows.some(
        (b) =>
          b !== a && a.cost === b.cost && a.process && b.process === a.process,
      )
    )
      flags.push(
        t("احتمال احتساب مزدوج", "Possible double count") + " · " + a.name,
      );
  }
  const seen = new Map<string, number>();
  s.plans.forEach((p, i) => {
    const r = evaluate(s, p),
      key = [r.net, r.tco, r.npv, r.remaining].join("/");
    if (seen.has(key))
      flags.push(
        t("نتائج متطابقة للبديلين", "Equal outcomes for options") +
          " " +
          (seen.get(key)! + 1) +
          " / " +
          (i + 1),
      );
    else seen.set(key, i);
  });
  const complete = x.sources.filter(
    (a) => a.source && a.owner && a.date && a.label,
  ).length;
  if (!complete)
    flags.push(
      t(
        "المصدر أو المسؤول أو التاريخ ناقص. لا تعتمد النتائج قبل التحقق.",
        "Incomplete provenance. Verify results before approval.",
      ),
    );
  if (!s.rows.length)
    flags.push(
      t(
        "السجل فارغ. لا يمكن تقييم الاعتماديات.",
        "No inventory. Dependency impact is unknown.",
      ),
    );
  const filled = sum(
    s.rows.map(
      (a) =>
        [
          a.users,
          a.cost,
          a.capability,
          a.process,
          a.tech,
          a.goal,
          a.data,
          unit(x, a),
        ].filter(Boolean).length,
    ),
  );
  return {
    flags: [...new Set(flags)],
    coverage: s.rows.length ? (100 * filled) / (8 * s.rows.length) : 0,
    complete,
  };
}
export function maskStudio(x: Studio | undefined): Studio | undefined {
  if (!x) return undefined;
  const alias = (k: number) => "#" + (k + 1);
  return {
    ...x,
    target: x.target?.map((a, k) => ({
      ...a,
      name: alias(k),
      tech: "",
      goal: "",
      process: "",
      capability: "",
      data: "",
      depends: "",
    })),
    departments: [],futureUnits:undefined,
    root: "",
    sources: x.sources.map((v, k) => ({
      ...v,
      label: alias(k),
      owner: "",
      date: "",
      source: "",
    })),
    service: x.service.map((v, k) => ({ ...v, name: alias(k) })),
    staff: x.staff.map((v, k) => ({ ...v, name: alias(k), skill: "" })),
    initiatives: x.initiatives.map((v, k) => ({
      ...v,
      name: alias(k),
      manager: "",
      sponsor: "",
      risk: "",
      kpi: "",
      start: "",
      end: "",
    })),
    meeting: "",
    attendees: "",
    approved: "",
    minutes: "",
    reason: "",
    objection: "",
    stamp: "",
    changes: [],
    watermark: "",
  };
}
export function project(s: Study) {
  return JSON.stringify(
    {
      format: "E20E Project",
      version: 1,
      producer: "MUHAKI",
      products,
      study: studySchema.parse(s),
    },
    null,
    2,
  );
}
export function readProject(raw: string) {
  const a = JSON.parse(raw);
  if (a?.format !== "E20E Project" || a.version !== 1) throw Error();
  return studySchema.parse(a.study);
}
export function strategy(
  s: Study,
  t: Translate,
  cash: (n: number) => string,
  original?: Study,
) {
  const x = s.studio ?? studio(),
    w = words(t),
    f = finance(s, x),
    work = labour(x),
    svc = service(x),
    masked = !!original,
    source = original ?? s,
    raw = source.studio ?? studio(),
    problem = crisis(source, raw),
    goal = reverse(source, raw),
    quality = trust(source, raw, t);
  const display = (n: number | null) => (n === null ? "—" : cash(n));
  const sheet = (
    title: string,
    header: string[],
    rows: Sheet["rows"],
  ): Sheet => ({
    title,
    rows: [header, ...(rows.length ? rows : [header.map(() => "—")])],
  });
  const labels = (a: string, b: string) => t(a, b).split("|"),
    measure = labels("البند|القيمة", "Metric|Value");
  const report = sheet(t("ملخص التحول", "Transformation summary"), measure, [
    [t("الهدف", "Goal"), w.journeys[x.journey]!],
    [t("السنوات", "Years"), x.years],
    [t("الإنفاق الحالي", "Current spend"), cash(budget(s).cost)],
    [
      t("الإنفاق المستهدف", "Target spend"),
      x.target ? cash(sum(x.target.map((a) => a.cost))) : "—",
    ],
    [t("تكلفة التغيير", "Transition cost"), cash(x.change)],
    [t("اكتمال السجل", "Portfolio coverage"), cash(quality.coverage) + "%"],
    [t("تنبيهات الجودة", "Data alerts"), quality.flags.length],
    [
      t("موازنة المبادرات", "Initiative budget"),
      cash(sum(x.initiatives.map((v) => v.budget))),
    ],
    [
      t(
        "صافي التوفير النقدي للعمالة في السنة الأولى",
        "First-year labour cash savings",
      ),
      cash(sum(work.map((v) => v.cash))),
    ],
  ]);
  const plans = sheet(
    t("القرارات العكسية", "Reverse simulation"),
    labels(
      "البديل|التطبيقات|الاستثمار|الصافي|الأشهر|المتأثرة الإضافية",
      "Option|Apps|Investment|Net|Months|Additional impacts",
    ),
    goal.plans.map((v, i) => [
      i + 1,
      v.names.length,
      cash(v.investment),
      cash(v.net),
      v.months,
      v.risk,
    ]),
  );
  const stress = sheet(t("استمرارية الأعمال", "Business continuity"), measure, [
    [w.risks[x.crisis]!, cash(problem.total)],
    [t("الأنظمة", "Systems"), problem.hit.length],
    [t("العمليات", "Processes"), problem.processes.length],
    [t("الإدارات", "Departments"), problem.units.length],
    [
      t("حسابات مستخدمين وقد تتكرر", "User accounts, may overlap"),
      problem.users,
    ],
    [t("ساعات تجاوز المستهدف", "Hours beyond target"), problem.gap],
  ]);
  const financial = sheet(
    t("تقييم الاستثمار", "Investment appraisal"),
    [
      "",
      "TCO",
      "NPV",
      "IRR %",
      "WACC %",
      t("إهلاك سنوي", "Annual depreciation"),
    ],
    f.map((v, i) => [
      w.options[i]!,
      cash(v.total),
      cash(v.npv),
      display(v.irr),
      cash(v.wacc),
      cash(v.dep),
    ]),
  );
  const workforce = sheet(
    t("القوى العاملة", "Workforce"),
    labels(
      "الإدارة|ساعات|قيمة|تدريب|نقدي صافي|مهارة",
      "Department|Hours|Value|Training|Net cash|Skill",
    ),
    work.map((v, i) => [
      x.staff[i]!.name,
      cash(v.hours),
      cash(v.value),
      cash(v.training),
      cash(v.cash),
      x.staff[i]!.skill,
    ]),
  );
  const journey = sheet(
    t("تجربة المستفيد", "Customer experience"),
    labels(
      "الحالة|الخطوات|الدقائق|المستندات|التكلفة|يدوي %",
      "State|Steps|Minutes|Documents|Cost|Manual %",
    ),
    svc.map((v, i) => [
      i ? t("المستهدف", "Target") : t("الحالي", "Current"),
      v.steps,
      cash(v.minutes),
      v.papers,
      cash(v.cost),
      cash(v.manual),
    ]),
  );
  const tasks = sheet(
    t("محفظة المبادرات", "Initiative portfolio"),
    labels(
      "المبادرة|المدير|الميزانية|المنفعة|الإنجاز|الحالة",
      "Initiative|Manager|Budget|Benefit|Progress|Status",
    ),
    x.initiatives.map((v) => [
      v.name,
      v.manager,
      cash(v.budget),
      cash(v.benefit),
      v.progress + "%",
      w.statuses[v.status]!,
    ]),
  );
  const limits = sheet(
    t("الفرضيات والقيود", "Assumptions and limits"),
    measure,
    [
      [
        t("هدف التوفير / السقف", "Target / ceiling"),
        cash(x.goal) + " / " + cash(x.limit),
      ],
      [t("تكلفة الإيقاف لكل تطبيق", "Retirement fee per app"), cash(x.fee)],
      [
        t("الترشيد", "Rationalisation"),
        t(
          "تكاليف ثابتة وفترة تأجيل موحدة دون خصم. راجع الاعتماديات.",
          "Uniform retirement fee and delay, undiscounted savings. Review dependencies.",
        ),
      ],
      [
        t("التكلفة المالية", "Financial cost"),
        t(
          "تضخم سنوي وإهلاك خطي دون قيمة متبقية. تُخصم التدفقات بعد الضريبة.",
          "Annual inflation, straight-line depreciation, no residual value. After-tax flows discounted.",
        ),
      ],
      [
        t("المخاطر", "Risk"),
        t(
          "سيناريوهات تقديرية وليست توقعات مؤكدة.",
          "Illustrative scenarios with uncertain outcomes.",
        ),
      ],
      [t("السجل", "Sources"), masked ? "—" : s.evidence || "—"],
    ],
  );
  const minutes = sheet(
    t("محضر الاجتماع والاعتماد", "Minutes and approval"),
    measure,
    [
      [t("التاريخ", "Date"), x.stamp],
      [t("الحاضرون", "Attendees"), x.attendees],
      [t("القرار", "Decision"), x.approved],
      [t("الملاحظات", "Notes"), x.meeting],
      [t("الاعتراضات", "Objections"), x.objection],
      [t("الأسباب", "Rationale"), x.reason],
      [t("اعتماد", "Signed by"), s.command?.signature || "—"],
    ],
  );
  const log = sheet(
    t("سجل التغييرات", "Change log"),
    ["#", t("التعديل", "Revision")],
    x.changes.map((v, i) => [i + 1, v]),
  );
  return x.style === 0
    ? [report, plans, financial, limits, minutes]
    : x.style === 2
      ? [report, stress, financial, journey, tasks, limits, minutes]
      : [
          report,
          plans,
          stress,
          financial,
          workforce,
          journey,
          tasks,
          limits,
          log,
          minutes,
        ];
}
