# ADR-0003: Deploy to AWS S3 + CloudFront, provisioned with Terraform

**Date:** 2026-12-17
**Status:** Accepted

**Related:** [ARCHITECTURE.md](../ARCHITECTURE.md) · [DESIGN.md](../DESIGN.md)

## Context

The reference must demonstrate **cross-origin** runtime loading, so host and
remotes need distinct origins. It should also demonstrate a realistic AWS
deployment path (static frontends on S3 + CloudFront) and be reproducible as
infrastructure-as-code.

## Decision

Deploy each app (host, remote-a, remote-b) as its own **S3 bucket + CloudFront
distribution**, with CORS enabled on the remotes, all provisioned via
**Terraform** in `terraform/`.

## Consequences

### Positive
- Genuine cross-origin MF (separate distributions = separate origins).
- Demonstrates the exact static-hosting pattern used in AWS cloud migrations.
- IaC = reproducible, reviewable, and matches the existing Terraform practice.

### Negative / Trade-offs
- CloudFront distributions take ~5–10 min to provision — slower iteration.
- CORS + CloudFront header forwarding is fiddly (a classic gotcha).

### Mitigations
- Keep the localhost dev path (`webpack-dev-server`) for fast iteration.
- Document the CORS config in `terraform/` so it's visible, not buried.
