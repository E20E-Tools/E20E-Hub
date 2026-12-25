import { z } from "zod";
export const names = [
  "Nouri",
  "Mimari",
  "Marsadi",
  "Marji",
  "Mulhimi",
  "Mizani",
  "Manhaji",
  "Muhaki",
] as const;
export type Robot = (typeof names)[number];
export const switches = [
  "cinema",
  "signals",
  "hub",
  "advisor",
  "roles",
  "scenarios",
  "compare",
  "assistant",
  "preferences",
  "metrics",
  "depth",
  "messages",
  "tour",
  "goals",
  "catalog",
  "quality",
] as const;
const robot = z.enum(names);
const unique = (a: string[]) => new Set(a).size === a.length;
const route = z.array(robot).min(2).max(5).refine(unique);
const label = z.tuple([
  z.string().trim().min(1).max(84),
  z.string().trim().min(1).max(100),
]);
export const experienceSchema = z.object({
  off: z.array(z.enum(switches)).max(switches.length).optional(),
  still: z.array(robot).max(8).optional(),
  order: z.array(robot).length(8).refine(unique).optional(),
  glow: z.number().int().min(0).max(100).optional(),
  wire: z.enum(["arc", "direct", "circuit"]).optional(),
  captions: z.array(label).length(5).optional(),
  routes: z.array(route).length(6).optional(),
  cases: z
    .array(z.object({ title: label, tools: route }))
    .min(1)
    .max(6)
    .optional(),
});
export type Experience = z.infer<typeof experienceSchema>;
export type Pair = [string, string];
export const captions: Pair[] = [
  ["ملفات متفرقة وعمل يدوي", "Scattered files and manual work"],
  ["تنظيم المعلومات", "Organise information"],
  ["ربط الأنظمة والتطبيقات", "Connect systems and applications"],
  ["تحليل البيانات لدعم القرار", "Analyse the impact of change"],
  ["مؤسسة رقمية مترابطة", "A connected digital enterprise"],
];
export const goals: Pair[] = [
  ["خفض التكلفة", "Reduce costs"],
  ["تخطيط البنية", "Plan architecture"],
  ["تقييم التقنيات", "Evaluate technology"],
  ["ترشيد التطبيقات", "Optimise apps"],
  ["محاكاة قرار", "Simulate decisions"],
  ["تطوير فكرة", "Develop an idea"],
];
export const routes: Robot[][] = [
  ["Marji", "Mizani", "Muhaki"],
  ["Nouri", "Mimari", "Manhaji"],
  ["Marsadi", "Marji"],
  ["Marji", "Mimari", "Mizani"],
  ["Muhaki", "Mizani"],
  ["Mulhimi", "Muhaki"],
];
export const roles: Pair[] = [
  ["الرئيس التنفيذي", "Chief executive"],
  ["مدير تقنية المعلومات", "IT director"],
  ["معماري المؤسسة", "Enterprise architect"],
  ["مدير التحول الرقمي", "Transformation lead"],
  ["المدير المالي", "Finance director"],
  ["مدير الابتكار", "Innovation lead"],
];
export const byRole: Robot[][] = [
  ["Nouri", "Muhaki"],
  ["Marji", "Mizani", "Marsadi"],
  ["Mimari", "Manhaji", "Nouri"],
  ["Muhaki", "Mulhimi"],
  ["Mizani", "Marji"],
  ["Mulhimi", "Marsadi"],
];
export const levels: Pair[] = [
  ["نبدأ بحصر البيانات", "Building an inventory"],
  ["لدينا بيانات موثقة", "Documented systems"],
  ["نقارن البدائل", "Comparing options"],
];
export const cases: NonNullable<Experience["cases"]> = [
  {
    title: [
      "هل نجدّد عقود التطبيقات المتشابهة؟",
      "Should we renew overlapping software contracts?",
    ],
    tools: ["Marji", "Marsadi", "Mizani", "Muhaki"],
  },
  {
    title: [
      "كيف ننقل خدمة إلى السحابة؟",
      "How can we move a service to the cloud?",
    ],
    tools: ["Mimari", "Marsadi", "Muhaki"],
  },
  {
    title: [
      "كيف نختبر فكرة قبل تمويلها؟",
      "How can we test an idea before funding it?",
    ],
    tools: ["Mulhimi", "Nouri", "Muhaki"],
  },
];
export const io: Record<Robot, [Pair, Pair]> = {
  Nouri: [
    ["أهداف وعمليات", "Goals and processes"],
    ["خريطة قدرات", "Capability map"],
  ],
  Mimari: [
    ["أنظمة وعلاقات", "Systems and dependencies"],
    ["مخطط البنية", "Architecture diagram"],
  ],
  Marsadi: [
    ["تقنيات ومعايير", "Technologies and criteria"],
    ["توصية تبنٍّ", "Adoption recommendation"],
  ],
  Marji: [
    ["تطبيقات ومالكون", "Applications and owners"],
    ["محفظة وفجوات", "Portfolio and gaps"],
  ],
  Mulhimi: [
    ["أفكار وتحديات", "Ideas and challenges"],
    ["مبادرات مرتبة", "Prioritised initiatives"],
  ],
  Mizani: [
    ["ميزانيات ومصروفات", "Budgets and spend"],
    ["تحليل الانحراف", "Variance analysis"],
  ],
  Manhaji: [
    ["نطاق العمل والإطار", "Scope and framework"],
    ["مراحل ومخرجات", "Stages and deliverables"],
  ],
  Muhaki: [
    ["خط أساس وبدائل", "Baseline and options"],
    ["مقارنة السيناريوهات", "Scenario comparison"],
  ],
};
export function recommend(
  role: number,
  goal: number,
  level: number,
  available: Robot[],
  config: Experience = {},
) {
  const targeted = (config.routes ?? routes)[goal] ?? [];
  const job = byRole[role] ?? [];
  const phase: Robot[] =
    ([
      ["Marji", "Mimari"],
      ["Marsadi", "Mizani"],
      ["Muhaki", "Mulhimi"],
    ][level] as Robot[]) ?? [];
  const pool = [...new Set([...targeted, ...job, ...phase])];
  const score = (n: Robot) =>
    (targeted.includes(n) ? 6 : 0) +
    (job.includes(n) ? 3 : 0) +
    (phase.includes(n) ? 4 : 0) +
    (available.includes(n) ? 5 : 0);
  return pool.sort((a, b) => score(b) - score(a)).slice(0, 3);
}
export const prefsKey = "e20e-home-v3";
export type Preferences = {
  mode?: "light" | "dark" | "system";
  last?: Robot;
  toured?: boolean;
};
export function readPrefs(): Preferences {
  try {
    const v = JSON.parse(localStorage.getItem(prefsKey) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
export function savePrefs(p: Preferences) {
  try {
    localStorage.setItem(prefsKey, JSON.stringify({ ...readPrefs(), ...p }));
  } catch {}
  window.dispatchEvent(new Event(prefsKey));
}
export type Screen =
  | "menu"
  | "advisor"
  | "roles"
  | "scenarios"
  | "compare"
  | "prefs"
  | "family"
  | "guide";
export type BoardAction = {
  type: "tour" | "goals" | "reset" | "light" | "focus" | "inspect";
  name?: string | undefined;
  links?: string[] | undefined;
};
export const sendBoard = (detail: BoardAction) =>
  window.dispatchEvent(new CustomEvent("family-board", { detail }));
export const discover = (detail: Screen) =>
  window.dispatchEvent(new CustomEvent("family-discover", { detail }));
