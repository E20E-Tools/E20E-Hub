import { budget, type Study } from "./lab-study";
import { time, guarded, type decision } from "./muhaki";
import type { Translate } from "./lab-topics";

// Local bilingual intent retrieval over word and character features. No remote inference.
const training = [
  [
    "ما أفضل سيناريو لمؤسستي",
    "قارن الخيارات والبدائل أي قرار أنسب",
    "recommend the best scenario compare plans alternatives",
  ],
  [
    "كيف أخفض التكاليف بنسبة 30%",
    "خفض الميزانية توفير المصاريف تقليل الإنفاق",
    "reduce costs by 30 percent cut spending save money",
  ],
  [
    "ما التطبيقات التي تستحق المراجعة أولا",
    "مصفوفة تقييم التطبيقات مراجعة إيقاف الأنظمة القديمة",
    "which applications should I review first TIME portfolio retirement",
  ],
  [
    "ما المخاطر التي قد تمنع تنفيذ الخطة",
    "تأثير الاعتماديات والأثر على الخدمات الحرجة",
    "risks critical dependencies blockers implementation",
  ],
  [
    "كيف أقدم النتائج للإدارة العليا",
    "عرض تنفيذي لدراسة الجدوى والتوصية",
    "executive summary for management presentation business case",
  ],
  [
    "متى نسترد الاستثمار",
    "العائد المالي صافي القيمة الحالية",
    "return on investment npv roi payback time",
  ],
  [
    "ما احتمال تحقيق الهدف",
    "محاكاة مونت كارلو حساسية التوفير",
    "probability uncertainty monte carlo target",
  ],
  [
    "هل بياناتي مكتملة",
    "جودة البيانات الثقة في التقييم",
    "data quality readiness completeness",
  ],
  [
    "من المسؤول عن التنفيذ",
    "خطة العمل المهام والمدة",
    "roadmap timeline gantt tasks owner",
  ],
];
function features(v: string) {
  const tokens =
    v
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .match(/[a-z\u0621-\u064a]+/g) ?? [];
  const bag = new Set<string>();
  for (let w of tokens) {
    w = w.replace(/^ال/, "");
    if (
      w.length < 3 ||
      [
        "كيف",
        "التي",
        "على",
        "the",
        "should",
        "for",
        "what",
        "how",
        "can",
        "and",
      ].includes(w)
    )
      continue;
    bag.add(":" + w);
    for (let i = 0; i < w.length - 2; i++) bag.add(w.slice(i, i + 3));
  }
  return bag;
}
const examples = training.flatMap((rows, k) =>
  rows.map((txt) => ({ k, bag: features(txt) })),
);
export function intent(q: string) {
  const f = features(q);
  let high = 0,
    choice = -1;
  for (const { k, bag } of examples) {
    let same = 0;
    for (const key of f) if (bag.has(key)) same += key.startsWith(":") ? 3 : 1;
    const score = same / Math.sqrt(f.size * bag.size || 1);
    if (score > high && same >= 3) {
      high = score;
      choice = k;
    }
  }
  return high >= 0.18 ? choice : -1;
}
export function advise(
  q: string,
  s: Study,
  d: ReturnType<typeof decision>,
  t: Translate,
) {
  const { r, riskRows, blocking, cash, fmt, name } = d.a;
  const percent = Number(
    q
      .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) & 15))
      .match(/\d+(?:\.\d+)?/)?.[0] ?? 30,
  );
  const { count, cost } = budget(s);
  switch (intent(q)) {
    case 0:
      return d.bestText + " · " + d.request;
    case 1:
      return percent > 100
        ? t("اختر نسبة حتى 100%.", "Choose a rate up to 100%.")
        : t("هدف سنوي", "Annual target") +
            " " +
            percent +
            "% = " +
            cash((cost * percent) / 100) +
            " " +
            s.currency +
            " · " +
            Math.ceil((count * percent) / 100) +
            " " +
            t(
              "تطبيقًا عند تساوي التكلفة. تحقّق من التكرار والاعتماديات أولًا.",
              "apps at equal cost. Verify duplicates and dependencies first.",
            );
    case 2: {
      const apps = s.rows
        .filter((a) => time(a) === 3 && !guarded(s.rows, a))
        .sort((a, b) => b.cost - a.cost);
      return apps.length
        ? t(
            "للمراجعة فقط، قيمة وصحة تقنية منخفضتان",
            "Review only, low business and technical ratings",
          ) +
            " · " +
            apps
              .slice(0, 4)
              .map((a) => a.name)
              .join(" / ")
        : t(
            "لا يوجد مرشح آمن ظاهر. راجع درجات TIME والاعتماديات أولًا.",
            "No clear candidate. Check TIME ratings and dependencies first.",
          );
    }
    case 3:
      return [
        blocking.map((a) => a.name).join(", "),
        riskRows[0]!.label,
        riskRows[0]!.value + "/25",
        riskRows[0]!.action,
        d.a.next,
      ]
        .filter(Boolean)
        .join(" · ");
    case 4:
      return (
        t(
          "اعرض تكلفة البديل والعائد ثم اطلب قرارًا",
          "Present the cost and net outcome, then request a decision",
        ) +
        " · " +
        name(s.pick) +
        " · " +
        cash(s.plans[s.pick]!.investment) +
        " → " +
        cash(r.net) +
        " " +
        s.currency +
        " · " +
        d.request
      );
    case 5:
      return (
        "NPV " +
        cash(r.npv) +
        " " +
        s.currency +
        " · ROI " +
        fmt(r.roi, "%") +
        " · " +
        t("أشهر الاسترداد", "Payback months") +
        " " +
        fmt(r.payback) +
        " · " +
        t(
          "وفق التدفقات المخصومة والعائد خلال فترة الدراسة.",
          "Based on discounted flows and horizon returns.",
        )
      );
    case 6:
      return d.mc
        ? t(
            "احتمال بلوغ الهدف عبر 5000 محاكاة",
            "Chance of reaching the target across 5,000 trials",
          ) +
            " · " +
            fmt(d.mc.chance, "%") +
            " · P50 " +
            cash(d.mc.median)
        : t("تحقق من حدود الاستثمار.", "Check investment bounds.");
    case 7:
      return (
        t("جودة البيانات", "Data quality") +
        " " +
        d.q.quality +
        "% · " +
        t(
          "راجع المصدر وتغطية التطبيقات ودرجات التقييم.",
          "Check evidence, portfolio coverage and ratings.",
        )
      );
    case 8:
      return d.tasks
        .map(
          (a) =>
            a.start +
            "–" +
            a.end +
            " " +
            a.title +
            " · " +
            (a.owner || t("غير معيّن", "Unassigned")),
        )
        .join(" / ");
    default:
      return t(
        "أسألني عن السيناريوهات أو التكاليف أو المخاطر أو خطة الدراسة.",
        "Ask about study scenarios, costs, risks or delivery.",
      );
  }
}
