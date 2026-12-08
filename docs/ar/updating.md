<div dir="rtl" markdown="1">

# التحديث إلى إصدار جديد

> المرجع هو [الدليل الإنجليزي](../en/updating.md). هذه الصفحة تلخّصه بالعربية، والأوامر فيها مطابقة له حرفاً بحرف.

حين يُنشر إصدار جديد تعرض لوحة الإدارة **«يتوفر إصدار جديد»** مع ما تغيّر وأمر التحديث المناسب لمنصّتك، ويصل المسؤولين بريد واحد بذلك. لترى هذا البريد الآن: **«جرّب بريد الإصدار الجديد»** في قسم البريد والمفاتيح.

التحديث يستبدل شيفرة التطبيق (الصورة) فقط. قاعدة البيانات والملفات المرفوعة والإعدادات والنسخ الاحتياطية تبقى كما هي.

## Docker Compose: أمر واحد

```bash
cd /opt/ea-hub        # the installation folder
sudo ./update.sh      # or: ./update.sh --check  to only see whether an update is available
```

يفعل السكربت بالترتيب:

1. يأخذ نسخة احتياطية (قاعدة البيانات والملفات المرفوعة) ويعرض اسمها.
2. ينقل ملفات التثبيت إلى أحدث إصدار، ويضبط `EA_HUB_IMAGE` على صورة ذلك الإصدار.
3. ينزّل الصورة ويعيد التشغيل، وتطبّق خدمة `migrate` تحديثات قاعدة البيانات.
4. ينتظر حتى يعمل الموقع سليماً. إن لم يعمل، يشغّل الإصدار السابق من جديد ويطبع أوامر استعادة النسخة الاحتياطية.

لا يتغيّر ملف `.env` ولا الملفات المرفوعة ولا النسخ الاحتياطية. خيارات أخرى:

- `--version v1.4.1`: إصدار محدد.
- `--yes`: دون أسئلة.
- `--auto weekly` (أو `daily`): تحديث تلقائي أسبوعي أو يومي، و`--auto off` لإيقافه.

