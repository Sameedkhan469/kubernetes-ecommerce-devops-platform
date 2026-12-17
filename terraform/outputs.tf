output "cluster_name" {
  description = "Amazon EKS cluster name."
  value       = aws_eks_cluster.sameedops.name
}

output "cluster_endpoint" {
  description = "Kubernetes API endpoint."
  value       = aws_eks_cluster.sameedops.endpoint
}

output "cluster_version" {
  description = "EKS Kubernetes version."
  value       = aws_eks_cluster.sameedops.version
}

output "aws_region" {
  description = "AWS region used by the lab."
  value       = var.aws_region
}

output "kubectl_update_kubeconfig" {
  description = "Run this command to configure kubectl for the new EKS cluster."
  value       = "aws eks update-kubeconfig --region ${var.aws_region} --name ${aws_eks_cluster.sameedops.name}"
}

output "worker_instance_types" {
  description = "EC2 instance types used by the managed node group."
  value       = var.node_instance_types
}
