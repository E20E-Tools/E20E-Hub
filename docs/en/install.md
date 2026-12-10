# One-command installer

`deploy/install.sh` (Linux, macOS, cloud shells) and `deploy/install.ps1` (Windows) install E20E-Hub with one command on every supported platform. Each run has four phases:

1. **Requirements.** The installer checks what the platform needs and installs what is missing. Every download is a pinned version from the vendor, verified by checksum where the vendor publishes one.
2. **Questions.** It asks only what that platform needs. With `--yes`, it uses the defaults and the options you give instead.
3. **Install.** It installs E20E-Hub, starts it and prints the link and one-time code for the first admin account.
4. **Later runs.** Run the same command again and it finds the installation and **updates** it. A backup is taken first, and your settings and secrets are kept. When the installation is already on the newest version, it does nothing.

The installer always installs a published **release**, not the development branch.

## The command for each platform

| Where | Command | What it checks and installs | What it asks |
|---|---|---|---|
| Your own Linux server | `curl -fsSL https://raw.githubusercontent.com/E20E-Tools/E20E-Hub/main/deploy/install.sh \| sudo bash` | everything `prepare-server.sh` does: Docker, firewall, swap, security updates, HTTPS checks | the site address |
| Kubernetes (also Rancher clusters) | `… \| bash -s -- --target kubernetes` | kubectl and helm (into `~/.local/bin`, no root); the cluster connection, ingress controller, cert-manager issuers, default StorageClass | namespace, address, certificate issuer |
| OpenShift / OKD | `… \| bash -s -- --target openshift` | as Kubernetes; OpenShift is detected | the Route's address (suggested) |
| AWS (ECS on Fargate) | `… \| bash -s -- --target aws` | the AWS CLI; that you are signed in | admin e-mail (optional), Free-plan sizing |
| Azure (Container Apps) | `… \| bash -s -- --target azure` | the Azure CLI; that you are signed in | resource group, region, admin e-mail |
| Google Cloud (Cloud Run) | `… \| bash -s -- --target gcp` | gcloud and Terraform; that you are signed in | project, region, admin e-mail |
| Windows (Docker Desktop) | `irm https://raw.githubusercontent.com/E20E-Tools/E20E-Hub/main/deploy/install.ps1 \| iex` | Docker Desktop (offers to install it with winget) | the site address |

Without `--target`, the installer asks where E20E-Hub should run. It suggests Kubernetes when kubectl can reach a cluster, and this server otherwise.

### Cloud services

- **It never asks for your cloud keys.** When you are not signed in, it starts the provider's own sign-in (`aws configure`, `az login`, `gcloud auth login`). In the provider's Cloud Shell, the CLI is already there and signed in.
- **Before it creates anything, it lists the billable resources and asks.**
- **Azure** keeps the generated secrets (admin password, database password, root key) in `~/.ea-hub/azure-<resource group>.env`, readable only by you. Keep this file: Azure cannot show secure parameters again.
- **Google Cloud** keeps Terraform's state in `~/.ea-hub/gcp-<project>`. Updates from another computer change only the image.

## Options

| `install.sh` | `install.ps1` | |
|---|---|---|
| `--target T` | (Docker Desktop only) | `docker`, `kubernetes`, `rancher`, `openshift`, `aws`, `azure`, `gcp` |
| `--address A` | `-Address A` | the site's domain (or the server's IP) |
| `--namespace N`, `--release R` | | Kubernetes namespace and Helm release (default `ea-hub`) |
| `--version V` | `-Version V` | a release such as `1.6.5` (default: the newest) |
| `--dir D` | `-Dir D` | the installation folder (default `/opt/ea-hub`, Windows `$HOME\ea-hub`) |
| `--set K=V` | | an extra Helm chart value, repeatable |
| `--from F` | `-From F` | install from a downloaded copy of the repository, or from the offline bundle |
| `--registry R` | | offline bundle on a cluster: the internal registry |
| `--no-firewall` | | own server: leave the firewall as it is |
| `--yes` | `-Yes` | no questions |
| `--check` | `-Check` | show what would happen, change nothing |
| `--uninstall` | `-Uninstall` | remove E20E-Hub and keep its data |
| `--uninstall --purge` | `-Uninstall -Purge` | remove E20E-Hub and its data |

Every option is also an environment variable (`EA_HUB_TARGET`, `EA_HUB_ADDRESS`, `EA_HUB_YES=1`, …). Cloud installs with `--yes` also need `EA_HUB_ADMIN_EMAIL`.

To pass options when the script is piped:
- Linux: `curl … | bash -s -- --yes --address hub.example.com`
- Windows: `& ([scriptblock]::Create((irm …/deploy/install.ps1))) -Yes -Address hub.example.com`

## Removing E20E-Hub

`--uninstall` removes E20E-Hub and **keeps its data**. Run the installer again later and it comes back with the same data and settings.

`--uninstall --purge` deletes the data as well. Without `--yes`, it asks you to type `delete`.

| Where | `--uninstall` removes | `--purge` also deletes |
|---|---|---|
| Own server / Windows | the containers and scheduled tasks; the Docker volumes and the folder with its backups stay | the volumes and the folder. A last backup is taken first, and all backups are copied to `<folder>-backups-<date>` |
| Kubernetes / OpenShift | the Helm release; the volumes and the secret with the keys stay | this release's volumes and secrets (the namespace itself stays) |
| AWS | the stack; the template keeps a final database snapshot and the EFS file system | that snapshot and the EFS file system |
| Azure | the app, its jobs and environment; the PostgreSQL server (still billed) and the storage account stay | the whole resource group |
| Google Cloud | the Cloud Run service and scheduled jobs; Cloud SQL (still billed), the bucket and the secrets stay | everything Terraform created |

An installation managed by the E20E-Hub operator, Argo CD or Rancher Fleet is not changed by the installer: update or remove it there.

## Without internet (offline bundle)

Each release has an offline bundle (`ea-hub-airgap-<version>-<arch>.tar.gz`, see [the bundle's README](../../selfhost/airgap/README.md)), and the bundle contains the installer. Unpack it on the offline machine, then:

```bash
sudo ./install.sh                                                          # a server
./install.sh --target kubernetes --registry registry.internal:5000/ea-hub   # a cluster
```

**On a server**, Docker must already be installed from your internal mirror. The installer loads the bundle's images, puts the files in `/opt/ea-hub` and runs the setup. Running the installer of a newer bundle later updates the installation: a backup is taken first, and the settings are kept.

**On a cluster**, it pushes the images to your registry and installs the bundle's chart with those images.

In both cases, a download that cannot work offline stops with a clear message.

## How it is tested

Every change runs the installer in CI:

- **Own server:** installed twice on a real VM; the second run takes the update path and leaves `.env` unchanged. Then uninstall, install again (same keys, site healthy), and purge.
- **Kubernetes:** on kind, starting with no kubectl or helm, so the installer downloads both. Then the same uninstall, reinstall and purge cycle.
- **Rancher:** on a real Rancher; the release is listed under Installed Apps.
- **Offline:** installed from the previous release's bundle with the image registries blocked, then updated from the newest bundle.
- **Windows:** on a Windows runner, against a stand-in `docker` (the runner has no Linux containers).
- **AWS, Azure and Google Cloud:** against stand-in CLIs that record their commands. No real cloud resources are created.

Each week, the release smoke test also runs the README's command on a clean server against the published release.
