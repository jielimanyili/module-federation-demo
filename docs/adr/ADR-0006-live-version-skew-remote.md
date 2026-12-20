# ADR-0006: Demonstrate version skew live (React 18 remote vs React 19 host)

**Date:** 2026-12-20
**Status:** Accepted

**Related:** [DESIGN.md §2](../DESIGN.md) · [ADR-0002](ADR-0002-shared-singleton-react.md)

## Context

Version skew — a remote loading a different React major than the host — is the
#1 Module Federation failure ("two Reacts", broken hooks). It was analyzed in
DESIGN.md §2 / ADR-0002 but never exercised live: all three apps shipped on
React 19, so the failure mode was documented, not demonstrated.

## Decision

Add a fourth app, `remote-react18`, built on React 18.2.0, with a build-time
toggle (`VERSION_SKEW_MODE`) that demonstrates both outcomes:

- **`singleton` (default, deployed):** `react` / `react-dom` shared as
  `{ singleton: true, eager: true, requiredVersion: '^18.0.0' }`. The host's
  React 19 wins; the remote reuses it; webpack logs an "Unsatisfied version"
  warning. The component renders `React.version` to prove which copy runs.
- **`isolated` (`VERSION_SKEW_MODE=isolated npm run build`):** `react` not
  shared, so the remote bundles React 18. Two React instances load and the
  component's `useState` throws "Invalid hook call" — caught by the host's
  error boundary (which renders a version-skew-specific fallback).

## Consequences

### Positive
- Exercises the #1 real MF failure end-to-end, not just in prose.
- `React.version` on screen makes the "which React is running" question visible.
- The error boundary's skew-specific fallback turns the failure into a teaching point.

### Negative / Trade-offs
- Adds a fourth S3 bucket + CloudFront distribution to the deploy.
- Two build modes to keep straight (`singleton` vs `isolated`).

### Mitigations
- Default to `singleton` so the deployed site never crashes.
- Document `VERSION_SKEW_MODE=isolated` as the opt-in failure demo.
