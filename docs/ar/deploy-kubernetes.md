<div dir="rtl" markdown="1">

# تشغيل E20E-Hub على Kubernetes

> المرجع هو [الدليل الإنجليزي](../en/deploy-kubernetes.md)، وفيه كل الإعدادات والحالات الخاصة (قاعدة بيانات خارجية، الملفات في S3، عدة نسخ، CloudNativePG، المراقبة). هذه الصفحة تلخّص الطريق الأساسي بالعربية، والأوامر فيها مطابقة له حرفاً بحرف. لـ Rancher وOpenShift انظر أيضاً [deploy-rancher.md](../en/deploy-rancher.md) و[deploy-openshift.md](../en/deploy-openshift.md).

## ما الذي يُثبَّت

| المورد | عمله |
|---|---|
| **Deployment `ea-hub`** | تطبيق الويب (المنفذ 3000). حاوية تمهيدية (init container) تجهّز قاعدة البيانات عند كل تشغيل، وتكرارها آمن. |
| **Service و Ingress `ea-hub`** | العنوان الداخلي للتطبيق، والوصول من الخارج باسم نطاقك مع HTTPS (اختياري). |
| **StatefulSet `ea-hub-postgres`** | PostgreSQL على قرص دائم خاص به. يمكن استبدالها بقاعدة بيانات خارجية. |
| **Secret `ea-hub`** | كلمات المرور والمفاتيح. يولّدها Helm ويحتفظ بها عند كل تحديث. |
| **PVC `ea-hub-storage` و`ea-hub-backups`** | الملفات المرفوعة، والنسخ الاحتياطية اليومية. |
| **CronJobs** | النشرة البريدية، والتنظيف اليومي، وفهرسة البحث، ولقطة شهرية، والنسخ الاحتياطي (01:00 UTC). |

لا يحتاج E20E-Hub إلى أي خدمة خارجية: كل شيء داخل العنقود.

## المتطلبات

| | الحد الأدنى | المُستحسن |
|---|---|---|
| المعالج | 2 vCPU | 4 vCPU |
| الذاكرة | 4 GB | 8 GB |
| أقراص الـ volumes | 35 GB (5 للملفات، 10 للقاعدة، 20 للنسخ) | 60 GB أو أكثر على SSD |

- **Kubernetes 1.27 أو أحدث**، و`kubectl`، و**Helm 3.8+** أو 4.x.
- **StorageClass افتراضية** (`kubectl get storageclass` يُظهر سطراً ينتهي بـ `(default)`).
- **Ingress controller** (Traefik أو ingress-nginx) و**cert-manager**: فقط إن أردت الوصول باسم نطاق مع HTTPS.

**لا يوجد عنقود بعد؟** على خادم واحد (Ubuntu 22.04/24.04) يعطيك k3s كل ما سبق بأمر واحد:

```bash
curl -sfL https://get.k3s.io | sh -
mkdir -p ~/.kube && sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config && sudo chown $USER ~/.kube/config
kubectl get nodes        # STATUS should be Ready
```

## الخطوة 1: افحص الأدوات والعنقود

```bash
kubectl version            # Server Version: v1.27 or newer
helm version               # v3.8+ or v4.x   (Path A only)
kubectl get nodes          # every node shows STATUS = Ready
kubectl get storageclass   # one line ends with "(default)"
```

## الخطوة 2: النطاق وHTTPS (اختياري)

1. اعرف العنوان الخارجي لـ ingress controller:
   ```bash
   kubectl get svc -A | grep -Ei 'ingress|traefik'
   # look at the EXTERNAL-IP column (on k3s: the server's own IP)
   ```
2. أضف لدى مزوّد DNS سجلاً من نوع **A**: `hub.example.com → <ذلك العنوان>`.
3. للشهادات التلقائية ثبّت cert-manager وجهة إصدار Let's Encrypt مرة واحدة للعنقود (الأوامر في [الدليل الإنجليزي، الخطوة 4](../en/deploy-kubernetes.md#step-4--domain-name-and-https-optional)).

