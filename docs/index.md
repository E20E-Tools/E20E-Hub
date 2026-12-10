# E20E-Hub self-host

Run E20E-Hub on your own servers: Docker Compose, Kubernetes (Helm), OpenShift, Rancher, or a cloud container service. No Vercel and no Supabase are needed.

## Choose where to run it

| Where | Best for | Guide |
|---|---|---|
| **Docker Compose** on one server | The simplest: a setup wizard, automatic HTTPS, backups from the admin panel | [Deploy with Docker](en/deploy-docker.md) |
| **Kubernetes** with Helm (or plain YAML) | Any cluster: k3s, AKS, EKS, GKE, on-premises | [Deploy on Kubernetes](en/deploy-kubernetes.md) |
| **Kubernetes on your computer** | Docker Desktop, kind, minikube, k3s | [Local Kubernetes](en/deploy-kubernetes-local.md) |
| **Red Hat OpenShift / OKD** | Enterprises on OpenShift | [Deploy on OpenShift](en/deploy-openshift.md) |
| **Rancher** | Clusters managed by Rancher | [Deploy on Rancher](en/deploy-rancher.md) |
| **Azure Container Apps** | Serverless containers on Azure | [Deploy on Azure](en/deploy-azure-container-apps.md) |
| **AWS ECS on Fargate** | Serverless containers on AWS | [Deploy on AWS](en/deploy-aws-ecs-fargate.md) |
| **Google Cloud Run** | Serverless containers on Google Cloud | [Deploy on Google Cloud](en/deploy-google-cloud-run.md) |

What each platform asks for and manages itself: [Platforms](en/platforms.md). One-click cloud templates: [deploy/cloud](../deploy/cloud/README.md). Several environments with GitOps: [deploy/gitops](../deploy/gitops/README.md).

## Quick start

**Docker Compose** (a new Linux server):

```bash
curl -fsSL https://raw.githubusercontent.com/E20E-Tools/E20E-Hub/main/prepare-server.sh | sudo bash
# then, in /opt/ea-hub:
./setup.sh
```

**Helm:**

```bash
helm install ea-hub oci://ghcr.io/e20e-tools/charts/ea-hub -n ea-hub --create-namespace \
  --set appUrl=https://hub.example.com \
  --set ingress.enabled=true --set ingress.host=hub.example.com --set ingress.tls=true
```

Then create the admin account in the browser at `/setup`, with the setup code from the release notes.

## After installing

- [Backup and restore](en/backup.md)
- [Updating](en/updating.md)
- [Single sign-on](en/single-sign-on.md)
- [Troubleshooting](en/troubleshooting.md)
- [Architecture](en/architecture.md)

The full guide is also available as [PDF](en/E20E-Hub-Deployment-Guide.pdf) and [Word](en/E20E-Hub-Deployment-Guide.docx).
