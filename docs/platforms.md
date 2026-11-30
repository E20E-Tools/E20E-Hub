# أين تشغّل EA-Hub؟ ما يُسأل عنه وما يلزم في كل حالة

لكل طريقة تشغيل أسئلتها ومتطلباتها. بعضها يدير العنوان وشهادة HTTPS والنسخ الاحتياطي بنفسه، فلا تحتاج إلى إعدادها في التطبيق. لوحة الإدارة تعرف أين تعمل (`EA_HUB_PLATFORM`) وتعرض ما يناسب كل حالة فقط.

| | خادمك (Docker Compose) | Kubernetes / Rancher | OpenShift | خدمات الحاويات السحابية (Cloud Run، ECS، Container Apps) |
|---|---|---|---|---|
| **تجهيز مسبق** | `prepare-server.sh`: Docker وcron وعميل NFS والجدار الناري وتحديثات الأمان وفحوص HTTPS | عنقود جاهز، وIngress Controller، وcert-manager لشهادات HTTPS | عنقود OpenShift (Routes جاهزة) | حساب لدى المزوّد، وقاعدة بيانات مُدارة (Cloud SQL، RDS، Azure PostgreSQL) |
| **أين تُطرح الأسئلة** | معالج `setup.sh`: العنوان، وبريد المدير وكلمة مروره، وكلمة مرور القاعدة | نموذج Rancher (`questions.yaml`) أو `helm install --set …` | نموذج OperatorHub أو Helm | معاملات القالب: CloudFormation، أو Azure (ARM/Bicep)، أو Terraform |
| **العنوان وHTTPS** | تلقائي من البداية (عنوان مؤقت `…sslip.io`)، ويتغيّر من لوحة الإدارة | `appUrl` و`ingress.host` وشهادة cert-manager | `appUrl` والـ Route | نطاق المزوّد وشهادته المُدارة |
| **النسخ الاحتياطي** | يومي، واختبار استعادة أسبوعي، ومن لوحة الإدارة: نسخة الآن، واستعادة، ورفع، وتنزيل، ونسخ خارج الخادم (S3 أو SFTP أو SMB أو WebDAV أو NFS) | CronJob يومي واختبار استعادة أسبوعي (القائمة والنتائج في اللوحة)، والنسخ الخارجي `backup.offsite` | مثل Kubernetes | النسخ التلقائي لقاعدة البيانات المُدارة لدى المزوّد |
| **التحديث** | `./update.sh` (اختياري: `--auto weekly`) | `helm upgrade` | الموافقة على التحديث في OperatorHub، أو `helm upgrade` | صورة جديدة في الخدمة (المعامل `ImageUri` أو `image`) |
| **ما تعرضه لوحة الإدارة** | كل الأقسام | النسخ ونتائج الاختبار، وملاحظة بأن العنوان وHTTPS من الـ Ingress | مثل Kubernetes، والعنوان من الـ Route | ملاحظة بأن العنوان والشهادة والنسخ لدى المزوّد |

في كل الحالات تُضبط من لوحة الإدارة: البريد (SMTP)، والمفاتيح الاختيارية، والتنبيهات بالبريد، وإشعار الإصدار الجديد (بأمر التحديث المناسب للمنصة).

أدلة التفصيل: [Docker](install-docker.md) · [Kubernetes](en/deploy-kubernetes.md) · [Rancher](rancher.md) · [OpenShift](openshift.md) · [السحابة](../deploy/cloud/README.md)
