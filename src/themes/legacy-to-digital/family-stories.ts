import {
  Database,
  Network,
  Monitor,
  Server,
  ScrollText,
  PieChart,
  Coins,
  CalendarCheck,
  CheckCircle,
  Boxes,
  Radar,
  FlaskConical,
  Layers,
  Workflow,
  Lightbulb,
  ListChecks,
  Rocket,
  BookOpen,
  FileCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export type FamilyStory = {
  name: string;
  color: string;
  files: [string, string];
  icons: [LucideIcon, LucideIcon, LucideIcon];
  ar: StoryCopy;
  en: StoryCopy;
};
type StoryCopy = {
  title: [string, string];
  role: string;
  benefit: string;
  before: string;
  text: string;
  problem: string;
  steps: [string, string, string];
};
export const familyStories: Record<string, FamilyStory> = {
  archone: {
    name: "Mimari",
    color: "#018a9d",
    files: ["Inventory_v7.xlsx", "Orders_FINAL.docx"],
    icons: [Monitor, Server, Database],
    ar: {
      title: ["ارسم بنية أنظمتك", "وافهم أثر التغيير"],
      role: "يحفظ مكوّنات البنية التقنية والعلاقات بينها في نموذج واحد تُبنى منه المخططات.",
      benefit: "عند تعديل مكوّن مرة واحدة، يظهر التغيير في كل مخطط يستخدمه.",
      before:
        "تتوزّع المخططات بين ملفات مختلفة، ويصعب معرفة التطبيقات التي تعتمد على قاعدة بيانات معيّنة.",
      text: "يربط معماري التطبيقات والخدمات وقواعد البيانات في مخطط واحد. ترى ما سيتأثّر قبل تعديل أي مكوّن.",
      problem: "أيّ نسخة نعتمد؟",
      steps: ["تطبيق المبيعات", "خدمة التحقّق", "قاعدة المخزون"],
    },
    en: {
      title: ["Map your systems.", "See what changes."],
      role: "Stores components and their dependencies in one model shared by all diagrams.",
      benefit:
        "Edit a component once and every diagram that uses it stays in sync.",
      before:
        "Separate diagrams make it hard to tell which applications rely on a database.",
      text: "Mimari connects applications, services and databases in one diagram. See what a change will affect before you make it.",
      problem: "Which version is current?",
      steps: ["Sales app", "Validation", "Inventory DB"],
    },
  },
  landscape: {
    name: "Marji",
    color: "#007e82",
    files: ["Apps_2025.xlsx", "Renewals_v2.docx"],
    icons: [Boxes, Users, Boxes],
    ar: {
      title: ["اعرف تطبيقاتك", "واكتشف التكرار"],
      role: "يعرض خريطة للتطبيقات توضّح حالة كل تطبيق والإدارة المسؤولة عنه والأنظمة المرتبطة به.",
      benefit:
        "قبل إيقاف تطبيق، يمكنك معرفة الأنظمة التي تتبادل البيانات معه ومن تحتاج إلى مراجعته.",
      before:
        "تختلف أسماء التطبيقات بين العقود والجداول، فتتجدّد اشتراكات لأدوات تؤدي المهمة نفسها.",
      text: "يجمع مرجعي التطبيقات والتقنيات ووظائفها في دليل واحد. قارن الأدوات المتشابهة قبل تجديد الاشتراكات.",
      problem: "هل يؤدّيان الدور نفسه؟",
      steps: ["التطبيق الأول", "اعتماد الطلبات", "التطبيق الثاني"],
    },
    en: {
      title: ["Know your apps.", "Spot overlaps."],
      role: "Maps each application to its owner, lifecycle status and connected systems.",
      benefit:
        "Before retiring an app, see which systems exchange data with it and whom to consult.",
      before:
        "Different names across contracts and spreadsheets can hide duplicate subscriptions.",
      text: "Marji brings applications, technologies and their functions into one directory. Compare similar tools before renewing subscriptions.",
      problem: "Is this duplicated?",
      steps: ["First app", "Approvals", "Second app"],
    },
  },
  radar: {
    name: "Marsadi",
    color: "#56832e",
    files: ["Tech_List.xlsx", "Pilot_Notes.docx"],
    icons: [Radar, FlaskConical, CalendarCheck],
    ar: {
      title: ["قيّم التقنيات", "وحدّد ما تتبنّاه"],
      role: "يسجّل قرار الفريق لكل تقنية وتاريخه وسببه على رادار بأربع حالات هي التبنّي والتجربة والتقييم والإيقاف.",
      benefit:
        "عند المراجعة التالية، تعرف ما تغيّر ولماذا انتقلت تقنية من التجربة إلى التبنّي.",
      before:
        "تتفرّق نتائج التجارب بين محاضر الاجتماعات، ويصعب معرفة سبب اختيار تقنية أو استبعادها.",
      text: "يصنّف مرصدي التقنيات على رادار بحسب جاهزيتها. تعرف ما يستحق التجربة أو التبنّي وما ينبغي إيقافه.",
      problem: "متى نراجع القرار؟",
      steps: ["تقييم", "تجربة محدودة", "مراجعة القرار"],
    },
    en: {
      title: ["Assess technology.", "Decide what to adopt."],
      role: "Records the rationale and date for each technology decision across four radar rings — adopt, trial, assess and retire.",
      benefit:
        "Compare reviews to see what changed and why a technology moved from trial to adoption.",
      before:
        "When pilot results are scattered across meeting notes, the reasons for a decision are hard to find.",
      text: "Marsadi maps technologies by readiness on a radar. See which to trial, adopt or retire.",
      problem: "Review date?",
      steps: ["Assess", "Pilot", "Review"],
    },
  },
  platform: {
    name: "Nouri",
    color: "#008765",
    files: ["Services_v4.xlsx", "EA_Export.docx"],
    icons: [Layers, Network, Database],
    ar: {
      title: ["اربط خدماتك", "بأنظمة المؤسسة"],
      role: "يجمع نموذج المؤسسة وخريطة التطبيقات ورادار التقنيات في منصة واحدة.",
      benefit:
        "يمكنك تحديد التطبيقات التي تعتمد على تقنية تقرّر إيقافها قبل وضع خطة الاستبدال.",
      before:
        "ينفصل دليل الخدمات عن سجلات التطبيقات والبيانات، فتحتاج إلى مطابقتها يدويًا عند كل تغيير.",
      text: "يربط نوري قدرات المؤسسة بخدماتها وتطبيقاتها وبياناتها. تتبّع أثر تغيير أي خدمة على بقية المؤسسة.",
      problem: "ما الذي يعتمد عليها؟",
      steps: ["قدرة التحصيل", "تطبيق الفوترة", "بيانات العملاء"],
    },
    en: {
      title: ["Connect services", "to your systems"],
      role: "Brings the architecture model, application map and technology radar together.",
      benefit:
        "Find applications that rely on a technology marked for retirement before planning a replacement.",
      before:
        "Separate service, application and data records have to be matched by hand before every change.",
      text: "Nouri links business capabilities to services, applications and data. Trace the impact of a service change across your organization.",
      problem: "Who depends on it?",
      steps: ["Collections", "Billing app", "Client data"],
    },
  },
  itfm: {
    name: "Mizani",
    color: "#ac7313",
    files: ["Budget_2026.xlsx", "Invoices_Q4.docx"],
    icons: [PieChart, Coins, ScrollText],
    ar: {
      title: ["تابع الإنفاق التقني", "واعرف أين زادت التكلفة"],
      role: "يربط بنود الإنفاق التقني بالخدمات ويعرض المبلغ المخصّص والمصروف لكل خدمة.",
      benefit:
        "تحدّد الخدمة التي تسببت في فرق الميزانية، وتعرف أي بنود الإنفاق تستحق المراجعة.",
      before:
        "تصل الفواتير بأسماء المورّدين بينما تُقسّم الميزانية حسب الخدمة، فتصعب المقارنة بينهما.",
      text: "يقارن ميزاني تكلفة كل خدمة تقنية بميزانيتها. تعرف أين تجاوز الإنفاق الخطة وبأي مقدار.",
      problem: "أين فرق التكلفة؟",
      steps: ["الخطة ١٠٠ ألف", "الفعلي ١١٥ ألف", "الفرق ١٥ ألف"],
    },
    en: {
      title: ["Track IT costs.", "Spot overspending."],
      role: "Assigns IT spending to services and compares actual costs with each service budget.",
      benefit:
        "Identify the service behind a budget overrun and the expenses to investigate first.",
      before:
        "Invoices arrive by vendor while budgets are set by service, making them hard to compare.",
      text: "Mizani compares actual spending with the budget for each IT service. See where costs exceed the plan and by how much.",
      problem: "Where is the variance?",
      steps: ["Plan 100k", "Actual 115k", "Gap 15k"],
    },
  },
  innovation: {
    name: "Mulhimi",
    color: "#c55d32",
    files: ["Ideas_v3.xlsx", "Proposals.docx"],
    icons: [Lightbulb, ListChecks, Rocket],
    ar: {
      title: ["اجمع الأفكار", "واختر ما يستحق التنفيذ"],
      role: "ينظّم اقتراحات الفريق ويتيح تقييم الأفكار ومتابعة المبادرات الناتجة عنها.",
      benefit:
        "يمكنك مراجعة الفكرة الأصلية مع نتائج تجربتها قبل أن تقرّر توسيع نطاقها.",
      before:
        "تصل الأفكار في رسائل وعروض متفرّقة، ويصف كل فريق أثر اقتراحه بطريقة مختلفة.",
      text: "يجمع ملهمي مقترحات الفريق ويقارن أثرها المتوقّع. اختر الأفكار الواعدة وحوّلها إلى مبادرات يمكن متابعتها.",
      problem: "ماذا نجرّب أولًا؟",
      steps: ["اقتراح", "تقييم الأثر", "تجربة أولى"],
    },
    en: {
      title: ["Collect ideas.", "Choose what to build."],
      role: "Organizes proposals, supports idea evaluation and tracks the initiatives that follow.",
      benefit:
        "Review the original idea alongside its pilot results before deciding whether to expand it.",
      before:
        "Ideas arrive by email and in presentations. Each team describes the impact differently.",
      text: "Mulhimi collects proposals and compares their expected impact. Turn promising ideas into initiatives you can track.",
      problem: "Which idea first?",
      steps: ["Proposal", "Impact", "First trial"],
    },
  },
  muhaki: {
    name: "Muhaki", color: "#008769", files: ["Baseline.xlsx","Scenario.xlsx"], icons: [BookOpen,FileCheck,CheckCircle],
    ar: {
      title:["جرّب القرار.","قارن أثره قبل التنفيذ."], role:"يحاكي قرارات التحول على توأم رقمي للمؤسسة.",
      benefit:"قارن تكلفة كل بديل وأثره على الخدمات.", before:"يصعب تقدير أثر القرار من جداول منفصلة.",
      text:"جرّب خطط التحول على نموذج لمؤسستك واعرض النتائج والأدلة على مجلس الإدارة.",
      problem:"ماذا لو دمجنا تطبيقين؟", steps:["الوضع الحالي","البدائل","الأثر"]
    },
    en: {
      title:["Simulate a decision.","Compare its impact."], role:"Tests transformation options on an enterprise digital twin.",
      benefit:"Compare the costs and service impact of each option.", before:"Separate spreadsheets hide how decisions affect services.",
      text:"Try different plans on a model of your enterprise and present the evidence to the board.",
      problem:"What if we merge two applications?", steps:["Baseline","Scenarios","Impact"]
    }
  },
  itari: {
    name: "Manhaji",
    color: "#4759a5",
    files: ["NORA_v5.xlsx", "Evidence_old.docx"],
    icons: [BookOpen, FileCheck, CheckCircle],
    ar: {
      title: ["راجع متطلبات نورا", "وقيّم جاهزيتك"],
      role: "يرتّب متطلبات منهجية «نورا» حسب المرحلة ويربط كل متطلب بوثائقه وأدلّة استيفائه.",
      benefit:
        "عند التقييم الذاتي، تعرف الوثائق المكتملة وما يحتاج إلى استكمال قبل المراجعة.",
      before:
        "تتوزّع أدلة استيفاء المتطلبات بين مجلدات كثيرة، فيصعب تحديد ما ينقص كل مرحلة.",
      text: "يربط منهجي متطلبات المنهجية الوطنية للبنية المؤسسية «نورا» بأدلة استيفائها. حدّد ما ينقصك قبل الانتقال للمرحلة التالية.",
      problem: "أين وثيقة الإثبات؟",
      steps: ["المتطلّب", "وثيقة الإثبات", "الجاهزية"],
    },
    en: {
      title: ["Review NORA.", "Check readiness."],
      role: "Organizes NORA requirements by phase and links each to its supporting documents.",
      benefit:
        "Use the self-assessment to identify missing evidence before the next review.",
      before:
        "Evidence sits in separate folders, making it difficult to identify gaps at each stage.",
      text: "Manhaji matches each National Enterprise Architecture Methodology (NORA) requirement with supporting evidence. See what is missing before the next stage.",
      problem: "Where is the evidence?",
      steps: ["Requirement", "Evidence", "Readiness"],
    },
  },
};
export function storyFor(id: string) {
  const key = id === "manhaji" ? "itari" : id;
  return Object.hasOwn(familyStories, key) ? familyStories[key] : undefined;
}
