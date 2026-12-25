import { storyFor } from "@/themes/legacy-to-digital/family-stories";

const labels = {
  architecture: { ar: "تخطيط البنية", en: "Map architecture" },
  applications: { ar: "إدارة التطبيقات", en: "Manage applications" },
  radar: { ar: "تقييم التقنيات", en: "Assess technologies" },
  innovation: { ar: "تطوير الأفكار", en: "Develop ideas" },
  finance: { ar: "متابعة التكاليف", en: "Track costs" },
} as const;

const examples = {
  archone: {
    task: "architecture",
    ar: "تتبّع مسار طلب من المتجر إلى المخزون لتعرف أين توقفت الفاتورة.",
    en: "Trace an order from the storefront to inventory to see where the invoice stalled.",
  },
  landscape: {
    task: "applications",
    ar: "قارن تطبيقين للتقارير وحدّد أيهما يدعم الإغلاق المالي قبل قرار التجديد.",
    en: "Compare two reporting apps and identify which supports the month-end close before renewing.",
  },
  radar: {
    task: "radar",
    ar: "قيّم ملاءمة تقنية طوابير الرسائل للفوترة قبل تعميم استخدامها.",
    en: "Assess whether a message queue fits billing before rolling it out.",
  },
  platform: {
    task: "architecture",
    ar: "اربط هدفًا استراتيجيًا بالقدرات والعمليات والأنظمة التي تنفّذه.",
    en: "Connect a strategic objective to the capabilities, processes and systems that deliver it.",
  },
  itfm: {
    task: "finance",
    ar: "قارن ميزانية ترحيل الأنظمة بالإنفاق الفعلي لتحديد مصدر التجاوز.",
    en: "Compare a migration budget with actual spending to identify the source of an overrun.",
  },
  innovation: {
    task: "innovation",
    ar: "حوّل اقتراح معالجة الفواتير المكررة إلى مبادرة لها خطوات واضحة.",
    en: "Turn a suggestion about duplicate invoices into an initiative with clear next steps.",
  },
  muhaki: {
    task:"architecture",
    ar:"جرّب دمج تطبيقين وقارن الوفورات المتوقعة بتكلفة الانتقال وأثره على الخدمات.",
    en:"Compare the savings from merging two applications against migration costs and service impact."
  },
  itari: {
    task: "architecture",
    ar: "عند إعداد رؤية البنية، حدّد المخرجات المطلوبة لكل مرحلة في الإطار المختار.",
    en: "When drafting an architecture vision, identify the deliverables required by your chosen framework.",
  },
} as const satisfies Record<
  string,
  {
    task: keyof typeof labels;
    ar: string;
    en: string;
  }
>;

export type ProductTask = keyof typeof labels;
export const productTaskLabels = labels;
export function productGuide(id: string, language: "ar" | "en") {
  const key = id === "manhaji" ? "itari" : id;
  const example = examples[key as keyof typeof examples];
  const story = storyFor(id);
  if (!example || !story) return undefined;
  return {
    task: example.task,
    outcome: story[language].title.join(" "),
    example: example[language],
    image: `/images/product-examples/${story.name}.webp`,
  };
}
