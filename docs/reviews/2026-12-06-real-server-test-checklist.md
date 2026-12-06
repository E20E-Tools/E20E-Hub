# قائمة اختبار EA-Hub على خوادم حقيقية (للإصدار 1.6.21)

ملاحظات عمل داخلية، وليست جزءاً من دليل النشر. لكل خطوة: ما تفعله، ثم النتيجة المتوقعة.
علِّم ✅ أو ❌ واكتب ما رأيته. رمز الإعداد يظهر هنا مُقنّعاً فقط (`XXXX-XXXX-XXXX-XXXX`).

## ما تحتاجه

- خادم Ubuntu 24.04 (2 معالج، 4 GB ذاكرة على الأقل) باسم نطاق يشير إليه، للاختبارات 1 إلى 4.
- خادم Ubuntu ثانٍ نظيف لاختبار الترقية (الاختبار 2)، أو الأول بعد إزالة EA-Hub.
- عنقود Kubernetes بعقدة واحدة (k3s يكفي) للاختبارات 5 إلى 7، وحساب Cloudflare فيه نطاق للاختبار 6.
- هاتف على شبكة الجوال (عنوان مختلف عن حاسوبك) للاختبار 4.
- اختياري: Windows مع Docker Desktop للاختبار 8.

## 1. تثبيت جديد بـ Docker Compose

```bash
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | sudo bash
```

- [ ] ينتهي التثبيت برابط `https://<النطاق>/setup` ورمز إعداد بالشكل `XXXX-XXXX-XXXX-XXXX`.
- [ ] شهادة HTTPS صالحة في المتصفح (لا تحذير).
- [ ] `/setup` بالرمز ينشئ حساب المدير، ثم يحوّل `/setup` إلى `/admin` إلى الأبد.
- [ ] رمز خاطئ: «The setup code is not right». بعد 10 محاولات خاطئة من الجهاز نفسه: «Too many attempts».
- [ ] إذا ضاع الرمز: `cd /opt/ea-hub && docker compose exec app node selfhost/scripts/setup-code.mjs` يطبعه (ولا يظهر في السجلات: `docker compose logs app | grep -c XXXX` تعطي 0 بالرمز الحقيقي).
- [ ] **(جديد في 1.6.20)** المثبّت يطبع «"Update now" in the admin panel: on»، و`ls /etc/cron.d/ea-hub-panel-update` موجود.
- [ ] **(جديد في 1.6.20)** لوحة الإدارة ← صحة التطبيق: مربّع «ما بقي لإعداده» يعرض البريد والعنوان والنسخ خارج الخادم والتشفير، والتحديث مُعلَّم كتمّ. «اذهب إليه» ينقل إلى الحقل الصحيح، وكل خطوة تكتمل تُشطب، ويختفي المربع حين تكتمل كلها.
- [ ] **(جديد في 1.6.20)** «نزّل ملف التشخيص (للدعم الفني)» ينزّل ملف JSON. ابحث فيه عن كلمة مرور المدير وعن أي قيمة من `.env`: يجب ألا تظهر.
- [ ] **(جديد في 1.6.20)** `cd /opt/ea-hub && sudo ./selfhost/scripts/diagnostics.sh` يكتب `ea-hub-diagnostics-*.txt`. `sudo grep -c "$(sudo grep ^POSTGRES_PASSWORD= .env | cut -d= -f2- | tr -d "'")" ea-hub-diagnostics-*.txt` تعطي 0.

## 2. ترقية من 1.6.16 (النسخ الاحتياطية القديمة)

على خادم نظيف:

```bash
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | sudo bash -s -- --version 1.6.16
cd /opt/ea-hub && sudo docker compose exec -T backup sh /backup/backup.sh now
ls -l backups/   # النسخة القديمة: قابلة للقراءة من الجميع (755 / 644)
sudo ./update.sh
```

- [ ] `update.sh` يأخذ نسخة احتياطية أولاً، ثم يحدّث، ثم الموقع سليم (`docker compose ps` كلها healthy).
- [ ] بعد أول نسخة احتياطية جديدة: `sudo stat -c '%a %n' backups/* backups/*/database.dump` تعطي `750` للمجلدات و`640` للملفات، **ومنها النسخ القديمة**.
- [ ] `sudo -u nobody ls backups/` يُرفض (Permission denied).
- [ ] لوحة الإدارة ← النسخ الاحتياطية: كل النسخ ظاهرة، وتنزيل واحدة يعمل.
- [ ] البيانات (حساب المدير، أي محتوى أضفته قبل الترقية) باقية.

