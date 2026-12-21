# ARCHITECTURE — Module Federation Reference

## Topology

One **host** consumes three **remotes**. Each app is a separate Webpack 5 build,
deployed to its own origin.

```
                ┌───────────────────┐
                │       host         │  (react 19, react-router)
                └─────────┬─────────┘
        remotes:          │  loadRemoteModule()
        ┌─────────────────┼───────────────────────┐
        ▼                 ▼                       ▼
┌───────────────┐ ┌───────────────┐ ┌──────────────────────┐
│    remote-a    │ │    remote-b    │ │   remote-react18     │
│  exposes      │ │  exposes      │ │  exposes VersionSkew  │
│  Button       │ │  Panel        │ │  + LegacyApi          │
│  (react 19)   │ │  (react 19)   │ │  (react 18)           │
└───────────────┘ └───────────────┘ └──────────────────────┘
```

## Runtime flow

1. Each remote publishes `remoteEntry.js` — a manifest of its `exposes` modules —
   plus a `version.json` (`{ version, name, id, react, commit }`).
2. The host ships a **registry** of `id → baseUrl` (stable identity) and reads each
   remote's *version* from `version.json` at runtime (dynamic remotes — ADR-0007).
3. `loadRemoteModule(id, modulePath)` fetches `version.json`, then loads
   `remoteEntry.js?v=<commit>` (the git SHA from `version.json`), then
   `container.get(modulePath)`.
4. `React.lazy(() => loadRemoteModule('remoteA', './Button'))` loads on demand.
5. `shared` dependencies are negotiated: with `singleton: true`, the host's
   `react`/`react-dom` instance wins, and the remote reuses it (no second React).

## Shared / singleton semantics

`shared: { react: { singleton: true, eager: true }, 'react-dom': { singleton: true, eager: true } }`

- **`singleton: true`** — only one React instance ever loads (no "invalid hook call").
- **`eager: true`** — bundle React into the entry. With `eager: false`, webpack 5.x
  does not emit the deferred shared-module chunks, so the entry never resolves.
- **Version skew** — the deployed `remote-react18` runs React 18 against the
  React 19 host (see DESIGN.md §2 / ADR-0006). The host omits `requiredVersion`;
  the remote declares `requiredVersion: '^18.0.0'`, so the host's React 19 wins
  and webpack logs an "Unsatisfied version" warning.

## Production build (the terser gotcha)

Webpack production mode silently breaks the MF shared-module runtime unless two
optimizations are disabled:

```js
optimization: {
  minimize: true,
  concatenateModules: false, // scope hoisting breaks MF
  minimizer: [
    new TerserPlugin({ terserOptions: { mangle: false } }), // name mangling breaks MF
  ],
}
```

Symptom: blank page (empty `#root`) with **no console errors** — the entry runs
but the shared-module init fails silently. Output stays minified (compression
on, names preserved).

## Cross-origin + CORS

Because the host fetches `remoteEntry.js` and `version.json` from a *different
origin*, each remote must serve CORS headers:

```
Access-Control-Allow-Origin: *
```

This is a CloudFront **response headers policy** (`cors` in `terraform/main.tf`),
applied at the edge with `origin_override = true` — the bucket stays private,
reached only via Origin Access Control.

## Deployment topology (AWS)

```
remote-a       → S3 bucket → CloudFront → https://dXXXX.cloudfront.net/remoteEntry.js
remote-b       → S3 bucket → CloudFront → https://dYYYY.cloudfront.net/remoteEntry.js
remote-react18 → S3 bucket → CloudFront → https://dWWWW.cloudfront.net/remoteEntry.js
host           → S3 bucket → CloudFront → https://dZZZZ.cloudfront.net/
                         ↑ host registry points at the three CloudFront base URLs
```

Four buckets + four distributions = four independent deploy targets. Provisioned
with Terraform (`terraform/`), so the whole thing is IaC.

Caching (see DESIGN.md §6): `main.<hash>.js` + chunks are content-hashed
(immutable); `remoteEntry.js` is fetched as `remoteEntry.js?v=<commit>` (immutable
per commit); `version.json` + `index.html` are `Cache-Control: no-cache` (the
fresh pointers).

## Error handling

Remote modules load over the network and can fail, so the host wraps every
remote in `Suspense` + an error boundary — a downed `remoteEntry.js` degrades
that one region instead of crashing the host.
