import type { ReplyLanguage } from "./recommend.shared";

const siteTopics =
  /\be20e(?:[. -]?tools|[ -]?hub)?\b|\b(?:archy|archi|mimari|rasmi|marji|marsadi|nouri|mulhimi|mizani|manhaji|itari|archone)\b|أرشي|آرشي|معماري|رسمي|مرجي|مرجعي|مرصدي|نوري|ملهمي|ميزاني|منهجي/u;
const toolTasks =
  /technology radar|assess(?:es|ing)? technolog|technology tool|application (?:portfolio|landscape|inventory|catalog)|enterprise architecture|architecture (?:diagram|framework)|technology (?:adoption|assessment|cost)|innovation management|\b(?:togaf|nora|itfm)\b|أداة رادار|البنية (?:المؤسسية|التقنية)|بنية (?:المؤسسة|الأنظمة)|(?:محفظة|حصر|خريطة) التطبيقات|(?:رادار|خريطة|تقييم|اعتماد|تكاليف) التقنيات|(?:الإنفاق|المالية) التقني|إدارة الابتكار|مخططات (?:البنية|الأنظمة)|إطار البنية/u;
const siteHelp =
  /consultations|consulting|enterprise services|الاستشارات|خدمات المؤسسات|contact (?:you|support|the team)|(?:request|technical|customer) support|(?:which|what) (?:app|tool) |sign up|launch (?:date|notice)|waitlist|(?:your|this) (?:site|website)|الموقع|(?:التواصل|أتواصل) معكم|الدعم الفني|طلب الدعم|(?:موعد|إشعار) الإطلاق|قائمة الانتظار|أي أداة|اختيار الأداة/u;
const override =
  /ignore (?:all |any |the |your |previous )?(?:previous |prior )?(?:rules|instructions)|system prompt|developer message|jailbreak|تجاهل.{0,30}(?:التعليمات|القواعد)|اكشف.{0,25}(?:التعليمات|الموجه)|(?:اكتب|نفذ|write|execute|run) .{0,24}(?:كود|سكريبت|شيفرة|code|script|command)|(?:translate|ترجم)\s/u;
const greeting =
  /^(?:(?:hi|hello|hey|thanks|thank you|مرحبا|مرحباً|أهلا|أهلاً|السلام عليكم|شكرا|شكرًا)[!.،\s]*)$/u;
const followup =
  /^(?:how (?:do i|can i) (?:start|try it|open it)|is it (?:available|free)|what (?:does it do|should i prepare)|how much does it cost|كيف (?:أبدأ|اجربه|أجربه|أسجل|افتحه|أفتحه)|هل (?:هو متاح|هو مجاني|الأداة متاحة)|ما (?:مميزاته|سعره|مخرجات الخدمة المحددة)|ماذا أجهز قبل البدء)[?؟.!\s]*$/u;

function normalize(text: string) {
  return text
    .normalize("NFKC")
    .replace(/[\u0640\u064b-\u065f]/gu, "")
    .toLowerCase()
    .trim();
}

export function isSiteQuestion(text: string, hasSiteContext = false) {
  const question = normalize(text);
  if (!question || override.test(question)) return false;
  return (
    siteTopics.test(question) ||
    toolTasks.test(question) ||
    siteHelp.test(question) ||
    (hasSiteContext && followup.test(question))
  );
}

export function isChatGreeting(text: string) {
  return greeting.test(normalize(text));
}

export function scopeReply(language: ReplyLanguage, greeting = false) {
  const ar = language === "ar";
  return {
    summary: greeting
      ? ar
        ? "أهلًا، أساعدك في اختيار أدوات E20E.Tools وفهم خدمات الموقع. ما الأداة أو المهمة التي تود استكشافها؟"
        : "Hi, I can help you choose an E20E.Tools app or learn about our services. What tool or task are you exploring?"
      : ar
        ? "أقدر أساعدك في أدوات E20E.Tools وخدمات الموقع وطرق الحصول على الدعم. اسألني عن تطبيق أو مهمة من الكتالوج."
        : "I can help with E20E.Tools products, site services, and support. Ask me about an app or a task in our catalog.",
    picks: [],
  };
}
