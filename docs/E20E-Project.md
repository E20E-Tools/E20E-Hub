# مُحاكي المؤسسة الرقمية 7.0 | MUHAKI

افتح MUHAKI.html في Chrome أو Edge. استخدم زر اللغة أعلى الصفحة لتبديل اللغة.
ابدأ بقالب قطاعي أو افتح أحد ملفات Sample من شاشة تبادل المشاريع. جميع الأمثلة افتراضية.
لبياناتك الفعلية افتح مساحة التحليل واستورد ملف Excel ثم راجع التكاليف والفترات والعملة والاعتماديات قبل اعتماد أي نتيجة.
جرّب تغيير هدف التوفير وقيود الميزانية، ثم اختبر أثر تعطل أحد التطبيقات. راجع الفروق بين الوضع الحالي والمستهدف في المصمم.
اختر نمط التقرير ثم راجع معاينة الطباعة على ورق A4. اختر الحفظ بصيغة PDF وأوقف رؤوس وتذييلات المتصفح.
احتفظ بنسخة من المشروع قبل إغلاق الصفحة أو استبدال البيانات.

## البيانات والحدود

ملف المشروع غير مشفر ويتضمن بيانات الدراسة الأصلية ومحاضر الاجتماعات حتى عند إخفاء الأسماء في التقرير. لا تشارك الملف مع غير المصرح لهم. راجع أي نص حر قبل مشاركة المخرجات.
تستند التقديرات إلى المدخلات والافتراضات. يقارن التخطيط العكسي مجموعات مرتبة من التطبيقات المؤهلة، وقد توجد بدائل أخرى أفضل.
يعتمد عرض الطبقات على إسقاط هندسي تفاعلي، ويختصر الرسم عدد العناصر الظاهرة حفاظًا على الوضوح.

## Project interchange v1

Open MUHAKI.html locally, switch to English and import a Sample file via Project exchange. Inputs are fictional. Use the analysis workspace to import an Excel portfolio. Check currency, cost periods and links. Use A4 with browser headers and footers off for PDF.
Export a backup before leaving. Project files contain unmasked, unencrypted study data and minutes. Share only with authorised recipients. Check free text before circulating any report.
A .e20e file is UTF-8 JSON. The required envelope is format = "E20E Project", version = 1 and study validated by studySchema in src/lib/lab-study.ts. The exporter adds producer and products as descriptive metadata. Validate before replacing the current study. Reject unknown versions. Other products need their own importers. No automatic synchronisation.
Estimates depend on assumptions. Ranked candidate plans are illustrative and do not guarantee a global optimum.
