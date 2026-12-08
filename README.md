# EA-Hub — self-hosted

> Documentation site: https://e20e-tools.github.io/ea-hub-selfhost/docs/

**EA-Hub** on any server you own, inside your organization's network or on the internet, **without Vercel and without Supabase**. All you need is Docker, or a Kubernetes cluster if you have one.

- **Two core containers:** the app (Node.js) and the official PostgreSQL 16 database.
- **Every platform:** Docker Compose (the simplest), Helm on any Kubernetes, OpenShift, Rancher, plain Kubernetes YAML, Azure Container Apps, AWS ECS Fargate and Google Cloud Run.
- **A setup wizard** asks for the site's address, generates every password and secret key, and starts the site. The admin account is created in the browser on the first visit.
- **HTTPS from the start:** automatic certificates, a temporary `…sslip.io` address until you set your domain in the admin panel, and a **New SSL certificate** button.
- **Backups from the admin panel:** daily backups, a weekly restore test, back up now, restore, upload, download, and off-server copies to S3, SFTP, SMB, WebDAV or NFS.
- **Safe updates:** one command (`./update.sh`) that backs up first and rolls back by itself if the new version is not healthy.
- **Several sites on one server:** separate sites (own address, database, design, content, backups, limits) behind one small gateway on ports 80/443, each managed on its own with `instances.sh`.
- **Kept up to date** with the original project through a pull request opened automatically every day.

> This repository is derived from the original `E20E-Tools/ea-hub-v2` and never changes it.

