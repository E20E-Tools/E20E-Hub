import type { BeneficiaryDetails } from "./beneficiary-metadata";

export type ProductCategory = string;

export type Product = {
  id: string;
  name: string;
  category: string;
  label: string;
  description: string;
  overview: string;
  features: string[];
  version?: string;
  whatsNew?: string;
  url: string;
  keywords: string;
  servicesEnabled?: boolean;
  comingSoon?: boolean;
  /** Stored admin flag; comingSoon is false once the launch moment has passed. */
  comingSoonSetting?: boolean;
  publicationDate?: string;
  image?: string;
  imageAlt?: string;
  imagePath?: string;
  /** Smaller rendition of `image` for cards; absent when no resizer is available. */
  imageThumb?: string;
  sortOrder?: number;
  /** English wording the admin can fill in; empty falls back to the Arabic field. */
  labelEn?: string;
  descriptionEn?: string;
  overviewEn?: string;
  featuresEn?: string[];
  imageAltEn?: string;
  whatsNewEn?: string;
  /** Source code repository link shown on the tool page. */
  githubUrl?: string;
  /** Optional catalog-owned beneficiary facts; empty fields mean not provided. */
  beneficiaryDetails?: BeneficiaryDetails;
};

export const products: Product[] = [
  {
    id: "archone",
    name: "Mimari",
    category: "architecture",
    label: "مخططات البنية",
    description:
      "مخططات البنية التقنية من نموذج واحد مشترك للمكوّنات والاعتماديات.",
    overview:
      "Mimari يحفظ مكوّنات بنيتك التقنية واعتمادياتها مرة واحدة، وكل مخطط عرضٌ لهذا النموذج، فيبقى أي تغيير متسقًا في كل المخططات. ويقترح الذكاء الاصطناعي نموذجًا أوليًا من وصف أو صورة، ويراجع شخصٌ كل اقتراح قبل حفظه.",
    features: [
      "نموذج واحد للمكوّنات والاعتماديات، وكل مخطط عرضٌ له",
      "مسودة نموذج بالذكاء الاصطناعي من وصف أو صورة، بمراجعة بشرية قبل الحفظ",
      "رموز ArchiMate وBPMN واستيراد الملفات",
      "تحليل الأثر والاعتماديات بين المكوّنات",
      "مساحات عمل مشتركة بالأدوار وتحرير مشترك",
      "سجل تدقيق وتصدير مختوم للمخططات",
    ],
    url: "https://mimari.e20e.tools/",
    keywords:
      "مخططات البنية التقنية مكونات اعتماديات architecture diagrams ArchiMate BPMN Mimari ArchONE",
  },
  {
    id: "landscape",
    name: "Marji",
    category: "technology",
    label: "خريطة التقنيات",
    description: "دليل التقنيات والتطبيقات ومعلوماتهم التفصيلية.",
    overview:
      "Landscape يرسم صورة حيّة للتطبيقات والعلاقات بينها، فتعرف فورًا ما يعمل، وما يتكرر، وما يقترب من نهاية عمره، ومن يملك كل جزء.",
    features: [
      "خريطة تفاعلية للتطبيقات وعلاقاتها",
      "تصنيف حسب المجال والإدارة والحالة",
      "كشف التكرار والتداخل بين الأنظمة",
      "مسار البيانات بين الأنظمة",
      "بحث وتصفية سريعة حسب الطبقة",
      "تصدير الخريطة للاجتماعات والقرارات",
    ],
    url: "https://marji.e20e.tools/",
    keywords: "خريطة تطبيقات علاقات استكشاف technology map applications",
  },
  {
    id: "radar",
    name: "Marsadi",
    category: "technology",
    label: "تقييم التقنيات",
    description: "تقييم التقنيات وتصنيفها: تبنٍّ، تجربة، تقييم، إيقاف.",
    overview:
      "Tech Radar يحوّل قرارات التقنية إلى ممارسة دورية: كل تقنية في مكان واضح على الرادار، مع سببها وتاريخها، فتتكرّر المراجعة في جلسة واحدة.",
    features: [
      "رادار بأربع حلقات: تبنٍّ، تجربة، تقييم، إيقاف",
      "بطاقة لكل تقنية مع السبب والتاريخ",
      "مراجعة دورية في جلسة واحدة",
      "تتبّع التغيّرات بين المراجعات",
      "توصيات مرتبطة بحالة التقنية",
      "تصدير الرادار للعروض",
    ],
    url: "https://marsadi.e20e.tools/",
    keywords: "رادار تقييم تبني تجربة تصنيف radar assessment",
  },
  {
    id: "platform",
    name: "Nouri",
    category: "platform",
    label: "منصة متكاملة",
    description: "منصة E20E المتكاملة لإدارة البنية المؤسسية.",
    overview:
      "EA Tool تجمع نموذج المؤسسة وخريطة التقنيات والرادار في منصة واحدة: تبدأ من صورة واحدة وتنتهي بقرار موثّق. الإطلاق قريبًا.",
    features: [
      "نموذج المؤسسة وخريطة التقنيات في مكان واحد",
      "رادار التقنيات موصول بخريطة التطبيقات",
      "تقارير موحّدة لأصحاب القرار",
      "صلاحيات لعدة إدارات",
      "سجل قرارات وتاريخ مراجعات",
      "تكامل مع أدوات التصميم والإدارة",
    ],
    url: "https://platform.e20e.tools/",
    keywords: "منصة إدارة معمارية البنية المؤسسية enterprise platform e20e",
    comingSoon: true,
  },
  {
    id: "innovation", name: "Mulhimi", category: "technology",
    label: "إدارة الابتكار", labelEn: "Innovation management",
    description: "اجمع الأفكار وحوّل المقترحات إلى مبادرات قابلة للمتابعة.",
    descriptionEn: "Turn proposals into initiatives and track the first pilot.",
    overview: "راجع الأفكار المقترحة مع فريقك واختر ما يستحق التجربة من خلال مبادرة محددة.", overviewEn: "Review ideas and select the next experiment.",
    features: ["جمع الأفكار","تقييم الأفكار","اختيار التجارب","متابعة المبادرات"], featuresEn: ["Idea collection","Idea review","Pilot selection","Initiative tracking"],
    url: "", comingSoon: true, keywords: "innovation ideas ابتكار",
  },
  {
    id: "itfm", name: "Mizani", category: "technology",
    label: "الإدارة المالية للتقنية", labelEn: "IT financial management",
    description: "قارن الميزانية بالمصروفات الفعلية للتقنية.",
    descriptionEn: "Compare the technology budget with actual spending.",
    overview: "قارن بنود الإنفاق على التقنية بالمبالغ المخصصة لها واكتشف سبب الفرق بينهما.", overviewEn: "Review the difference between planned and actual costs.",
    features: ["الميزانية","المصروفات","تكاليف الخدمات","مقارنة الإنفاق"], featuresEn: ["Budgets","Costs","Service allocations","Variance analysis"],
    url: "", comingSoon: true, keywords: "finance budget تقنية",
  },
  {
    id: "itari", name: "Manhaji", category: "architecture",
    label: "أطر البنية المؤسسية", labelEn: "Architecture frameworks",
    description: "مرجع تطبيقي للمنهجية الوطنية للبنية المؤسسية وأداة للتقييم الذاتي.",
    descriptionEn: "Explore the national enterprise architecture framework and assess readiness.",
    overview: "اربط متطلبات منهجية نورا بمراحل العمل والأدلة والوثائق المطلوبة.",
    overviewEn: "Follow NORA requirements from the first assessment to supporting evidence and deliverables.",
    features: ["المنهجية الوطنية","التقييم الذاتي","قوالب الأدلة","متابعة الجاهزية"],
    featuresEn: ["NORA reference","Self-assessment","Evidence templates","Readiness tracking"],
    url: "https://manhaji.e20e.tools/", keywords: "NORA frameworks Manhaji منهجية نورا",
    image: "/family/Manhaji.webp", imageAlt: "Manhaji", servicesEnabled: false
  },
  {
    id: "muhaki", name: "Muhaki", category: "architecture",
    label: "محاكي المؤسسة الرقمية", labelEn: "Digital Enterprise Simulator",
    description: "قارن أثر القرارات على التكلفة والخدمات قبل التنفيذ.",
    descriptionEn: "Compare the impact of decisions on costs and services before committing.",
    overview: "ابنِ توأمًا رقميًا لمؤسستك، وجرّب سيناريوهات التحول وقارن نتائجها المالية والتشغيلية واعرض التوصية وأدلتها على مجلس الإدارة.",
    overviewEn: "Build a digital twin of your enterprise, simulate transformation scenarios, compare financial and operational outcomes and present evidence to the board.",
    features: ["التوأم الرقمي","مقارنة السيناريوهات","التخطيط المالي","تقارير مجلس الإدارة"],
    featuresEn: ["Digital twin","Scenario comparison","Financial planning","Board reports"],
    url: "https://muhaki.e20e.tools/", keywords: "Muhaki simulation digital twin what if محاكي توأم رقمي سيناريوهات",
    image: "/family/Muhaki.webp", imageAlt: "Muhaki", servicesEnabled: false,
  },
];

export function getProduct(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}
