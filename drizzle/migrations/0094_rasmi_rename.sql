-- ArchONE is now Rasmi, a model-based IT architecture diagrams tool at rasmi.e20e.tools.
-- The product id stays 'archone': requests, links (/product/archone, /try/archone) and saved
-- work cards use it. Each update only touches the old wording, so an admin's own edits stay.
UPDATE public.products SET
  name='Rasmi',
  url='https://rasmi.e20e.tools/',
  label='مخططات البنية',
  label_en='Architecture Diagrams',
  description='مخططات البنية التقنية من نموذج واحد مشترك للمكوّنات والاعتماديات.',
  description_en='IT architecture diagrams drawn from one shared model of components and dependencies.',
  overview='Rasmi يحفظ مكوّنات بنيتك التقنية واعتمادياتها مرة واحدة، وكل مخطط عرضٌ لهذا النموذج، فيبقى أي تغيير متسقًا في كل المخططات. ويقترح الذكاء الاصطناعي نموذجًا أوليًا من وصف أو صورة، ويراجع شخصٌ كل اقتراح قبل حفظه.',
  overview_en='Rasmi stores your architecture''s components and dependencies once, and every diagram is a view of that model, so a change stays consistent across all diagrams. AI can draft a model from a description or a picture, and a person reviews every suggestion before it is saved.',
  features=ARRAY['نموذج واحد للمكوّنات والاعتماديات، وكل مخطط عرضٌ له','مسودة نموذج بالذكاء الاصطناعي من وصف أو صورة، بمراجعة بشرية قبل الحفظ','رموز ArchiMate وBPMN واستيراد الملفات','تحليل الأثر والاعتماديات بين المكوّنات','مساحات عمل مشتركة بالأدوار وتحرير مشترك','سجل تدقيق وتصدير مختوم للمخططات'],
  features_en=ARRAY['One model of components and dependencies; every diagram is a view of it','AI drafts a model from a description or a picture, reviewed by a person before saving','ArchiMate and BPMN notations, plus file import','Impact and dependency analysis across components','Shared workspaces with roles and shared editing','Audit log and stamped diagram exports'],
  image_alt='صورة Rasmi',
  image_alt_en='Rasmi',
  keywords='مخططات البنية التقنية مكونات اعتماديات architecture diagrams ArchiMate BPMN Rasmi ArchONE',
  updated_at=now()
WHERE id='archone' AND name='ArchONE';
--> statement-breakpoint
UPDATE public.archy_cases SET question='هل Rasmi متاح الآن؟' WHERE question='هل ArchONE متاح الآن؟';