**بلا نطاق؟** اترك `appUrl` فارغاً: ينشر نفق Cloudflare سريع الموقع على رابط عشوائي `https://<words>.trycloudflare.com` دون ingress ولا DNS. هذا للتجربة فقط: أي شخص معه الرابط يفتح الموقع، والرابط يتغيّر حين يُعاد تشغيل pod النفق.

**عنوان ثابت على نطاقك دون فتح منافذ:** نفق Cloudflare مسمّى (named tunnel). الخطوات في الدليل الإنجليزي، والأمر:

```bash
helm upgrade --install ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub -n ea-hub --create-namespace \
  --set appUrl=https://hub.example.com --set tunnel.token='<the token>'
```

## الخطوة 3: التثبيت بـ Helm

**أسرع طريق، دون تنزيل المستودع:**

```bash
helm install ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub -n ea-hub --create-namespace \
  --set appUrl=https://hub.example.com --set ingress.enabled=true --set ingress.host=hub.example.com
```

**أو بملف إعدادات.** أنشئ `my-values.yaml` **خارج المستودع** (فيه أسرار)، واحذف ما لا تحتاجه:

```yaml
# my-values.yaml
appUrl: https://hub.example.com          # exactly what people type in the browser

ingress:
  enabled: true
  className: traefik                     # nginx for ingress-nginx; "" = cluster default
  host: hub.example.com
  tls: true
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt   # remove if you have no cert-manager

# Optional — delete what you do not use
smtp:
  host: smtp.example.com
  port: 587
  user: mailer@example.com
  password: <smtp-password>
  from: "E20E-Hub <mailer@example.com>"
```

لا تحتاج إلى اختراع كلمات مرور لقاعدة البيانات أو مفاتيح تشفير: يولّدها الـ chart عند أول تثبيت ويحتفظ بها. ثم:

```bash
helm upgrade --install ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub \
  --namespace ea-hub --create-namespace -f my-values.yaml
```

> **اختصار:** `./setup.sh --helm` (لينكس/ماك) أو `.\setup.ps1 -Helm` (ويندوز) يسألك هذه الأسئلة ويكتب الملف بنفسه.

بدلاً من Helm يمكن استخدام ملف YAML العادي `deploy/kubernetes/ea-hub.yaml` (المسار B في الدليل الإنجليزي)، لكن Helm أسهل ويولّد الأسرار بنفسه.

## الخطوة 4: انتظر حتى يجهز

```bash
kubectl -n ea-hub rollout status deploy/ea-hub --timeout=10m
kubectl -n ea-hub get pods
```

ما دام الـ pod يُظهر `Init:0/1` فقاعدة البيانات قيد التجهيز (1 إلى 3 دقائق في أول تشغيل). لمتابعتها:

```bash
kubectl -n ea-hub logs deploy/ea-hub -c migrate -f
```

## الخطوة 5: افتح الموقع وأنشئ حساب المسؤول

- **مع نطاق:** افتح `https://hub.example.com`.
- **دون نطاق:** `kubectl -n ea-hub port-forward svc/ea-hub 8080:80`، ثم افتح `http://localhost:8080`.

في نهاية التثبيت يطبع Helm **رمز إعداد** يُستخدم مرة واحدة (بالشكل `XXXX-XXXX-XXXX-XXXX`). افتح `/setup` وأدخل الرمز وبريدك وكلمة مرور لإنشاء أول مسؤول. لقراءة الرمز مرة أخرى:

```bash
kubectl -n ea-hub exec deploy/ea-hub -c app -- node selfhost/scripts/setup-code.mjs
```

بعد إنشاء الحساب تُغلق صفحة `/setup` نهائياً.

## أول ما تفعله بعد الدخول

