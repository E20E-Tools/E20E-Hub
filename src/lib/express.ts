import { z } from "zod";
export const currencies = [
  "SAR",
  "AED",
  "USD",
  "EUR",
  "EGP",
  "QAR",
  "KWD",
] as const;
export const goals = [
  "cost",
  "architecture",
  "ai",
  "cloud",
  "automation",
  "general",
] as const;
export type Goal = (typeof goals)[number];
export const samples = [
  ["جهة حكومية", "Government agency", 140, 8200000],
  ["مؤسسة مالية", "Financial services", 220, 15000000],
  ["مستشفى", "Hospital", 75, 3600000],
  ["جامعة", "University", 110, 4200000],
  ["مصنع", "Manufacturer", 48, 1900000],
  ["شركة ناشئة", "Startup", 12, 180000],
] as const;
const integer = (max: number) => z.number().int().min(0).max(max);
const amount = z.number().finite().min(0).max(1e13);
const core = z.object({
  name: z.string().max(120),
  cost: amount.positive(),
  count: integer(100000).min(1),
  currency: z.enum(currencies),
  rate: integer(100),
  check: z.array(integer(5)).length(3),
});
export const schema = core
  .extend({
    version: z.literal(2),
    goal: z.enum(goals),
    extra: z.array(integer(5)).length(2),
    sample: z.number().int().min(-1).max(5),
    source: z.enum(["estimate", "records", "verified"]),
    licences: z.boolean(),
    paid: integer(1e7),
    used: integer(1e7),
    price: amount,
  })
  .refine(
    (d) =>
      !d.licences ||
      (d.paid > 0 &&
        d.used <= d.paid &&
        d.price > 0 &&
        d.paid * d.price <= 1e13),
  );
export type Study = z.infer<typeof schema>;
export function fresh(goal: Goal = "general", sample = -1): Study {
  const row = samples[sample];
  return {
    version: 2,
    goal,
    sample,
    name: "",
    currency: "SAR",
    cost: row?.[3] ?? 0,
    count: row?.[2] ?? 0,
    rate: 20,
    check: [0, 0, 0],
    extra: [0, 0],
    source: "estimate",
    licences: false,
    paid: 0,
    used: 0,
    price: 0,
  };
}
export function readStudy(value: unknown): Study {
  if (
    value &&
    typeof value === "object" &&
    !("version" in value) &&
    !("goal" in value)
  )
    return { ...fresh(), ...core.parse(value) };
  return schema.parse(value);
}
export const historySchema = z
  .array(
    z.object({
      time: z.number().int().min(0).max(8640000000000000),
      data: schema,
    }),
  )
  .max(10);
