# SameedOps AWS EKS lab (Terraform)

This folder provisions a short-lived Amazon EKS learning environment in Mumbai (`ap-south-1`).

## What Terraform creates

- One VPC with two public subnets in separate Availability Zones.
- One Internet Gateway and public routes.
- EKS cluster IAM role and managed-node IAM role.
- One Amazon EKS cluster (Kubernetes 1.36).
- One managed EC2 worker node (`t3.medium` by default).
- EKS OIDC provider and a dedicated IAM role for the EBS CSI driver.
- The Amazon EBS CSI managed add-on, for PostgreSQL persistent storage.

## Cost and security notes

This is a temporary learning lab, not a production VPC design. Worker nodes are in public subnets and receive public IPv4 addresses; the EKS API endpoint is restricted to the CIDRs supplied in `terraform.tfvars`. No NAT Gateway is created.

Amazon EKS charges a per-cluster hourly fee. EC2 worker nodes, EBS volumes, public IPv4 addresses, load balancers and data transfer can incur additional charges. Destroy the lab immediately after testing. Skipping AWS Budgets means no budget threshold notifications will be sent.

The default worker group is intentionally one `t3.medium` node to limit cost. This is not a highly available or production-sized node group.

## Prerequisites

- AWS CLI configured for the intended AWS account.
- Terraform 1.5 or later.
- IAM permissions to create VPC, IAM, EKS, EC2 and EKS add-on resources.
- A current public IPv4 address.

## Configure

From the repository root in Git Bash:

```bash
git pull origin main
cp terraform/terraform.tfvars.example terraform/terraform.tfvars
curl -s https://checkip.amazonaws.com
```

Edit `terraform/terraform.tfvars` and replace the example address with the public IP printed by the curl command, followed by `/32`. For example, `198.51.100.25/32`.

Never commit `terraform.tfvars`, Terraform state files, or credentials.

## Initialize and validate

```bash
cd terraform
terraform init
terraform fmt -recursive
terraform validate
terraform plan -out=sameedops.tfplan
```

Review the complete plan before applying. The plan command does not create AWS resources.

**Do not run `terraform apply` until the plan has been reviewed.** Applying creates billable AWS resources.

After the cluster is created:

```bash
terraform output -raw kubectl_update_kubeconfig
```

Copy and run the command printed by Terraform, then check:

```bash
kubectl get nodes -o wide
```

## Cleanup

Before destroying the cluster, remove the SameedOps Kubernetes namespace so the EBS CSI driver can delete the PostgreSQL volume:

```bash
kubectl delete namespace sameedops --wait=true
cd terraform
terraform destroy
```

Then verify in the AWS Console that the EKS cluster, EC2 instances, EBS volumes, load balancers, NAT Gateways (none are created by this stack), and unattached public IPv4 addresses are gone. Check Cost Explorer/Billing for any residual or already-incurred usage. Billing data can take time to update.

Do not delete resources belonging to other projects in this AWS account.
