-- Rasmi (product id archone) draws IT architecture diagrams; the beneficiary
-- texts still described capability and process modelling from ArchONE.
UPDATE public.products
SET beneficiary_details = beneficiary_details || '{
  "audience": {"ar": "معماريو الحلول والبنية التقنية وفرق تقنية المعلومات الذين يرسمون مكوّنات الأنظمة واعتمادياتها ويحتاجون مخططات متسقة فيما بينها.", "en": "Solution and technical architects and IT teams who draw system components and their dependencies and need diagrams that stay consistent with each other."},
  "notFor": {"ar": "من يحتاج أداة رسم حرّ عامة فقط، أو أتمتة تشغيل العمليات (BPM).", "en": "Teams needing only a free-form drawing tool, or process execution automation (BPM)."},
  "prerequisites": {"ar": ["قائمة أولية بالأنظمة ومكوّناتها الرئيسية", "معرفة أساسية برموز ArchiMate أو BPMN", "مالك مسؤول عن النموذج"], "en": ["An initial list of the main systems and their components", "Basic familiarity with ArchiMate or BPMN notation", "An owner responsible for the model"]},
  "integrations": {"ar": ["استيراد ملفات ArchiMate وBPMN", "تصدير المخططات بختم تدقيق"], "en": ["ArchiMate and BPMN file import", "Diagram export with an audit stamp"]},
  "limitations": {"ar": ["كل اقتراح من الذكاء الاصطناعي يحتاج مراجعة بشرية قبل حفظه", "يحتاج معرفة أساسية بالبنية التقنية"], "en": ["Every AI suggestion needs human review before it is saved", "Needs basic technical-architecture knowledge"]},
  "exampleOutput": {"ar": "مخطط بنية تقنية لنظام الطلبات يُظهر مكوّناته واعتمادياتها، وأي تعديل على مكوّن يظهر في كل المخططات التي تعرضه.", "en": "A technical architecture diagram of the order system showing its components and dependencies, where a change to one component shows in every diagram that includes it."}
}'::jsonb,
  updated_at = now()
WHERE id = 'archone'
  AND beneficiary_details -> 'audience' ->> 'en' LIKE 'Enterprise architects and EA offices%';