export function transfer(d: Study, includeName = false) {
  return core.parse({ ...d, name: includeName ? d.name.trim() : "" });
}
export function scenario(d: Study, rate = d.rate) {
  const apps = Math.floor((d.count * rate) / 100),
    saving = d.count ? (d.cost * apps) / d.count : 0;
  return { apps, saving, after: Math.max(0, d.cost - saving) };
}
export function evaluate(d: Study) {
  const values = [...d.check, ...d.extra];
  const order = values
    .map((_, i) => i)
    .sort((a, b) => values[a]! - values[b]! || Number(b >= 3) - Number(a >= 3));
  const answered = values.filter(Boolean).length;
  return {
    values,
    order,
    score: Math.round(values.reduce((a, b) => a + b, 0) * 4),
    complete: Math.round(
      ((Number(d.count > 0) + Number(d.cost > 0) + answered) * 100) / 7,
    ),
    unused: d.licences ? (d.paid - d.used) * d.price : 0,
    quality:
      d.sample >= 0 || d.source === "estimate"
        ? 0
        : d.source === "verified" && answered === 5 && d.licences
          ? 2
          : 1,
    ...scenario(d),
  };
}
export type T = (ar: string, en: string) => string;
export function content(t: T) {
  const common = [
    [
      t("ارتباط التقنية بالأهداف", "Business alignment"),
      t(
        "اربط أغلى ثلاثة تطبيقات بنتائج أعمال قابلة للقياس.",
        "Map the three most expensive apps to measurable business outcomes.",
      ),
      "Mimari",
    ],
    [
      t("وضوح تكلفة التطبيقات", "Cost visibility"),
      t(
        "طابق تكاليف أكبر خمسة عقود مع الفواتير.",
        "Match the five largest contracts to invoices.",
      ),
      "Mizani",
    ],
    [
      t("وجود مالك لكل خدمة", "Service ownership"),
      t(
        "حدّد مسؤولًا عن كل خدمة حرجة وأكّد دوره.",
        "Confirm an accountable owner for each critical service.",
      ),
      "Manhaji",
    ],
  ];
  const paths = {
    cost: [
      [
        t("مراجعة استخدام الرخص", "Licence usage reviews"),
        t(
          "راجع المقاعد الخاملة مع أصحابها قبل التجديد.",
          "Verify idle seats with owners before renewal.",
        ),
        "Mizani",
      ],
      [
        t("رصد التطبيقات المتكررة", "Overlap detection"),
        t(
          "قارن وظيفتي تطبيقين متشابهين مع المستخدمين.",
          "Compare two overlapping apps with their users.",
        ),
        "Marji",
      ],
    ],
    architecture: [
      [
        t("توثيق الاعتماديات", "Dependency mapping"),
        t(
          "ارسم اعتماديات خدمة حرجة مع فريق التشغيل.",
          "Map dependencies of one critical service with operations.",
        ),
        "Mimari",
      ],
      [
        t("تحديث سجل التقنيات", "Technology inventory upkeep"),
        t(
          "حدّث إصدارات التقنيات وتواريخ انتهاء الدعم.",
          "Update technology versions and support dates.",
        ),
        "Marji",
      ],
    ],
    ai: [
      [
        t("جودة بيانات التدريب والاختبار", "Training and test data quality"),
        t(
          "افحص اكتمال عينة بيانات وصلاحيات استخدامها.",
          "Check sample data for gaps and usage permissions.",
        ),
        "Marsadi",
      ],
      [
        t("تقييم مخاطر حالات الاستخدام", "Use case risk assessment"),
        t(
          "اختر تجربة محدودة وحدّد معيار نجاح ومراجعة بشرية.",
          "Choose a small pilot with a success metric and human review.",
        ),
        "Mulhimi",
      ],
    ],
    cloud: [
      [
        t("تصنيف أحمال العمل", "Workload classification"),
        t(
          "صنّف ثلاثة أحمال حسب الحساسية والاعتماديات.",
          "Classify three workloads by sensitivity and dependencies.",
        ),
        "Mimari",
      ],
      [
        t("متابعة الاستهلاك السحابي", "Cloud consumption monitoring"),
        t(
          "راجع الموارد الخاملة في فاتورة الشهر الأخير.",
          "Check last month’s bill for idle resources.",
        ),
        "Mizani",
      ],
    ],
    automation: [
      [
        t("قياس وقت الإجراءات اليدوية", "Manual effort measurement"),
        t(
          "قِس زمن عشر معاملات متكررة.",
          "Time ten repetitions of one manual process.",
        ),
        "Manhaji",
      ],
      [
        t("اختبار الأتمتة قبل التوسع", "Automation pilots"),
        t(
          "جرّب أتمتة خطوة واحدة وقارن وقتها ونسبة الأخطاء.",
          "Pilot one automated step and compare time and errors.",
        ),
        "Mulhimi",
      ],
    ],
    general: [
      [
        t("تكامل بيانات المؤسسة", "Enterprise data integration"),
        t(
          "اتفق على مصدر موحّد لسجل التطبيقات.",
          "Agree on one source for the application inventory.",
        ),
        "Nouri",
      ],
      [
        t("مراجعة مخاطر التقنيات", "Technology risk reviews"),
        t(
          "احصر المكونات التي ينتهي دعمها خلال عام.",
          "List components losing support within a year.",
        ),
        "Marsadi",
      ],
    ],
  };
  return {
    questions: (g: Goal) => [...common, ...paths[g]],
    titles: {
      cost: t("خفض التكاليف", "Cost reduction"),
      architecture: t("البنية المؤسسية", "Enterprise architecture"),
      ai: t("جاهزية الذكاء الاصطناعي", "AI readiness"),
      cloud: t("الانتقال للسحابة", "Cloud migration"),
      automation: t("الأتمتة", "Automation"),
      general: t("تقييم شامل", "General assessment"),
    },
    reasons: {
      Mizani: t("تحليل الإنفاق التقني", "Analyse technology spend"),
      Mimari: t(
        "رسم العلاقات بين التطبيقات والخدمات",
        "Map app and service dependencies",
      ),
      Marji: t(
        "جرد التطبيقات والتقنيات",
        "Inventory applications and technologies",
      ),
      Manhaji: t(
        "تنظيم الإجراءات والمسؤوليات",
        "Structure processes and responsibilities",
      ),
      Marsadi: t(
        "تقييم التقنيات ومخاطر تبنيها",
        "Review technology adoption risks",
      ),
      Mulhimi: t("ترتيب أفكار التجارب", "Prioritise pilot ideas"),
      Nouri: t("توحيد رؤية بيانات المؤسسة", "Unify enterprise data views"),
    },
  };
}
