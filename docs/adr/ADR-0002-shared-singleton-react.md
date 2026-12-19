# ADR-0002: Share React as a singleton (eager)

**Date:** 2026-12-17
**Status:** Accepted

**Related:** [DESIGN.md §2](../DESIGN.md) · [ADR-0001](ADR-0001-use-module-federation.md)

## Context

Multiple React apps composed at runtime risk loading **two React instances**,
which breaks hooks and context. The remote also has no guarantee its React
version matches the host's.

## Decision

Share `react` and `react-dom` with `singleton: true` + `eager: true` on every app
(host and remotes alike).

```js
shared: {
  react: { singleton: true, eager: true },
  'react-dom': { singleton: true, eager: true },
}
```

- `singleton: true` — only one React instance ever loads.
- `eager: true` — bundle React into the entry (webpack 5.x does not emit the
  deferred shared-module chunks with `eager: false`, so the entry hangs).
- `requiredVersion` is intentionally omitted — the live demo runs one React
  version; version skew is documented in DESIGN.md §2, not deployed.

## Consequences

### Positive
- Guarantees one React instance → hooks/context work.
- `eager: true` avoids the missing deferred-shared-chunk bug.

### Negative / Trade-offs
- React is bundled into every entry (slightly larger bundles).
- Version-skew negotiation is documented, not exercised live.

### Mitigations
- See DESIGN.md §2 for the version-skew analysis and the `requiredVersion` config.
