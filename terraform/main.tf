terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region  = var.region
  profile = var.aws_profile
}

data "aws_caller_identity" "current" {}

locals {
  # Three independently-deployed apps: one host + two remotes.
  apps = {
    host           = "host"
    remote_a       = "remote-a"
    remote_b       = "remote-b"
    remote_react18 = "remote-react18"
  }
}

# ---- S3 buckets (private) ----

resource "aws_s3_bucket" "app" {
  for_each = local.apps
  bucket   = "${var.project}-${each.value}-${var.env}-${data.aws_caller_identity.current.account_id}"
}

resource "aws_s3_bucket_public_access_block" "app" {
  for_each                = local.apps
  bucket                  = aws_s3_bucket.app[each.key].id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# ---- CloudFront Origin Access Control (private buckets, CloudFront-only read) ----

resource "aws_cloudfront_origin_access_control" "app" {
  for_each                          = local.apps
  name                              = "${var.project}-oac-${each.value}"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_iam_policy_document" "cloudfront_read" {
  for_each = local.apps
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.app[each.key].arn}/*"]
    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "aws:SourceArn"
      values   = [aws_cloudfront_distribution.app[each.key].arn]
    }
  }
}

resource "aws_s3_bucket_policy" "app" {
  for_each = local.apps
  bucket   = aws_s3_bucket.app[each.key].id
  policy   = data.aws_iam_policy_document.cloudfront_read[each.key].json
}

# ---- CORS (cross-origin remoteEntry.js fetches) ----

resource "aws_cloudfront_response_headers_policy" "cors" {
  name    = "${var.project}-cors"
  comment = "CORS for cross-origin Module Federation remotes"

  cors_config {
    access_control_allow_credentials = false
    access_control_allow_headers {
      items = ["*"]
    }
    access_control_allow_methods {
      items = ["GET", "HEAD", "OPTIONS"]
    }
    access_control_allow_origins {
      items = ["*"]
    }
    origin_override = true
  }
}

# ---- No-cache policies for mutable entry files (remoteEntry.js, index.html) ----
# These are the only files that change between deploys (everything else is
# content-hashed and immutable), so they must revalidate every request.

resource "aws_cloudfront_cache_policy" "no_cache" {
  name        = "${var.project}-no-cache"
  comment     = "TTL 0 for mutable entry files"
  min_ttl     = 0
  default_ttl = 0
  max_ttl     = 0

  parameters_in_cache_key_and_forwarded_to_origin {
    cookies_config {
      cookie_behavior = "none"
    }
    headers_config {
      header_behavior = "none"
    }
    query_strings_config {
      query_string_behavior = "none"
    }
  }
}

resource "aws_cloudfront_response_headers_policy" "no_cache" {
  name    = "${var.project}-no-cache"
  comment = "Cache-Control: no-cache + CORS for mutable entry files"

  cors_config {
    access_control_allow_credentials = false
    access_control_allow_headers {
      items = ["*"]
    }
    access_control_allow_methods {
      items = ["GET", "HEAD", "OPTIONS"]
    }
    access_control_allow_origins {
      items = ["*"]
    }
    origin_override = true
  }

  custom_headers_config {
    items {
      header   = "Cache-Control"
      value    = "no-cache"
      override = true
    }
  }
}

# ---- Versioned remoteEntry.js (?v=<commit>) ----
# remoteEntry.js is a fixed name but its content changes every deploy. Instead of
# no-cache revalidation, we append ?v=<commit> (git SHA) and cache the versioned
# URL for a year: a new commit is a new URL, so it's immutable per version.

resource "aws_cloudfront_cache_policy" "versioned_entry" {
  name        = "${var.project}-versioned-entry"
  comment     = "Long TTL + query string in cache key for remoteEntry.js?v=<commit>"
  min_ttl     = 0
  default_ttl = 31536000
  max_ttl     = 31536000

  parameters_in_cache_key_and_forwarded_to_origin {
    cookies_config {
      cookie_behavior = "none"
    }
    headers_config {
      header_behavior = "none"
    }
    query_strings_config {
      query_string_behavior = "all"
    }
  }
}

resource "aws_cloudfront_response_headers_policy" "versioned_entry" {
  name    = "${var.project}-versioned-entry"
  comment = "Cache-Control: immutable + CORS for versioned remoteEntry.js"

  cors_config {
    access_control_allow_credentials = false
    access_control_allow_headers {
      items = ["*"]
    }
    access_control_allow_methods {
      items = ["GET", "HEAD", "OPTIONS"]
    }
    access_control_allow_origins {
      items = ["*"]
    }
    origin_override = true
  }

  custom_headers_config {
    items {
      header   = "Cache-Control"
      value    = "public, max-age=31536000, immutable"
      override = true
    }
  }
}

# ---- CloudFront distributions (one per app) ----

resource "aws_cloudfront_distribution" "app" {
  for_each            = local.apps
  enabled             = true
  default_root_object = "index.html"
  price_class         = "PriceClass_100"

  origin {
    domain_name              = aws_s3_bucket.app[each.key].bucket_regional_domain_name
    origin_id                = "s3-${each.value}"
    origin_access_control_id = aws_cloudfront_origin_access_control.app[each.key].id
  }

  default_cache_behavior {
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    target_origin_id           = "s3-${each.value}"
    viewer_protocol_policy     = "redirect-to-https"
    response_headers_policy_id = aws_cloudfront_response_headers_policy.cors.id

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }

    min_ttl     = 0
    default_ttl = 3600
    max_ttl     = 86400
    compress    = true
  }

  # remoteEntry.js — the fixed-name manifest the host fetches as
  # remoteEntry.js?v=<commit>. Versioned in the URL, so it's immutable per commit.
  ordered_cache_behavior {
    path_pattern               = "/remoteEntry.js"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    target_origin_id           = "s3-${each.value}"
    viewer_protocol_policy     = "redirect-to-https"
    cache_policy_id            = aws_cloudfront_cache_policy.versioned_entry.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.versioned_entry.id
    compress                   = true
  }

  # index.html — points at the hashed main.<hash>.js, so it must also be fresh.
  ordered_cache_behavior {
    path_pattern               = "/index.html"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    target_origin_id           = "s3-${each.value}"
    viewer_protocol_policy     = "redirect-to-https"
    cache_policy_id            = aws_cloudfront_cache_policy.no_cache.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.no_cache.id
    compress                   = true
  }

  # version.json — the runtime manifest the host fetches to discover a remote's
  # version + React contract. Must never be served stale, or the host reads an
  # out-of-date pointer.
  ordered_cache_behavior {
    path_pattern               = "/version.json"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    target_origin_id           = "s3-${each.value}"
    viewer_protocol_policy     = "redirect-to-https"
    cache_policy_id            = aws_cloudfront_cache_policy.no_cache.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.no_cache.id
    compress                   = true
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }

  # SPA fallback: any 403/404 -> index.html (deep links)
  custom_error_response {
    error_code         = 403
    response_code      = 200
    response_page_path = "/index.html"
  }
  custom_error_response {
    error_code         = 404
    response_code      = 200
    response_page_path = "/index.html"
  }
}
