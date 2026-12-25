const catalog=[
 [
  [
   "Nouri",
   "Enterprise architecture",
   "البنية المؤسسية",
   "What breaks if we retire this system?",
   "ماذا يتعطل إذا أوقفنا هذا النظام؟",
   "Trace a business goal all the way to the code and databases behind it.",
   "تتبّع هدف العمل حتى الشيفرة وقواعد البيانات التي تدعمه.",
   "00bb94",
   "e20e-nouri.vercel.app"
  ],
  [
   "Set the outcome",
   "حدّد الهدف",
   "Cut order processing from two days to four hours.",
   "اختصر معالجة الطلب من يومين إلى أربع ساعات."
  ],
  [
   "Identify the capability",
   "حدّد القدرة",
   "Order fulfilment depends on accurate stock levels.",
   "يعتمد تنفيذ الطلبات على دقة بيانات المخزون."
  ],
  [
   "Record the requirement",
   "سجّل الاحتياج",
   "Reserve available items as soon as payment clears.",
   "احجز الأصناف المتاحة فور تأكيد الدفع."
  ],
  [
   "Link the initiative",
   "اربط المبادرة",
   "The fast delivery initiative funds the warehouse integration project.",
   "تموّل مبادرة التوصيل السريع مشروع ربط المستودع."
  ],
  [
   "Inspect the application",
   "افحص التطبيق",
   "The checkout application calls the reservation component.",
   "يستدعي تطبيق الدفع مكوّن حجز المخزون."
  ],
  [
   "Follow the dependency",
   "تتبّع العلاقة",
   "The reservation function updates the stock database. Test that path before retiring the old system.",
   "تحدّث دالة الحجز قاعدة بيانات المخزون. اختبر هذا المسار قبل إيقاف النظام القديم."
  ]
 ],
 [
  [
   "Mimari",
   "Modeling and diagrams",
   "النمذجة والمخططات",
   "The order arrived. Where is the invoice?",
   "وصل الطلب. أين الفاتورة؟",
   "Draw the handoff between the shop, the warehouse and billing.",
   "ارسم انتقال الطلب بين المتجر والمستودع والفوترة.",
   "30c6db",
   "mimari.e20e.tools"
  ],
  [
   "Choose the process",
   "اختر العملية",
   "Start with the steps between checkout and invoicing.",
   "ابدأ بالخطوات الواقعة بين الدفع وإصدار الفاتورة."
  ],
  [
   "Add a starting event",
   "أضف حدث البداية",
   "The shop confirms an order and assigns an order number.",
   "يؤكد المتجر الطلب ويخصّص له رقمًا."
  ],
  [
   "Place the systems",
   "حدّد الأنظمة",
   "Add the warehouse and billing systems to the canvas.",
   "أضف نظامي المستودع والفوترة إلى المخطط."
  ],
  [
   "Name each connection",
   "سمّ كل علاقة",
   "Label the first arrow with the order number and item list.",
   "اكتب رقم الطلب وقائمة الأصناف على السهم الأول."
  ],
  [
   "Check the missing link",
   "راجع الرابط المفقود",
   "Billing needs a shipment confirmation from the warehouse.",
   "تحتاج الفوترة إلى تأكيد الشحن من المستودع."
  ],
  [
   "Review the model",
   "راجع النموذج",
   "Draw the missing arrow and validate the new flow with both owners.",
   "ارسم السهم المفقود وراجع المسار الجديد مع مسؤولي النظامين."
  ]
 ],
 [
  [
   "Marsadi",
   "Technology radar",
   "رادار التقنيات",
   "Is a promising tool ready for production?",
   "هل التقنية الواعدة جاهزة للتشغيل؟",
   "Compare evidence and risk before moving a technology from trial to adoption.",
   "قارن الأدلة والمخاطر قبل نقل التقنية من التجربة إلى الاعتماد.",
   "9cc65c",
   "marsadi.e20e.tools"
  ],
  [
   "Define a use case",
   "حدّد الاستخدام",
   "A team wants to speed up catalogue searches.",
   "يريد فريق تسريع البحث في دليل المنتجات."
  ],
  [
   "Add the candidate",
   "أضف التقنية",
   "Place the proposed search engine in the assessment ring.",
   "ضع محرك البحث المقترح في نطاق التقييم."
  ],
  [
   "Choose criteria",
   "اختر المعايير",
   "Compare response time, support cost and data protection.",
   "قارن زمن الاستجابة وتكلفة الدعم وحماية البيانات."
  ],
  [
   "Record the trial",
   "سجّل التجربة",
   "The pilot cuts response time from eight seconds to two.",
   "تخفض التجربة زمن الاستجابة من ثماني ثوان إلى ثانيتين."
  ],
  [
   "Review the risk",
   "راجع المخاطر",
   "The team still needs to test recovery after an outage.",
   "لا يزال الفريق بحاجة إلى اختبار التعافي بعد الانقطاع."
  ],
  [
   "Choose a ring",
   "اختر النطاق",
   "Keep the engine in trial until the recovery test passes.",
   "أبق المحرك في نطاق التجربة حتى ينجح اختبار التعافي."
  ]
 ],
 [
  [
   "Marji",
   "Application portfolio",
   "محفظة التطبيقات",
   "How many tools do the same job?",
   "كم تطبيقًا يؤدي المهمة نفسها؟",
   "Find overlapping applications and decide which ones to keep.",
   "اكتشف التطبيقات المتداخلة وحدّد ما يستحق الاستمرار.",
   "24c8af",
   "marji.e20e.tools"
  ],
  [
   "Pick a capability",
   "اختر قدرة",
   "Focus on monthly reporting for the finance team.",
   "ركّز على التقارير الشهرية للفريق المالي."
  ],
  [
   "Build the inventory",
   "احصر التطبيقات",
   "Two reporting tools draw data from the same ledger.",
   "تسحب أداتان للتقارير البيانات من الدفتر نفسه."
  ],
  [
   "Confirm ownership",
   "تأكّد من الملكية",
   "Ask finance and operations who relies on each report.",
   "اسأل فريقي المالية والتشغيل عمّن يعتمد على كل تقرير."
  ],
  [
   "Compare usage",
   "قارن الاستخدام",
   "One tool serves eighty people. The other serves six.",
   "يستخدم ثمانون شخصًا الأداة الأولى وستة أشخاص الثانية."
  ],
  [
   "Check dependencies",
   "تحقّق من التبعيات",
   "The smaller tool also sends an audit report every quarter.",
   "ترسل الأداة الأقل استخدامًا تقرير تدقيق كل ثلاثة أشهر."
  ],
  [
   "Plan consolidation",
   "خطّط للدمج",
   "Migrate the audit report and verify it before retiring the second tool.",
   "انقل تقرير التدقيق وتحقق منه قبل إيقاف الأداة الثانية."
  ]
 ],
 [
  [
   "Mizani",
   "IT financial management",
   "الإدارة المالية للتقنية",
   "Why did cloud spending rise this month?",
   "لماذا ارتفعت مصاريف السحابة هذا الشهر؟",
   "Follow spending from an invoice to the service and the team responsible.",
   "تتبّع الإنفاق من الفاتورة إلى الخدمة والفريق المسؤول.",
   "efb951",
   "e20e-mizani.vercel.app"
  ],
  [
   "Set a baseline",
   "حدّد الميزانية",
   "The team budgets ten thousand riyals for monthly hosting.",
   "خصّص الفريق عشرة آلاف ريال للاستضافة الشهرية."
  ],
  [
   "Enter the actual cost",
   "سجّل التكلفة الفعلية",
   "This month the hosting invoice reaches twelve thousand riyals.",
   "بلغت فاتورة الاستضافة هذا الشهر اثني عشر ألف ريال."
  ],
  [
   "Compare the variance",
   "قارن الفرق",
   "Spending exceeds the budget by twenty percent.",
   "تجاوز الإنفاق الميزانية بنسبة عشرين بالمئة."
  ],
  [
   "Allocate the cost",
   "وزّع التكلفة",
   "Separate production charges from test environments.",
   "افصل مصاريف التشغيل عن بيئات الاختبار."
  ],
  [
   "Find the cause",
   "حدّد السبب",
   "A test environment stayed online for an entire month.",
   "استمرت بيئة اختبار في العمل طوال الشهر."
  ],
  [
   "Agree on an action",
   "اتّفق على إجراء",
   "Schedule shutdown after work and compare the next invoice.",
   "جدول إيقاف البيئة بعد الدوام وقارن الفاتورة التالية."
  ]
 ],
 [
  [
   "Mulhimi",
   "Innovation management",
   "إدارة الابتكار",
   "Which idea deserves a pilot?",
   "أي فكرة تستحق التجربة؟",
   "Turn a proposal into a measurable experiment with an owner and a deadline.",
   "حوّل المقترح إلى تجربة قابلة للقياس لها مسؤول وموعد محدّد.",
   "ff9657",
   "e20e-mulhimi.vercel.app"
  ],
  [
   "Name the challenge",
   "حدّد التحدي",
   "Customers wait three days for a first reply.",
   "ينتظر العملاء ثلاثة أيام للحصول على الرد الأول."
  ],
  [
   "Collect proposals",
   "اجمع المقترحات",
   "One idea routes each request directly to a specialist.",
   "تقترح إحدى الأفكار توجيه كل طلب مباشرة إلى مختص."
  ],
  [
   "Choose a measure",
   "اختر المقياس",
   "Measure the time from submission to a useful reply.",
   "قس الوقت من إرسال الطلب حتى وصول رد مفيد."
  ],
  [
   "Compare effort",
   "قارن الجهد",
   "Test one service before changing every support channel.",
   "اختبر خدمة واحدة قبل تغيير كل قنوات الدعم."
  ],
  [
   "Assign the pilot",
   "أسند التجربة",
   "The service owner runs the trial for two weeks.",
   "ينفذ مسؤول الخدمة التجربة لمدة أسبوعين."
  ],
  [
   "Review the result",
   "راجع النتيجة",
   "If reply time falls below one day, expand the trial.",
   "إذا انخفض زمن الرد إلى أقل من يوم، وسّع التجربة."
  ]
 ],
 [
  [
   "Manhaji",
   "Architecture frameworks",
   "منهجيات البنية المؤسسية",
   "You chose a framework. What comes first?",
   "اخترت المنهجية. ما أول خطوة؟",
   "Turn TOGAF and NORA guidance into clear activities and deliverables.",
   "حوّل إرشادات توجاف ونورا إلى أنشطة ومخرجات واضحة.",
   "97aaff",
   "manhaji.e20e.tools"
  ],
  [
   "Select the framework",
   "اختر الإطار",
   "Use the architecture vision phase as a starting point.",
   "ابدأ بمرحلة تحديد رؤية البنية المؤسسية."
  ],
  [
   "Define the scope",
   "حدّد النطاق",
   "Focus the first workshop on customer onboarding.",
   "خصّص الورشة الأولى لرحلة تسجيل العميل."
  ],
  [
   "List stakeholders",
   "احصر أصحاب المصلحة",
   "Invite the service owner and the data protection lead.",
   "ادع مسؤول الخدمة ومسؤول حماية البيانات."
  ],
  [
   "Capture concerns",
   "سجّل الاهتمامات",
   "The team needs faster registration and clear consent.",
   "يحتاج الفريق إلى تسجيل أسرع وموافقة واضحة."
  ],
  [
   "Choose a deliverable",
   "اختر المخرج",
   "Prepare a vision document with the agreed scope and constraints.",
   "أعد وثيقة للرؤية تتضمن النطاق والقيود المتفق عليها."
  ],
  [
   "Check readiness",
   "راجع الجاهزية",
   "Identify missing approvals before the next workshop.",
   "حدّد الموافقات الناقصة قبل الورشة التالية."
  ]
 ]
]