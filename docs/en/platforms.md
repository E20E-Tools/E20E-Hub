# Where to run E20E-Hub: what each platform asks and needs

Each way of running E20E-Hub has its own questions and requirements. Some platforms manage the address, the HTTPS certificate and backups themselves, so the app does not ask for them. The admin panel knows where it runs (`EA_HUB_PLATFORM`, set by each deployment path) and shows only what applies.

| | Own server (Docker Compose) | Kubernetes / Rancher | OpenShift | Cloud container services (Cloud Run, ECS, Container Apps) |
|---|---|---|---|---|
| **Prepared beforehand** | `prepare-server.sh`: Docker, cron, NFS client, firewall, OS security updates, HTTPS checks | a cluster, an ingress controller, cert-manager for certificates | an OpenShift cluster (Routes built in) | a provider account and a managed database (Cloud SQL, RDS, Azure Database for PostgreSQL) |
| **Where the questions are asked** | the `setup.sh` wizard: address, admin e-mail and password, database password | Rancher's form (`questions.yaml`) or `helm install --set …` | the OperatorHub form or Helm | template parameters: CloudFormation, Azure (ARM/Bicep), Terraform |
| **Address and HTTPS** | automatic from the start (temporary `…sslip.io` name), changed in the admin panel | `appUrl`, `ingress.host`, cert-manager | `appUrl` and the Route | the provider's domain and managed certificate |
| **Backups** | daily, weekly restore test; from the admin panel: back up now, restore, upload, download, off-server copies (S3, SFTP, SMB, WebDAV, NFS) | daily CronJob and weekly restore test (list and results in the panel); off-server with `backup.offsite` | as Kubernetes | the managed database's automatic backups |
| **Updates** | `./update.sh` (optionally `--auto weekly`) | `helm upgrade` | approve the update in OperatorHub, or `helm upgrade` | a new image in the service (`ImageUri` / `image` parameter) |
| **What the admin panel shows** | every section | backups and test results, plus a note that address and HTTPS come from the ingress | as Kubernetes, address from the Route | a note that address, certificate and backups are the provider's |

Everywhere, the admin panel sets mail (SMTP), optional keys, e-mail alerts, and shows new releases with the update command for that platform.

Details: [Docker](deploy-docker.md) · [Kubernetes](deploy-kubernetes.md) · [Cloud](../../deploy/cloud/README.md)
