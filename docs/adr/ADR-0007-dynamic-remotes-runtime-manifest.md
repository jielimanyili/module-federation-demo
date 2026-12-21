# ADR-0007: Dynamic remotes via distributed version.json + runtime loader

**Date:** 2026-12-20
**Status:** Accepted

**Related:** [DESIGN.md §6](../DESIGN.md) · [ADR-0003](ADR-0003-deploy-s3-cloudfront-terraform.md) · [ADR-0006](ADR-0006-live-version-skew-remote.md)

## Context

DESIGN.md §6 described "dynamic remotes / runtime manifest" as an *advanced*
pattern but left it unimplemented: the host baked remote URLs into its webpack
`remotes` config at build time (dev = localhost, prod = CloudFront via env vars).
Two pain points follow:

1. **The host rebuilds for nothing.** A remote's *version* changes on every
   deploy, but its *base URL* is stable. Baking URLs means the host can't learn
   a remote's version without a rebuild.
2. **No contract at the edge.** There is no machine-readable place to answer
   "which React does this remote declare?", which is the #1 skew question
   (ADR-0006). The host had to load a remote to discover the answer.

## Decision

Ship a **distributed** manifest (not a centralized one): each app publishes its
own `version.json`, and the host resolves the *version* at runtime while keeping
the *base URL* static.

- **`version.json` per app** — generated at build time from `package.json` via
  `scripts/write-version-json.mjs`: `{ version, name, id, react }`. The `react`
  field is the *declared* contract (`dependencies.react`), enabling a fail-fast
  skew check. Distributed beats centralized because each remote team owns its
  own pointer.
- **Host registry** (`host/remotes.json`, injected via `DefinePlugin` as
  `process.env.REMOTES_REGISTRY`) — maps `id → baseUrl`. Base URLs are stable
  identity; only the version is read at runtime.
- **Loader** (`host/src/loadRemote.js`) — `loadRemoteModule(id, modulePath)`:
  fetch `${baseUrl}/version.json` → load `${baseUrl}/remoteEntry.js` →
  `container.init(host share scope)` → `container.get(modulePath)` → `factory()`.
  Replaces webpack's build-time `remotes`, so the host's `ModuleFederationPlugin`
  now declares `shared` but **no** `remotes`.
- **Skew is a warn, not a block** — the loader compares the manifest's `react`
  major against the host's and `console.warn`s, but still loads the remote.

**Amendment (2026-12-20):** the deferred `?v=<version>` cache-buster is now
implemented. `remoteEntry.js` is fetched as `remoteEntry.js?v=<commit>` — the
git SHA baked into `version.json` by `write-version-json.mjs` — and cached as
immutable per commit (`Cache-Control: public, max-age=31536000, immutable`, with
the query string in CloudFront's cache key). `version.json` stays `no-cache` as
the fresh pointer the host reads to learn *which* commit to load. Rollback =
redeploy from git (single version per remote; no versioned prefixes).

## Consequences

### Positive
- Remote releases are picked up without a host rebuild (version read at runtime).
- `version.json` doubles as a self-describing contract (incl. the `react` major)
  — skew is visible *before* the remote renders.
- Each remote team owns its `version.json`; no central manifest to coordinate.

### Negative / Trade-offs
- More runtime machinery: the loader must replicate webpack's native
  remote-loading semantics by hand — specifically the share scope, which webpack
  5.114 exposes as `__webpack_require__.S` / `__webpack_require__.I` (not the
  `__webpack_share_scopes__` globals in older docs). Verified against the
  generated runtime.
- Concurrent lazy imports of the *same* remote (e.g. two exposed modules) must
  be deduped — otherwise `remoteEntry.js` loads twice, resetting the container's
  share scope and silently breaking the singleton (observed as a flaky
  "Invalid hook call"). Fixed by caching the script-load and init promises.

### Mitigations
- `loadContainer` / `initContainer` dedupe via shared promises (script + init).
- `container.init` failure degrades to a console warning instead of crashing the
  lazy load (the ErrorBoundary remains the final line of defense).
- The `?v=` cache-buster is a follow-up, gated on the CloudFront change.