**عدة مواقع على خادم واحد:** يُحدَّث كل موقع وحده بالخطوات نفسها: `selfhost/scripts/instances.sh update <name>` (انظر [multiple-sites.md](../en/multiple-sites.md#updating)).

### زر «حدّث الآن» في لوحة الإدارة

ليحدّث المسؤولون من اللوحة بدل سطر الأوامر، فعّله مرة واحدة على الخادم:

```bash
cd /opt/ea-hub && sudo ./update.sh --panel on      # off again: sudo ./update.sh --panel off
```

بعدها يظهر زر **«حدّث الآن»** مع كل إصدار جديد:

- التطبيق نفسه لا يصل إلى Docker أبداً: الزر يسجّل الطلب فقط.
- مهمة cron على الخادم تفحص كل دقيقة، وتنفّذ التحديث نفسه الذي ينفّذه `./update.sh --yes`: نسخة احتياطية، ثم الإصدار الجديد، ثم إعادة التشغيل، والعودة إلى الإصدار السابق إن لم يعمل الجديد.
- تتابع اللوحة التحديث وتعرض نتيجته، ثم تُعيد التحميل على الإصدار الجديد. يُثبَّت دائماً أحدث إصدار.
- لا يجري إلا تحديث واحد في الوقت نفسه، سواء بدأ يدوياً أو بـ `--auto` أو من اللوحة.
- يُلغى الطلب إن لم يلتقطه الخادم خلال 15 دقيقة.
- حين ينتهي التحديث أو يفشل يصل المسؤولين بريد بالنتيجة (إن كان البريد مضبوطاً). السجل في `/var/log/ea-hub-update.log`.

**تثبيتات أقدم من v1.4.1** (لا يوجد فيها `update.sh`): نزّله مرة وشغّله على مجلد التثبيت:

```bash
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/update.sh -o /tmp/update.sh
sudo EA_HUB_DIR=/opt/ea-hub bash /tmp/update.sh
```

### إصدار الصورة

يكتب معالج الإعداد في `.env` صورة الإصدار الذي ثبّته، مثل `EA_HUB_IMAGE=ghcr.io/e20e-tools/ea-hub-selfhost:1.4.1`، فتطابق الصورة ملفات التثبيت دائماً، ويغيّرها `update.sh` مع كل تحديث. صورة من سجلّك الخاص لا يغيّرها أيّ منهما.

## Helm (Kubernetes وRancher وOpenShift)

```bash
helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version <version> -n ea-hub --reset-then-reuse-values
```

أو من نسخة من هذا المستودع:

```bash
git fetch --tags -q && git checkout "$(git describe --tags --abbrev=0 origin/main)"
helm upgrade ea-hub ./deploy/helm/ea-hub -n ea-hub --reset-then-reuse-values
```

استخدم `--reset-then-reuse-values` (Helm 3.14 أو أحدث) لا `--reuse-values`: يحتفظ بإعداداتك ويضيف القيم الافتراضية لأي إعداد جديد في الإصدار الجديد.

- يجب أن تجهز الـ pods الجديدة قبل توقّف القديمة، فلا ينقطع الموقع مع نسختين (replicas) أو أكثر.
- للعودة إلى الإصدار السابق: `helm rollback ea-hub`.
- مع GitOps (Argo CD أو Flux أو Rancher Fleet): غيّر إصدار الـ chart في Git.

### زر «حدّث الآن» مع Helm

معطّل افتراضياً. لتفعيله:

```bash
helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version <installed version> -n ea-hub \
  --reset-then-reuse-values --set selfUpdate.enabled=true
```

بعدها يظهر الزر كما في Docker Compose:

- التطبيق لا يصل إلى Kubernetes: الزر يسجّل الطلب فقط.
- مهمة CronJob باسم `ea-hub-updater` تفحص كل دقيقة في pod خاص بها، وتنفّذ `helm upgrade` إلى أحدث chart مع `--reset-then-reuse-values --atomic`.
- النسخة الاحتياطية قبل التحديث وتحديثات قاعدة البيانات تجري كما في التحديث اليدوي، ويعيد Helm الإصدار السابق إن لم يجهز الجديد.
- تعرض اللوحة النتيجة، ويصل المسؤولين بريد بها.
- السجل: `kubectl -n ea-hub logs job/<newest ea-hub-updater-… job>` و`helm history ea-hub -n ea-hub`.

قبل التفعيل:

- **صلاحياته واسعة:** حساب الخدمة (ServiceAccount) للمحدِّث يستطيع تغيير كل شيء في مساحة الأسماء (namespace) الخاصة بالإصدار، ولا شيء خارجها. أبقِ EA-Hub في مساحة أسماء خاصة به.
- **لا يصلح مع GitOps أو الـ operator:** سيعيد Argo CD أو Flux أو Fleet أو operator الخاص بـ OpenShift الإصدار القديم. حدّث من خلالها بدلاً من الزر.
- **العناقيد المعزولة عن الإنترنت:** اضبط `selfUpdate.repository` على نسختك من مستودع الـ chart، وانسخ صورة `selfUpdate.helmImage` (`alpine/helm`) إلى سجلّك.
- يثبّت دائماً أحدث إصدار، حتى لو كان إصداراً رئيسياً جديداً: اقرأ ملاحظات الإصدار قبل الضغط على الزر.

## الخدمات السحابية (AWS ECS وAzure Container Apps وGoogle Cloud Run)

غيّر وسم (tag) الصورة إلى الإصدار الجديد في القالب أو بأمر المنصّة (انظر دليل كل منصّة). تنشر المنصّة الإصدار الجديد، ويطبّق `MIGRATE_ON_START=true` تحديثات قاعدة البيانات.

## نسخة احتياطية تلقائية قبل كل تحديث

تؤخذ نسخة احتياطية قبل تطبيق تحديثات قاعدة البيانات، فيمكن الرجوع دائماً عن تحديث فاشل:

- **Docker Compose:** مع كل `docker compose up` تحفظ خدمة `backup-before-migrate` نسخة في `./backups` قبل تشغيل `migrate`. لإيقافها: `BACKUP_BEFORE_MIGRATE=0` في `.env`.
- **Helm:** مع كل `helm upgrade` تأخذ مهمة `ea-hub-backup-before-upgrade` نسخة قبل التحديث. لإيقافها: `backup.beforeUpgrade=false`.

## الترقية إلى إصدار رئيسي جديد من PostgreSQL

- **Docker Compose:** شغّل `selfhost/scripts/pg-major-upgrade.sh 17`. يأخذ نسخة احتياطية، ويُبقي قرص البيانات القديم كما هو، ويشغّل الإصدار الجديد على قرص فارغ، ويستعيد البيانات، ويطبع أوامر الرجوع.
- **Helm مع قاعدة البيانات المرفقة:** خذ نسخة احتياطية، وثبّت الإصدار الجديد على قرص **جديد**، واستعد البيانات بـ `backup.sh restore`. لا تغيّر الإصدار الرئيسي على قرص بيانات موجود أبداً.
- **CloudNativePG:** اتبع طريقة الـ operator للترقية الرئيسية (استيراد البيانات إلى Cluster جديد).

**للرجوع عن تحديث فاشل:**

1. أعد الصورة إلى وسمها السابق (`EA_HUB_IMAGE` في `.env`، أو `helm rollback ea-hub`).
2. استعد أحدث نسخة احتياطية كما في [النسخ الاحتياطي والاستعادة](backup.md): `backup.sh list` ثم `backup.sh restore <backup-name>`.

> قسم «لمشرفي هذا المستودع» (المزامنة مع المشروع الأصلي وإصدار النسخ) موجود في [الدليل الإنجليزي](../en/updating.md#for-maintainers-of-this-repository-following-the-original-project) فقط.

</div>