**Contents:** [One command](#one-command) · [Choose your platform](#choose-your-platform) · [Docker Compose](#1-docker-compose-one-server) · [Helm](#2-kubernetes-with-helm) · [OpenShift](#3-red-hat-openshift) · [Rancher](#4-rancher) · [Plain Kubernetes YAML](#5-plain-kubernetes-yaml) · [Local Kubernetes](#6-kubernetes-on-your-computer) · [Azure](#7-azure-container-apps) · [AWS](#8-aws-ecs-on-fargate) · [Google Cloud](#9-google-cloud-run) · [No internet](#10-a-server-without-internet-air-gapped) · [After installing](#after-installing) · [Updating](#updating)

---

## One command

The installer checks what the platform needs and installs what is missing (Docker on a new server; kubectl and helm for a cluster). It asks only that platform's questions, installs EA-Hub, and prints the admin setup link. Run it again later and it finds the installation and updates it: your settings are kept and a backup is taken first.

```bash
# Your own Linux server (Docker, HTTPS included)
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | sudo bash

# The Kubernetes cluster kubectl points to (also Rancher clusters)
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | bash -s -- --target kubernetes

# OpenShift / OKD
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | bash -s -- --target openshift

# AWS (ECS on Fargate), Azure (Container Apps), Google Cloud (Cloud Run): best in the provider's Cloud Shell
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | bash -s -- --target aws
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | bash -s -- --target azure
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.sh | bash -s -- --target gcp
```

**Windows** (Docker Desktop, in PowerShell; it offers to install Docker Desktop when it is missing):

```powershell
irm https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/deploy/install.ps1 | iex
```

With options such as `-Yes`, `-Address`, `-Uninstall` or `-Purge`, run it as `& ([scriptblock]::Create((irm …/deploy/install.ps1))) -Yes`.

**Cloud:**
- The installer never asks for your cloud keys. When you are not signed in, it starts the provider's own sign-in (`aws configure`, `az login`, `gcloud auth login`).
- Before it creates anything, it lists the billable resources and asks.
- Azure keeps the generated secrets in `~/.ea-hub/azure-<group>.env`, and Google Cloud keeps its Terraform state in `~/.ea-hub/gcp-<project>`. Keep those folders.

Without questions: add `--yes --address hub.example.com` (cloud: `EA_HUB_ADMIN_EMAIL=you@example.com`). To see what it would do: add `--check`. To remove EA-Hub: `--uninstall` (its data stays, so installing again picks it up) or `--uninstall --purge` (the data too). All options: `deploy/install.sh --help`, or the [installer guide](docs/en/install.md). The sections below are the same steps by hand.

## Choose your platform

Each platform has its own questions and needs, and some manage the address, the HTTPS certificate and backups themselves: see the **[platform comparison](docs/en/platforms.md)**.

| Where | Best for | Full guide |
|---|---|---|
| [Docker Compose](#1-docker-compose-one-server) | One server: the simplest for everyone | [deploy-docker.md](docs/en/deploy-docker.md) |
| [Several sites on one server](#several-sites-on-one-server) | Separate sites (own address, data, design) on one Docker server | [multiple-sites.md](docs/en/multiple-sites.md) |
| [Helm](#2-kubernetes-with-helm) | Any Kubernetes cluster (k3s, AKS, EKS, GKE, on-premises) | [deploy-kubernetes.md](docs/en/deploy-kubernetes.md) |
| [OpenShift](#3-red-hat-openshift) | Enterprises on OpenShift or OKD | [deploy-openshift.md](docs/en/deploy-openshift.md) |
| [Rancher](#4-rancher) | Clusters managed by Rancher, installed from its app catalog | [deploy-rancher.md](docs/en/deploy-rancher.md) |
| [Plain Kubernetes YAML](#5-plain-kubernetes-yaml) | Kubernetes without Helm | [deploy-kubernetes.md](docs/en/deploy-kubernetes.md#path-b--install-with-the-plain-yaml-file) |
| [Local Kubernetes](#6-kubernetes-on-your-computer) | Trying it on your computer: Docker Desktop, kind, minikube, k3s | [deploy-kubernetes-local.md](docs/en/deploy-kubernetes-local.md) |
| [Azure Container Apps](#7-azure-container-apps) | Serverless containers on Azure | [deploy-azure-container-apps.md](docs/en/deploy-azure-container-apps.md) |
| [AWS ECS on Fargate](#8-aws-ecs-on-fargate) | Serverless containers on AWS | [deploy-aws-ecs-fargate.md](docs/en/deploy-aws-ecs-fargate.md) |
| [Google Cloud Run](#9-google-cloud-run) | Serverless containers on Google Cloud | [deploy-google-cloud-run.md](docs/en/deploy-google-cloud-run.md) |
| Several environments with GitOps | Argo CD or Rancher Fleet for staging and production | [deploy/gitops](deploy/gitops/README.md) |

All guides in one document: [PDF](docs/en/EA-Hub-Deployment-Guide.pdf) · [Word](docs/en/EA-Hub-Deployment-Guide.docx)

---

## 1. Docker Compose (one server)

**Requirements:** a Linux server (or a Windows/macOS computer with Docker Desktop), 2 vCPU, 4 GB RAM, 20 GB disk. For a public site: ports 80 and 443 open, and a domain name pointing to the server (optional: an IP address works too).

**Step 1 — Prepare the server (new Linux server, optional).** Installs Docker and everything the features need (firewall, NFS client, clock, swap, security updates), checks the HTTPS requirements, downloads EA-Hub to `/opt/ea-hub` and offers to start the wizard:

```bash
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/ea-hub-selfhost/main/prepare-server.sh | sudo bash
```

**Step 2 — Get the code** (skip it if Step 1 downloaded it):

```bash
git clone https://github.com/E20E-Tools/ea-hub-selfhost.git /opt/ea-hub
cd /opt/ea-hub
git checkout "$(git describe --tags --abbrev=0)"   # the newest release, not the development branch
```

**Step 3 — Run the setup wizard** (Windows: `.\setup.ps1`):

```bash
./setup.sh
```

It asks:

| Question | Example | Note |
|---|---|---|
| Site address | `hub.example.com` or an IP address | It suggests the server's public address. Always HTTPS: an IP address gets a temporary `…sslip.io` name with a real certificate, which you change to your domain later in the admin panel |
| Database password | Enter | Generated (recommended) |

The wizard then generates `APP_ENCRYPTION_KEY`, `CRON_SECRET` and the database passwords, saves everything in `.env` (keep it private, and keep a copy off the server), starts the site with the E20E design and content, and prints its address and a **setup code**.

**Step 4 — Create the admin account:** open `https://<your-address>/setup` (`/admin` leads there too), enter the setup code, your e-mail and a password. That account signs in at `/admin`, and contact-form messages reach it. The code works once: the page closes for good after the account exists. Lost the code? `docker compose exec app node selfhost/scripts/setup-code.mjs`.

**Step 5 — Finish in the admin panel** (**Settings → Application health**):
- **Site address and HTTPS certificate:** set your domain (the temporary address keeps working until then); **New SSL certificate** at any time.
- **Mail and keys:** SMTP (password reset, notifications, alerts), and optional keys (OpenAI for semantic search, Turnstile against bots). Stored encrypted, with a test e-mail button.
- **Off-server backup copies:** S3, SFTP, SMB, WebDAV, or an NFS folder.

Full guide: [deploy-docker.md](docs/en/deploy-docker.md).

### Several sites on one server

Run several separate EA-Hub sites on one server: each has its own address, database, design, content, admins, backups, updates and CPU/memory limits, and none can reach another. A small shared gateway owns ports 80 and 443 and sends each visitor to its site; every site keeps its own HTTPS certificates and its admin panel. After Step 1 (or Step 2):

```bash
cd /opt/ea-hub
sudo selfhost/scripts/instances.sh create shop --address shop.example.com   # prints the /setup link and code
sudo selfhost/scripts/instances.sh create blog --address blog.example.com
sudo selfhost/scripts/instances.sh list                                      # address, status, version of each
sudo selfhost/scripts/instances.sh update shop                               # backup first, automatic rollback
```

Also `start|stop|restart|backup|logs|remove <name>`, and `migrate <name>` to turn an existing single installation into the first site (same data, nothing copied). Full guide: [multiple-sites.md](docs/en/multiple-sites.md).

## 2. Kubernetes with Helm

**Requirements:** Kubernetes 1.27+, Helm 3.8+, a default StorageClass (`ReadWriteOnce`), an Ingress controller (and cert-manager for automatic HTTPS), about 2 vCPU, 4 GiB RAM and 35 GiB of storage.

```bash
helm install ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub -n ea-hub --create-namespace \
  --set appUrl=https://hub.example.com \
  --set ingress.enabled=true --set ingress.host=hub.example.com --set ingress.tls=true
kubectl -n ea-hub rollout status deploy/ea-hub
```

- Then open `https://hub.example.com/setup` and create the admin account with the setup code. Helm's release notes (`helm status ea-hub -n ea-hub`) print the command that shows it: `kubectl -n ea-hub exec deploy/ea-hub -c app -- node selfhost/scripts/setup-code.mjs`.
- For automated installs, `admin.email` (and `admin.password`, generated when empty) still create the admin during the install.
- Secrets you do not set (`secrets.*`) are generated on the first install and **kept** on every upgrade.
- Prefer a values file? `./setup.sh --helm` (Windows: `.\setup.ps1 -Helm`) asks the questions and writes `ea-hub-values.yaml`, then: `helm upgrade --install ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub -n ea-hub --create-namespace -f ea-hub-values.yaml`.
- The classic repository works too: `helm repo add ea-hub https://e20e-tools.github.io/ea-hub-selfhost`.
- On Kubernetes, the Ingress and cert-manager handle the address and certificate, and a CronJob takes the daily backups (`backup.offsite` copies them off the cluster).

Full guide (values, external database, S3 uploads, several replicas, CloudNativePG, monitoring): [deploy-kubernetes.md](docs/en/deploy-kubernetes.md).

## 3. Red Hat OpenShift

**Requirements:** OpenShift 4.14+ (or OKD), `oc`, Helm 3.8+ (or the web console), a default StorageClass. The default `restricted-v2` SCC is enough.

```bash
oc new-project ea-hub
helm install ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub -n ea-hub \
  --set openshift.enabled=true \
  --set openshift.route.enabled=true --set openshift.route.host=ea-hub.apps.cluster.example.com \
  --set openshift.route.tls=true --set ingress.enabled=false \
  --set appUrl=https://ea-hub.apps.cluster.example.com \
  --set admin.email=admin@example.com
oc -n ea-hub rollout status deploy/ea-hub --timeout=10m
```

`openshift.enabled=true` runs under OpenShift's random user IDs (the default `restricted-v2` SCC), and the Route publishes the site with the router's HTTPS certificate. Find your cluster's apps domain with `oc get ingresses.config cluster -o jsonpath='{.spec.domain}'`. You can also install from the **Developer Catalog** (add the Helm repository as a `HelmChartRepository`) or with the **EA-Hub operator**.

Full guide: [deploy-openshift.md](docs/en/deploy-openshift.md).

## 4. Rancher

For a Rancher you already run. EA-Hub goes on one of its clusters that has a default StorageClass and an Ingress controller: a downstream cluster (RKE2, K3s, AKS, EKS, GKE…), or the `local` cluster of a Rancher installed with Helm. Not the built-in cluster of a Rancher started with `docker run`: it has no storage or Ingress controller.

1. **Add the chart repository once:** cluster → **Apps → Repositories → Create**. Choose *Target: http(s) URL to an index generated by Helm*, enter Index URL `https://e20e-tools.github.io/ea-hub-selfhost`, then **Create**.
2. **Install:** **Apps → Charts → EA-Hub → Install**. Choose a namespace (e.g. `ea-hub`), then fill in the form:
   - the site address;
   - the Ingress host and class (`traefik` on K3s, `nginx` on RKE2) and HTTPS.

   No account fields: the admin account is created in the browser on the first visit.
3. **Wait for it:** **Apps → Installed Apps** shows `ea-hub` as *Deployed*. Its release notes show the command that prints the one-time setup code.
4. Point your DNS to the cluster's Ingress, then open the site's `/setup` and create the admin account with that code.

Updates: **Installed Apps → ea-hub → ⋮ → Upgrade**, choosing the new version (your settings are kept). Full guide, including the CLI, Fleet and private registries: [deploy-rancher.md](docs/en/deploy-rancher.md).

## 5. Plain Kubernetes YAML

```bash
kubectl apply -f deploy/kubernetes/namespace.yaml
cp deploy/kubernetes/secret.example.yaml my-secret.yaml   # outside the repository; replace every CHANGE_ME (openssl rand -hex 32)
kubectl apply -f my-secret.yaml
# edit APP_URL, the Ingress host and the admin e-mail in deploy/kubernetes/ea-hub.yaml, then:
kubectl apply -n ea-hub -f deploy/kubernetes/ea-hub.yaml
```

Full guide: [deploy-kubernetes.md, Path B](docs/en/deploy-kubernetes.md#path-b--install-with-the-plain-yaml-file).

## 6. Kubernetes on your computer

Docker Desktop's Kubernetes, kind, minikube or k3s, with the Helm chart and a port-forward: [deploy-kubernetes-local.md](docs/en/deploy-kubernetes-local.md).

## 7. Azure Container Apps

**One click:** [![Deploy to Azure](https://aka.ms/deploytoazurebutton)](https://portal.azure.com/#create/Microsoft.Template/uri/https%3A%2F%2Fraw.githubusercontent.com%2FE20E-Tools%2Fea-hub-selfhost%2Fmain%2Fdeploy%2Fcloud%2Fazure%2Fazuredeploy.json) — choose a resource group, then fill in the admin e-mail and password, a PostgreSQL password, `encryptionKey` (32+ random characters, keep it and never change it) and `cronSecret`.

**Or the CLI:**

```bash
az group create -n ea-hub-rg -l westeurope
az deployment group create -g ea-hub-rg -f deploy/cloud/azure/main.bicep \
  -p adminEmail=you@example.com adminPassword='choose-a-long-password' \
     postgresPassword="$(openssl rand -hex 24)" encryptionKey="$(openssl rand -hex 32)" \
     cronSecret="$(openssl rand -hex 24)"
az deployment group show -g ea-hub-rg -n main --query properties.outputs.url.value -o tsv
```

The template creates the app, Azure Database for PostgreSQL, a file share for uploads, the secrets, HTTPS and the scheduled jobs. Step by step: [deploy-azure-container-apps.md](docs/en/deploy-azure-container-apps.md).

## 8. AWS ECS on Fargate

**A new account, nothing to prepare** (the template creates a VPC with a NAT gateway, and CloudFront gives HTTPS on its own `*.cloudfront.net` address):

```bash
aws cloudformation deploy --stack-name ea-hub --template-file deploy/cloud/aws/ea-hub.cfn.yaml \
  --capabilities CAPABILITY_IAM
aws cloudformation describe-stacks --stack-name ea-hub --query 'Stacks[0].Outputs'
```

**An AWS Free plan account** (every new account starts on it) allows only a small database and 1 day of automatic backups: add `DbInstanceClass=db.t4g.micro DbBackupRetentionDays=1`, or the database is refused ("backup retention period exceeds the maximum available to free tier customers").

The `Url` output is the site's admin page. Create the first admin there at `/setup`: the `SetupCode` output is a command to run in CloudShell that prints the one-time setup code (it is never written to a log). For an automated install, add `AdminEmail=you@example.com` instead: the admin is created during the deployment and its generated password is in Secrets Manager (`aws secretsmanager get-secret-value --secret-id <AdminPassword output> --query SecretString --output text`). In the console: **CloudFormation → Create stack → Upload a template file**, the same parameters. Creating it takes 15–25 minutes (the database and CloudFront).

**Your own domain and network** (optional): add `DomainName=hub.example.com CertificateArn=arn:aws:acm:…` (an ACM certificate in the same region; then point the domain to the `LoadBalancerDns` output), and/or `VpcId=vpc-… PublicSubnets=subnet-a,subnet-b PrivateSubnets=subnet-c,subnet-d` (the private ones need a NAT gateway).

**Deleting a test stack:** deploy it with `DatabaseDeletionProtection=false`, or change that parameter before `aws cloudformation delete-stack`. A final database snapshot and the EFS file system are kept on purpose: delete them in RDS → Snapshots and EFS when you no longer need them. A creation that fails and rolls back keeps its EFS file system too: find leftovers with `aws efs describe-file-systems` and remove them with `aws efs delete-file-system --file-system-id fs-…`.

Step by step: [deploy-aws-ecs-fargate.md](docs/en/deploy-aws-ecs-fargate.md).

## 9. Google Cloud Run

```bash
cd deploy/cloud/gcp
terraform init
terraform apply -var project=my-project -var admin_email=you@example.com
terraform output url
terraform output -raw admin_password
```

Step by step: [deploy-google-cloud-run.md](docs/en/deploy-google-cloud-run.md). All cloud templates: [deploy/cloud](deploy/cloud/README.md).

## 10. A server without internet (air-gapped)

Every release has bundles (`ea-hub-airgap-<version>-<arch>.tar.gz`) with all the images, the chart and the Compose files: [selfhost/airgap](selfhost/airgap/README.md).

---

## After installing

- **Backups, restore, moving to another server, encryption, off-server copies:** [backup.md](docs/en/backup.md)
- **بالعربية:** [التثبيت](docs/ar/install.md) و[النسخ الاحتياطي والاستعادة](docs/ar/backup.md) و[التشغيل بـ Docker Compose](docs/ar/deploy-docker.md) و[التشغيل على Kubernetes](docs/ar/deploy-kubernetes.md) و[التحديث](docs/ar/updating.md) و[حل المشكلات](docs/ar/troubleshooting.md) (English is the reference)
- **Single sign-on** (Microsoft Entra ID, Keycloak, Okta, Google…): [single-sign-on.md](docs/en/single-sign-on.md)
- **Troubleshooting:** [troubleshooting.md](docs/en/troubleshooting.md)
- **How Supabase and Vercel were replaced:** [architecture.md](docs/en/architecture.md)
- **Health check:** `https://<your-address>/healthz` returns `{"ok":true}` when the app and the database work. The admin panel's **Settings → Application health** shows the full status.

### Quick commands (Docker Compose)

| Command | What it does |
|---|---|
| `docker compose ps` | Status of the services |
| `docker compose logs -f app` | The app's live log |
| `sudo ./update.sh` | Update to the newest release (backup first, automatic rollback) |
| `docker compose exec backup sh /backup/backup.sh now` | Back up now |
| `docker compose down` | Stop the site (the data stays) |

## Updating

An update replaces the app's code (the image) only. The database, uploaded files, settings and backups stay. The admin panel shows when a new version is out, with the command for your platform.

| Platform | Command |
|---|---|
| Docker Compose | `sudo ./update.sh` (`--check`, `--version vX.Y.Z`, `--auto weekly`) |
| Helm (Kubernetes, Rancher, OpenShift) | `helm upgrade ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub --version X.Y.Z -n ea-hub --reset-then-reuse-values` |
| Cloud services | change the image tag to the new version in the template |

Every update takes a backup first. Details, PostgreSQL major upgrades and rolling back: [updating.md](docs/en/updating.md).

---

## What is different from the original?

| Original (Vercel + Supabase) | Here |
|---|---|
| Supabase Auth | Accounts and sessions in PostgreSQL itself (passwords hashed with scrypt), plus single sign-on (OIDC) |
| Supabase Database + PostgREST + RLS | Plain PostgreSQL 16; the same RLS policies work unchanged |
| Supabase Storage | Files on a persistent volume (or S3), with temporary signed links |
| Supabase Realtime | Live updates through LISTEN/NOTIFY and Server-Sent Events |
| Vercel Cron | The `cron` service in Compose, or CronJobs on Kubernetes |
| Resend only for e-mail | SMTP with any provider (or Resend) |

The original app's code is almost unchanged: the whole replacement lives in [`src/selfhost`](src/selfhost), which keeps following the original's updates easy.

## For developers

**Where changes go:**
- **The application itself** (pages, features, its database migrations) is developed in `E20E-Tools/ea-hub-v2` and arrives here through the daily upstream sync. A pull request here that changes the application's own files fails the **App files come from ea-hub-v2** check.
- **This repository** holds only the self-host layer: `src/selfhost`, `selfhost/`, `deploy/`, `docs/`, the scripts and the Compose files.
- `main` is protected: every change goes through a pull request that passes **All checks**, and only admins merge.


```bash
bun install
docker run -d --name ea-hub-dev-db -p 5432:5432 -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=eahub postgres:16-alpine
DB_HOST=localhost POSTGRES_PASSWORD=dev APP_DB_PASSWORD=dev-app npm run selfhost:migrate
npx vitest run
```

For the integration tests with a real database, set `SELFHOST_TEST_DATABASE_URL`. The workflows in [`.github/workflows`](.github/workflows) build the image, test Compose from scratch, the setup wizard and upgrades, and install the chart on kind and OpenShift.