## 3. النسخ الاحتياطي والاستعادة من لوحة الإدارة

- [ ] «Back up now» ينجح، ويظهر في القائمة.
- [ ] «Restore test» على النسخة: نتيجة ناجحة بعدد الجداول والمنتجات والحسابات.
- [ ] نزّل نسخة، ثم ارفعها من «Import» (مع كلمة المرور): تظهر باسم جديد.
- [ ] «Restore» لتلك النسخة: صفحة الصيانة أثناءها، ثم الموقع يعود، والبيانات كما كانت عند أخذها، وسجل نشاط المدير يحوي `server.restore`.
- [ ] إعدادات اللوحة (العنوان، البريد) لم تتغير بعد الاستعادة.
- [ ] **(جديد في 1.6.19)** النسخة المرفوعة تُستعاد كصفوف بيانات فقط: البيانات كما كانت، والموقع يعمل، و«Restore test» عليها ناجح.
- [ ] **(جديد في 1.6.19)** ارفع نسخة من إصدار أقدم (مثلاً من خادم الاختبار 2 قبل الترقية): إن تغيّرت الجداول بين الإصدارين تُرفض الاستعادة برسالة «the uploaded backup was not restored, nothing changed» وتبقى البيانات كما هي (متوقع)، وإن لم تتغير فتنجح. المهم: لا توجد حالة وسط تتغير فيها بعض البيانات فقط.
- [ ] **(جديد في 1.6.21)** لاستعادة تلك النسخة الأقدم عمداً، وفقط إن كنت تثق بمصدرها: `docker compose exec backup sh /backup/backup.sh restore-upload <اسمها>`. يعرض تحذيراً ويطلب كتابة اسم النسخة، ثم يأخذ نسخة من البيانات الحالية ويستعيدها كاملة، ويطلب `docker compose up -d`. بعده الموقع يعمل والبيانات كما في النسخة. كتابة اسم خاطئ: «not restored» ولا يتغير شيء.

## 3ب. بريد الإصدار الجديد ونسخ خارج الخادم

- [ ] **(جديد في 1.6.21)** بعد ضبط البريد: «البريد والمفاتيح» ← **«جرّب بريد الإصدار الجديد»**. يصل بريد عنوانه يبدأ بـ «[Test / تجربة] EA-Hub 1.6.21 is available» وفيه «What changed / ما الجديد» بقائمة التغييرات وأمر التحديث.
- [ ] **(جديد في 1.6.21)** في «نسخ احتياطية خارج الخادم» اختر وجهة ثم اكتب 7 في «احذف النسخ هناك بعد (أيام)» واحفظ ثم «انسخ الآن». في الوجهة ضع مسبقاً 4 مجلدات قديمة باسم مثل `2020-01-01_0100` (فيها أي ملف) ومعها ملف آخر لا علاقة له. المتوقع: الرسالة تقول «حُذفت من هناك (قديمة)» وتُحذف المجلدات القديمة إلا ما يُكمل أحدث 3 نسخ، ويبقى الملف الآخر كما هو.

## 4. حدود تسجيل الدخول (جديدة في 1.6.18)

- [ ] من الهاتف (شبكة الجوال): 11 كلمة مرور خاطئة لبريد المدير ← «Too many sign-in attempts».
- [ ] فوراً من حاسوبك (عنوان آخر): المدير يدخل بكلمة المرور الصحيحة. **هذا هو الإصلاح**: الغريب لا يستطيع قفل حساب المدير.
- [ ] بعد 15 دقيقة يستطيع الهاتف المحاولة من جديد.

## 5. Kubernetes: تثبيت والتخزين

على عنقود بلا StorageClass افتراضية (مثلاً k3s مثبت بـ `--disable local-storage`):

```bash
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | bash -s -- --target kubernetes
```

