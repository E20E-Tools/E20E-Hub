// On-device nearest-neighbour classifier over character trigrams.
// Documents are short bilingual study questions. No visitor text is stored.
const examples = [
  [
    "خفض مصروفات التقنية",
    "اريد توفير نفقات المؤسسة",
    "تقليل تكاليف التطبيقات",
    "الوفر السنوي",
    "تخفيض الميزانية",
    "annual saving",
    "reduce spend",
    "lower my budget",
    "cut operating costs",
  ],
  [
    "الانظمة المتكررة",
    "ما الذي يمكن دمجه",
    "تطبيقات مكررة",
    "توحيد البرامج",
    "consolidate apps",
    "overlapping functionality",
    "duplicate applications",
  ],
  [
    "انقطاع الخدمة",
    "اذا تعطل النظام",
    "توقف تطبيق",
    "خروج النظام عن الخدمة",
    "service disruption",
    "outage impact",
    "unavailable application",
    "what breaks when",
  ],
  [
    "اهم خمسة مشاريع",
    "بماذا ابدا",
    "اولويات التنفيذ",
    "ترتيب المبادرات",
    "top five projects",
    "where to start",
    "prioritize initiatives",
  ],
  [
    "جدوى الاستثمار",
    "اقناع مجلس الادارة",
    "العائد المالي",
    "صافي القيمة الحالية",
    "مردود المشروع",
    "business case",
    "return on investment",
    "financial justification",
  ],
  [
    "تاجيل التنفيذ",
    "تكلفة الانتظار",
    "تأخير المشروع",
    "ماذا لو انتظرنا",
    "postponing project",
    "cost of waiting",
    "cost of inaction",
  ],
  [
    "حالة النضج",
    "جاهزية المؤسسة",
    "الفجوات الرقمية",
    "digital maturity",
    "maturity gaps",
  ],
  [
    "الذكاء الاصطناعي",
    "الاتمتة",
    "ساعات العمل",
    "automation benefits",
    "ai readiness",
    "time freed",
  ],
  [
    "المنافع المحققة",
    "النتائج الفعلية",
    "نسبة الانجاز",
    "benefits realised",
    "actual performance",
    "achievement rate",
  ],
];
function grams(text: string) {
  const s =
    " " +
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/[^\p{L}]+/gu, " ")
      .trim() +
    " ";
  return new Set(
    Array.from({ length: Math.max(0, s.length - 2) }, (_, i) =>
      s.slice(i, i + 3),
    ),
  );
}
const docs = examples.flatMap((set, id) =>
  set.map((q) => ({ id, vec: grams(q) })),
);
const counts = new Map<string, number>();
for (const doc of docs)
  for (const term of doc.vec) counts.set(term, (counts.get(term) ?? 0) + 1);
function mass(v: Set<string>, match?: Set<string>) {
  let value = 0;
  for (const k of v)
    if (!match || match.has(k))
      value += Math.log(1 + docs.length / (1 + (counts.get(k) ?? 0))) ** 2;
  return value;
}
export function classify(q: string) {
  const input = grams(q),
    total = mass(input);
  let id = -1,
    score = 0.34;
  if (input.size < 3) return id;
  for (const d of docs) {
    const sim = mass(d.vec, input) / Math.sqrt(total * mass(d.vec));
    if (sim > score) {
      score = sim;
      id = d.id;
    }
  }
  return id;
}
