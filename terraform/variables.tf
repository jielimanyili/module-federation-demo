variable "region" {
  description = "AWS region for the S3 buckets"
  type        = string
  default     = "us-east-2"
}

variable "aws_profile" {
  description = "AWS CLI profile to deploy with"
  type        = string
  default     = "mf-demo"
}

variable "project" {
  description = "Project prefix for resource names"
  type        = string
  default     = "mf-demo"
}

variable "env" {
  description = "Environment suffix"
  type        = string
  default     = "prod"
}
