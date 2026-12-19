# ADR-0005: Host health-checks remotes and disables unavailable entries

**Date:** 2026-12-17
**Status:** Accepted

**Related:** [ARCHITECTURE.md](../ARCHITECTURE.md) · [DESIGN.md §4](../DESIGN.md) · [ADR-0001](ADR-0001-use-module-federation.md)

## Context

A remote's `remoteEntry.js` can be unreachable at runtime (deploy in progress,
network failure). Without a guard, the user clicks a remote link and lands on
the error boundary — a poor experience for a failure the host could have
predicted.

## Decision

The host probes each remote's `remoteEntry.js` at startup (GET, 4s timeout).
A non-2xx, timeout, or CORS failure marks the remote `down`, and the host
disables that remote's nav entry. The `ErrorBoundary` remains as the final
fallback.

## Consequences

### Positive
- Fails *before* the click — the user never hits a known-down remote.
- Makes runtime availability an explicit, visible part of the host's contract.

### Negative / Trade-offs
- The probe is a *signal*, not a guarantee — a remote can still fail after a healthy check.
- Adds a startup request per remote (cheap; `remoteEntry.js` is a small manifest).

### Mitigations
- Keep the probe async and non-blocking (host renders immediately; links show "checking…").
- Keep the `ErrorBoundary` for mid-session and deep-link failures.