1. **الإعدادات ← عام:** اسم الموقع والشعار وبيانات التواصل.
2. احفظ نسخة من الـ Secret في مكان آمن. دون `app-encryption-key` لا تُقرأ المفاتيح المحفوظة والجلسات بعد الاستعادة:
   ```bash
   kubectl -n ea-hub get secret ea-hub -o yaml > ea-hub-secret-backup.yaml   # store it somewhere safe
   ```
3. **الإعدادات ← صحة التطبيق ← ما بقي للإعداد:** تعرض ما بقي، ولكل بند أمر Helm الذي يفعّله: البريد، والنسخ اليومية (`backup.enabled`)، والنسخ خارج العنقود (`backup.offsite`)، وتشفير النسخ (`backup.encryption.publicKey`)، وزر «حدّث الآن» (`selfUpdate.enabled`).

## التشغيل اليومي

- **التحديث:** انظر [التحديث إلى إصدار جديد](updating.md).
- **نسخة احتياطية الآن:**
  ```bash
  kubectl -n ea-hub create job --from=cronjob/ea-hub-backup backup-now
  kubectl -n ea-hub logs job/backup-now -f
  ```
  تُؤخذ نسخة كل يوم الساعة 01:00 UTC وتُحفظ 14 يوماً (`backup.schedule` و`backup.keepDays`)، ويجري اختبار استعادة أسبوعي لأحدث نسخة.
- **تشفير النسخ:** ولّد زوج مفاتيح مرة واحدة، واحفظ المفتاح الخاص بعيداً عن الخادم، واضبط `backup.encryption.publicKey`:
  ```bash
  docker run --rm ghcr.io/e20e-tools/ea-hub-selfhost node selfhost/scripts/backup-crypt.mjs keygen
  ```
- **الاستعادة:** انظر [النسخ الاحتياطي والاستعادة](backup.md). باختصار: أوقف التطبيق (scale إلى 0)، ثم `backup.sh restore <name>` في pod يركّب `ea-hub-backups`، ثم أعد التطبيق إلى 1.
- **تغيير إعداد:** عدّل `my-values.yaml` وأعد `helm upgrade` نفسه.
- **الإزالة:** `helm uninstall ea-hub -n ea-hub`. الأقراص والـ Secret تبقى عمداً حتى لا يضيع شيء بالخطأ. لحذف كل شيء نهائياً مع البيانات: `kubectl delete namespace ea-hub`. **في السحابة:** الأقراص تُحاسَب حتى تحذفها، فراجع قائمة الأقراص بعد حذف العنقود.

## حل المشكلات

| ما تراه | السبب المرجّح | الحل |
|---|---|---|
| Pod عالق في `Pending` | لا توجد StorageClass افتراضية، أو لا تكفي الذاكرة والمعالج | `kubectl -n ea-hub describe pod <name>` واقرأ *Events* |
| `ErrImagePull` | لا يصل العنقود إلى الصورة، أو الوسم غير موجود | تحقّق من الوسم ومن الوصول إلى الإنترنت أو سجلّك |
| عالق في `Init:0/1` دقائق طويلة | قاعدة البيانات لم تجهز | `kubectl -n ea-hub logs deploy/ea-hub -c migrate` |
| شهادة HTTPS غير صالحة | DNS لا يشير إلى ingress بعد، أو المنفذان 80 و443 مغلقان | `kubectl describe certificate -n ea-hub` و`nslookup hub.example.com` |
| `404` من ingress | `ingress.className` خطأ، أو الاسم يختلف عن عنوان المتصفح | `kubectl get ingressclass`، واجعل `ingress.host` مطابقاً للنطاق |
| الروابط والصور تشير إلى عنوان خطأ | `appUrl` لا يطابق ما يكتبه المستخدمون | اضبط `appUrl` بدقة مع `https://` ثم حدّث |

أوامر مفيدة:

```bash
kubectl -n ea-hub get all
kubectl -n ea-hub logs deploy/ea-hub --tail=200
kubectl -n ea-hub get events --sort-by=.lastTimestamp | tail -20
```

</div>
