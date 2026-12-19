# ARCHITECTURE — Module Federation Reference

## Topology

One **host** consumes two **remotes**. Each app is a separate Webpack 5 build,
deployed to its own origin.

```
                ┌──────────────┐
                │     host      │  (react 19, react-router)
                └──────┬───────┘
        remotes:        │  runtime import()
        ┌───────────────┼────────────────┐
        ▼                               ▼
┌────────────────┐              ┌────────────────┐
│   remote-a      │              │   remote-b      │
│  exposes Button │              │  exposes Panel  │
│  (react 19)     │              │  (react 19)     │
└────────────────┘              └────────────────┘
```

## Runtime flow

1. Each remote publishes `remoteEntry.js` — a manifest of its `exposes` modules.
2. The host's webpack config lists each remote as `name@url` in `remotes`.
3. At runtime the browser fetches each `remoteEntry.js` over the network.
4. `React.lazy(() => import('remoteA/Button'))` loads the module on demand.
5. `shared` dependencies are negotiated: with `singleton: true`, the host's
   `react`/`react-dom` instance wins, and the remote reuses it (no second React).

## Shared / singleton semantics

`shared: { react: { singleton: true, eager: true }, 'react-dom': { singleton: true, eager: true } }`

- **`singleton: true`** — only one React instance ever loads (no "invalid hook call").
- **`eager: true`** — bundle React into the entry. With `eager: false`, webpack 5.x
  does not emit the deferred shared-module chunks, so the entry never resolves.
- **Version skew** — `requiredVersion` is omitted; the live demo runs one React
  version (see DESIGN.md §2 for the skew analysis — documented, not deployed).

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

Because the host fetches `remoteEntry.js` from a *different origin*, each remote
must serve CORS headers:

```
Access-Control-Allow-Origin: https://<host>.cloudfront.net
```

On S3 this is the bucket CORS config; on CloudFront the `Origin` and
`Access-Control-Request-*` headers are whitelisted so they reach S3 and cache
correctly.

## Deployment topology (AWS)

```
remote-a  → S3 bucket A → CloudFront A → https://dXXXX.cloudfront.net/remoteEntry.js
remote-b  → S3 bucket B → CloudFront B → https://dYYYY.cloudfront.net/remoteEntry.js
host      → S3 bucket C → CloudFront C → https://dZZZZ.cloudfront.net/
                  ↑ remotes config points at the two CloudFront URLs
```

Three buckets + three distributions = three independent deploy targets.
Provisioned with Terraform (`terraform/`), so the whole thing is IaC.

Caching: `main.<hash>.js` + chunks are content-hashed (immutable); `remoteEntry.js`
+ `index.html` are `Cache-Control: no-cache` (CloudFront cache policy TTL 0) —
the only mutable files. See DESIGN.md §6.

## Error handling

Remote modules load over the network and can fail, so the host wraps every
remote in `Suspense` + an error boundary — a downed `remoteEntry.js` degrades
that one region instead of crashing the host.
