variable "aws_region" {
  description = "AWS region for the temporary SameedOps lab."
  type        = string
  default     = "ap-south-1"
}

variable "cluster_name" {
  description = "Name of the Amazon EKS cluster."
  type        = string
  default     = "sameedops-eks"
}

variable "kubernetes_version" {
  description = "EKS Kubernetes minor version. Keep aligned with the tested application manifests."
  type        = string
  default     = "1.36"
}

variable "vpc_cidr" {
  description = "CIDR range for the lab VPC."
  type        = string
  default     = "10.20.0.0/16"
}

variable "cluster_endpoint_public_access_cidrs" {
  description = "Your current public IPv4 address in CIDR notation, for example ["198.51.100.25/32"]. Do not use 0.0.0.0/0."
  type        = list(string)

  validation {
    condition = length(var.cluster_endpoint_public_access_cidrs) > 0 && alltrue([
      for cidr in var.cluster_endpoint_public_access_cidrs : can(cidrhost(cidr, 0))
    ])
    error_message = "Provide at least one valid CIDR, preferably your current public IPv4 address with /32."
  }
}

variable "node_instance_types" {
  description = "EC2 instance types for the single temporary worker node."
  type        = list(string)
  default     = ["t3.medium"]
}

variable "node_desired_size" {
  description = "Initial number of worker nodes."
  type        = number
  default     = 1
}

variable "node_min_size" {
  description = "Minimum number of worker nodes."
  type        = number
  default     = 1
}

variable "node_max_size" {
  description = "Maximum number of worker nodes."
  type        = number
  default     = 1
}

variable "node_disk_size" {
  description = "Worker node root volume size in GiB."
  type        = number
  default     = 20
}
