# Cost-conscious lab network:
# - Two public subnets in separate Availability Zones for EKS control-plane networking.
# - One temporary worker node in the public subnets.
# - No NAT Gateway, avoiding its hourly and data-processing charges.
# This is for a short-lived learning lab, not a production network design.

resource "aws_vpc" "sameedops" {
  cidr_block           = var.vpc_cidr
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = "${var.cluster_name}-vpc"
  }
}

resource "aws_internet_gateway" "sameedops" {
  vpc_id = aws_vpc.sameedops.id

  tags = {
    Name = "${var.cluster_name}-igw"
  }
}

resource "aws_subnet" "public" {
  count = 2

  vpc_id                  = aws_vpc.sameedops.id
  availability_zone       = local.availability_zones[count.index]
  cidr_block              = cidrsubnet(var.vpc_cidr, 8, count.index + 1)
  map_public_ip_on_launch = true

  tags = {
    Name                                      = "${var.cluster_name}-public-${count.index + 1}"
    "kubernetes.io/cluster/${var.cluster_name}" = "shared"
    "kubernetes.io/role/elb"                  = "1"
  }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.sameedops.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.sameedops.id
  }

  tags = {
    Name = "${var.cluster_name}-public-rt"
  }
}

resource "aws_route_table_association" "public" {
  count = 2

  subnet_id      = aws_subnet.public[count.index].id
  route_table_id = aws_route_table.public.id
}
