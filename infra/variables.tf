variable "aws_region" {
  description = "AWS region for deployment"
  type        = string
  default     = "ap-south-1"
}

variable "ssh_cidr" {
  description = "Who may reach SSH. Set this to your own address, e.g. 203.0.113.7/32."
  type        = string
  default     = "0.0.0.0/0"
}
