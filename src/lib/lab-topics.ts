export type Translate = (ar: string, en: string) => string;
export function topics(t: Translate) {
  return [
    [
      "Marji",
      t("ترشيد التطبيقات", "Application rationalisation"),
      t(
        "سجل محدّث للتطبيقات|توثيق اعتماديات الأنظمة|مراجعة مخاطر الإيقاف",
        "Current application inventory|Mapped system dependencies|Retirement risk reviews",
      ),
      t(
        "راجع الوظائف المتكررة مع مالكي التطبيقات قبل الدمج.",
        "Validate functional overlap with owners before consolidation.",
      ),
    ],
    [
      "Mimari",
      t("الانتقال للسحابة", "Cloud migration"),
      t(
        "تصنيف البيانات|تقدير تكلفة الاستضافة والنقل|اختبار العودة للبيئة الأصلية",
        "Data classification|Hosting and transfer estimates|Rollback testing",
      ),
      t(
        "جرّب نقل خدمة غير حرجة وقِس تكلفة نقل البيانات وزمن الاستجابة.",
        "Pilot a noncritical service and measure data transfer costs and latency.",
      ),
    ],
    [
      "Marsadi",
      t("تحديث التقنيات", "Modernisation"),
      t(
        "حصر الأنظمة القديمة|تحديد نهاية الدعم|اختبار التوافق",
        "Legacy inventory|Support end dates|Compatibility testing",
      ),
      t(
        "رتّب الأنظمة حسب انتهاء الدعم واختبر توافق البدائل.",
        "Prioritise end-of-support dates and test alternatives for compatibility.",
      ),
    ],
    [
      "Mizani",
      t("الإنفاق التقني", "IT spending"),
      t(
        "توزيع التكاليف على الخدمات|تحليل استهلاك التراخيص|مراجعة الميزانية دوريًا",
        "Service cost allocation|Licence utilisation analysis|Periodic budget reviews",
      ),
      t(
        "قارن الفواتير بالاستخدام الفعلي قبل تجديد العقود.",
        "Reconcile invoices with usage before renewal.",
      ),
    ],
    [
      "Manhaji",
      t("نضج البنية المؤسسية", "EA maturity"),
      t(
        "مبادئ معتمدة|لجنة مراجعة معمارية|قياس الالتزام",
        "Approved principles|Architecture review board|Compliance metrics",
      ),
      t(
        "وثّق قرارًا معماريًا وحدّد مالكًا لمراجعة الاستثناءات.",
        "Document a decision and assign an owner to review exceptions.",
      ),
    ],
    [
      "Mulhimi",
      t("جاهزية الابتكار", "Innovation"),
      t(
        "مسار لاستقبال الأفكار|ميزانية للتجارب|معايير توسيع التجربة",
        "Idea intake|Experiment budget|Scale-up criteria",
      ),
      t(
        "اختبر فكرة واحدة بمؤشر نجاح وموعد لاتخاذ قرار التوسع.",
        "Test one idea with a success metric and a scale-up decision date.",
      ),
    ],
    [
      "Nouri",
      t("جاهزية الذكاء الاصطناعي", "AI readiness"),
      t(
        "بيانات موثوقة ومصرح بها|تقييم دقة النماذج|إشراف بشري",
        "Authorised, reliable data|Model evaluation|Human oversight",
      ),
      t(
        "اختبر حالة استخدام ببيانات تجريبية وراجع النتائج بشريًا.",
        "Test one use case on sample data with human review.",
      ),
    ],
    [
      "Archi",
      t("التحول الرقمي", "Digital transformation"),
      t(
        "أهداف رقمية قابلة للقياس|رعاية تنفيذية|متابعة التبنّي",
        "Measurable digital goals|Executive sponsorship|Adoption tracking",
      ),
      t(
        "اربط كل مبادرة بهدف عمل ومالك ومؤشر تبنٍّ.",
        "Map each initiative to a business goal, owner and adoption metric.",
      ),
    ],
  ].map(([bot, title, qs, task]) => ({
    bot: bot!,
    title: title!,
    questions: qs!.split("|"),
    task: task!,
  }));
}
export function risks(t: Translate) {
  return [
    [
      t("الأعمال", "Business"),
      t("اعتمد الأثر مع مالك الخدمة.", "Confirm impact with service owners."),
    ],
    [
      t("التقنية", "Technology"),
      t("اختبر الاعتماديات قبل التغيير.", "Test integrations before change."),
    ],
    [
      t("الميزانية", "Financial"),
      t(
        "حدّد سقفًا للإنفاق ونقاط مراجعة.",
        "Set a spending cap and checkpoints.",
      ),
    ],
    [
      t("التشغيل", "Operations"),
      t("اختبر الاستعادة وخطة الرجوع.", "Rehearse recovery and rollback."),
    ],
    [
      t("البيانات", "Data"),
      t(
        "طابق البيانات قبل النقل وبعده.",
        "Reconcile data before and after migration.",
      ),
    ],
    [
      t("الامتثال", "Compliance"),
      t(
        "راجع المتطلبات مع مسؤول الامتثال.",
        "Validate obligations with compliance staff.",
      ),
    ],
    [
      t("التغيير", "Change"),
      t("درّب المستخدمين وقِس التبنّي.", "Train users and track adoption."),
    ],
  ] as const;
}
