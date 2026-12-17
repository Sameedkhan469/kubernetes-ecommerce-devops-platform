data "aws_availability_zones" "available" {
  state = "available"
}

locals {
  availability_zones = slice(data.aws_availability_zones.available.names, 0, 2)

  common_tags = {
    Project     = "SameedOps"
    Environment = "temporary-lab"
    ManagedBy   = "Terraform"
    Owner       = "Sameed"
  }
}
