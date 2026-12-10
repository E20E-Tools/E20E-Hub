# One-command cloud deployments

Ready-made templates that create **everything** E20E-Hub needs on each cloud: the app, a managed PostgreSQL 16, storage for uploads, secrets, HTTPS and the daily jobs. They replace the step-by-step commands of the guides in [docs/en](../../docs/en/README.md).

| Cloud | Template | One click / one command |
|---|---|---|
| **Azure** Container Apps | [`azure/main.bicep`](azure/main.bicep) (ARM: `azure/azuredeploy.json`) | [![Deploy to Azure](https://aka.ms/deploytoazurebutton)](https://portal.azure.com/#create/Microsoft.Template/uri/https%3A%2F%2Fraw.githubusercontent.com%2FE20E-Tools%2Fea-hub-selfhost%2Fmain%2Fdeploy%2Fcloud%2Fazure%2Fazuredeploy.json) |
| **AWS** ECS on Fargate | [`aws/ea-hub.cfn.yaml`](aws/ea-hub.cfn.yaml) (CloudFormation) | `aws cloudformation deploy …` (below), or upload it in **CloudFormation → Create stack** |
| **Google Cloud** Run | [`gcp/main.tf`](gcp/main.tf) (Terraform) | `terraform apply` (below) |

> **Status:** the templates are validated in CI: Bicep compiles, `cfn-lint` passes, and `terraform validate` passes. They have not yet been deployed end-to-end on a live subscription. The app inside them is the same image that passes all CI tests.

## Azure

Click **Deploy to Azure**, choose a resource group, and fill in the form:
- the admin e-mail and password;
- a PostgreSQL password;
- `encryptionKey`, 32 or more random characters, which you must keep and never change;
- `cronSecret`.

Or use the CLI:

```bash
az group create -n ea-hub-rg -l westeurope
az deployment group create -g ea-hub-rg -f deploy/cloud/azure/main.bicep \
  -p adminEmail=you@example.com adminPassword='choose-a-long-password' \
     postgresPassword="$(openssl rand -hex 24)" encryptionKey="$(openssl rand -hex 32)" \
     cronSecret="$(openssl rand -hex 24)"
az deployment group show -g ea-hub-rg -n main --query properties.outputs.url.value -o tsv
```

## AWS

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

The database runs RDS PostgreSQL 17, and RDS manages its password in Secrets Manager.

## Google Cloud

```bash
cd deploy/cloud/gcp
terraform init
terraform apply -var project=my-project -var admin_email=you@example.com
terraform output url
terraform output -raw admin_password
```

Keep the Terraform state safe, because it contains the generated secrets.

## After the first sign-in

- **Change the admin password** in **My account**.
- **Remove the first-admin password secret** from the platform:
  - Azure: the `admin-password` secret.
  - AWS: the `AdminPasswordSecret`.
  - Google Cloud: the `ea-hub-admin-password` secret.
