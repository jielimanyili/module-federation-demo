# ADR-0001: Use Webpack 5 Module Federation for the micro-frontends reference

**Date:** 2026-12-17
**Status:** Accepted

**Related:** [ARCHITECTURE.md](../ARCHITECTURE.md) · [DESIGN.md](../DESIGN.md)

## Context

Need a reference implementation of runtime-composed, independently-deployed
frontends. The goal is to demonstrate the real production considerations of
micro-frontends, not a toy example.

## Decision

Use **Webpack 5 Module Federation** (`ModuleFederationPlugin`) with one host and
two remotes, rather than single-spa/qiankun or iframes.

## Consequences

### Positive
- Native to Webpack — no extra runtime framework.
- Framework-agnostic, runtime composition (`remoteEntry.js`).
- Matches the "independent deploys" micro-frontends story directly.

### Negative / Trade-offs
- Webpack-specific (not directly portable to Vite/esbuild without plugins).
- Version skew and contract drift are the team's responsibility — no tooling enforces them.

### Mitigations
- `singleton` + `eager` on shared deps (ADR-0002).
- Versioned `exposes` contracts + error boundaries.
