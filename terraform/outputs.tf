output "host_url" {
  description = "Host CloudFront URL (open this in a browser)"
  value       = "https://${aws_cloudfront_distribution.app["host"].domain_name}"
}

output "remote_a_url" {
  description = "remote-a remoteEntry.js URL (use as REMOTE_A_URL when building the host)"
  value       = "https://${aws_cloudfront_distribution.app["remote_a"].domain_name}/remoteEntry.js"
}

output "remote_b_url" {
  description = "remote-b remoteEntry.js URL (use as REMOTE_B_URL when building the host)"
  value       = "https://${aws_cloudfront_distribution.app["remote_b"].domain_name}/remoteEntry.js"
}

output "remote_react18_url" {
  description = "remote-react18 remoteEntry.js URL (use as REMOTE_REACT18_URL when building the host)"
  value       = "https://${aws_cloudfront_distribution.app["remote_react18"].domain_name}/remoteEntry.js"
}

output "s3_buckets" {
  description = "S3 bucket name per app"
  value       = { for k, v in aws_s3_bucket.app : k => v.bucket }
}