- [ ] المثبّت يقول إنه لا توجد StorageClass ويعرض تثبيت local-path-provisioner. وافق.
- [ ] يُنزَّل ملف local-path ويُتحقق من بصمته (لا رسالة «does not match its checksum»)، ثم `kubectl get storageclass` تُظهر `local-path (default)`.
- [ ] كل الـ pods تعمل: `kubectl -n ea-hub get pods`.
- [ ] **(جديد في 1.6.21)** لوحة الإدارة ← صحة التطبيق ← «ما بقي لإعداده»: البريد، والنسخ الاحتياطي اليومي (مُعلَّم كتمّ)، والنسخ خارج المجموعة، والتشفير، والتحديث من اللوحة، ومع كل خطوة أمر Helm الذي يتمّها.
- [ ] رمز الإعداد: `kubectl -n ea-hub exec deploy/ea-hub -c app -- node selfhost/scripts/setup-code.mjs`، ثم `/setup` كما في 1.
- [ ] نسخة احتياطية: `kubectl -n ea-hub create job --from=cronjob/ea-hub-backup backup-now` ثم `kubectl -n ea-hub logs job/backup-now -f` تنتهي بـ `saved`. (منذ 1.6.17 تعمل بلا root: إن فشلت بـ Permission denied فاكتب ذلك، فهذه نقطة لم تُجرَّب على local-path حقيقي.)
- [ ] `helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub -n ea-hub --reuse-values` من 1.6.16 إلى الأحدث (إن ثبّتّ 1.6.16 أولاً بـ `--version 1.6.16`): النسخ القديمة التي أخذها root تبقى قابلة للحذف عند انتهاء مدتها، والنسخة الجديدة تنجح.

## 6. نفق Cloudflare المُسمّى (جديد في 1.6.17)

أنشئ نفقاً في Cloudflare Zero Trust، ووجّه اسم المضيف إلى `http://ea-hub:80`، وانسخ الـ token (لا تلصقه في أي مكان آخر):

```bash
helm upgrade --install ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub -n ea-hub --create-namespace \
  --set appUrl=https://hub.<نطاقك> --set tunnel.token='<الرمز>'
```

- [ ] pod باسم `ea-hub-tunnel` يعمل، وسجله يقول «Registered tunnel connection».
- [ ] `https://hub.<نطاقك>` يفتح الموقع بشهادة Cloudflare.
- [ ] `helm get values ea-hub -n ea-hub` يُظهر الـ token: هذا متوقع (Helm يحفظ القيم). البديل الأنظف: `tunnel.named=true` مع Secret تديره أنت.
- [ ] كرّر الاختبار 4 عبر النفق: إذا قُفل الهاتف وحده ودخل الحاسوب، فالتطبيق يرى عنوان الزائر الحقيقي عبر النفق. إذا قُفل الاثنان، فكل الزوار يظهرون بعنوان واحد: اكتب ذلك.

## 7. Rancher (اختياري)

- [ ] Apps ← Charts ← EA-Hub: نموذج الأسئلة يظهر، وخيار «storageCheck» مفعّل.
- [ ] على عنقود بلا StorageClass افتراضية: التثبيت يتوقف برسالة واضحة بدلاً من pods عالقة في Pending.

## 8. Windows (اختياري)

```powershell
irm https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.ps1 | iex
```

- [ ] ينزّل `ea-hub-selfhost-1.6.21.zip` ويتحقق من بصمته (لا رسالة checksum)، ثم يعمل الموقع على `http://localhost`.
- [ ] تشغيله مرة ثانية: «Already on 1.6.21».

## 9. الإزالة

- [ ] Compose: `curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | sudo bash -s -- --uninstall` يُبقي البيانات، و`--uninstall --purge` يحذفها بعد نسخ النسخ الاحتياطية إلى مجلد جانبي.
- [ ] Kubernetes: `helm uninstall ea-hub -n ea-hub`، ثم `kubectl -n ea-hub get pvc`: الأقراص باقية (`helm.sh/resource-policy: keep`)، فتثبيت جديد بالاسم نفسه يجد البيانات.

## ما يُسجَّل لكل خطأ

اسم الاختبار، والأمر، وآخر 50 سطراً من: `docker compose logs --tail 50 <الخدمة>` أو `kubectl -n ea-hub logs <pod> --all-containers --tail 50`. لا تنسخ ملف `.env` ولا أي رمز أو كلمة مرور.
