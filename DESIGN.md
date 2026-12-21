# DESIGN — Module Federation Reference

## Goals

- Prove the full MF setup: host + 3 remotes, cross-origin, deployed.
- Demonstrate the *production* considerations, not just the happy path:
  deep-linking, pitfalls, state management, and version skew (deployed live §2).

## Non-goals

- Not a real product — a reference for how I'd set up and reason about MF.
- Not a framework comparison (single-spa, qiankun, Piral, etc. are out of scope).

## Alternatives considered

| Option | Chosen? | Rationale |
|---|---|---|
| **Webpack 5 Module Federation** | ✅ | Native, framework-agnostic, runtime composition, no extra framework. |
| single-spa / qiankun | ❌ | Adds a framework on top; MF gives the same runtime composition directly. |
| iframes | ❌ | Simplest, but kills shared UI, routing, and a11y across boundaries. |
| Vercel (3 projects) | ❌ | Faster to stand up, but S3+CloudFront demonstrates the AWS deploy path this repo exists to show. |
| **AWS S3 + CloudFront + Terraform** | ✅ | Matches a real "modernize to AWS" story; reuses the IaC pattern. |

## 1. Host + 3 remotes

Three remotes prove **composition of independently-deployed apps** — the actual
micro-frontends value. One remote would read as a toy. The third remote
(`remote-react18`) runs React 18 to exercise version skew live (see §2).

## 2. Version skew (remote's React ≠ host's React) — now deployed live

The #1 real MF failure. `remote-react18` runs React 18 against the React 19 host
and demonstrates both outcomes via a build-time toggle (ADR-0006):

- **`singleton` (default, deployed):** `react` shared as a singleton → the host's
  React 19 wins, the remote reuses it, and the component's `React.version` shows
  `19.x.x` — proving the negotiation. Webpack logs an "Unsatisfied version" warning.
- **`isolated` (`VERSION_SKEW_MODE=isolated npm run build`):** `react` not shared →
  the remote bundles React 18, two React instances load, and the component's hook
  call throws "Invalid hook call" — caught by the host's error boundary.

The config that enforces a version range:

```js
shared: {
  react: { singleton: true, requiredVersion: '^19.0.0' },
  'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
}
```

Three outcomes, depending on config:

| Config | Behavior when remote is React 18, host is 19 |
|---|---|
| `singleton: true` (no strict) | Host's React 19 wins; remote reuses it; Webpack logs a version warning. |
| `singleton: true, strictVersion: true` | Build throws — fails fast instead of silently mismatching. |
| no `singleton` | Two React copies load → "invalid hook call" / broken context. |

## 3. Deep-linking

MF provides **no routing**. Deep-linking into a remote's route requires one of:

1. **Host-owned route manifest** — the host's router knows remote routes and
   mounts the right remote per URL.
2. **Remote-owned router** — each remote mounts its own router under a base path
   (e.g. `/remote-a/*`), and the host delegates that path to it.

**Pitfall:** without a shared routing layer, deep links 404 on refresh — the host
serves `/` for everything and doesn't know the remote's route.

## 4. Pitfalls

1. **Version skew / "two Reacts"** — solve with `singleton` (see §2).
2. **No shared state** — each app owns its own (see §5).
3. **CSS collisions** — style leakage across apps; scoped styles / CSS Modules.
4. **Runtime blast radius** — a downed `remoteEntry.js` breaks the host → error boundaries.
5. **Async loading UX** — `Suspense` + loading/error states.
6. **Bundle duplication** — wrong `shared` config bundles React twice.
7. **Contract drift** — a remote renaming an export breaks the host (no compile-time check).
8. **TypeScript types aren't federated** — needs `@module-federation/typescript`.
9. **Security/trust** — loading code from another origin at runtime is a trust boundary.

## 5. State management between host and remotes

MF shares **no state by default**. In order of preference:

1. **Isolate state per app** — each micro-frontend owns its own state.
2. **Props** — the host passes data into the exposed component.
3. **Browser `CustomEvent`s** — for cross-app notifications.
4. **URL / query params** — for shareable, bookmarkable state.
5. *(Avoid)* a shared Redux/Zustand store via `shared` — works, but reintroduces
   the coupling MF was meant to remove.

The demo shows #1–#3 (isolated state, props into remotes — including the `user`
profile — and a `CustomEvent` example).

### Login user — the credential is a cookie, not state

The case people most often reach for a shared store is the **logged-in user**.
That's a category error. The *session* is a **credential** — a cookie (or a Bearer
token) the browser attaches to every request automatically — shared over HTTP,
not through React. The *profile* (name/avatar/permissions) is ordinary data:

- The **host** fetches `/me` once (the cookie rides along via
  `credentials: 'include'`) and owns the profile — `useUser()` in the host.
- The host passes `user` to each remote as a **prop** (`<RemotePanel user={user} />`).
- A remote never touches auth — it just renders the `user` it's given.

The demo shows this: `useUser()` fetches a mock `me.json` (no backend), and the
`user` profile is prop-drilled into `RemotePanel`, which displays "Logged in as …".

## 6. remoteEntry.js caching & deployment patterns

### The problem

`remoteEntry.js` has a **fixed name**, but its **content changes every deploy**.
Same URL + new content = stale cache. Every other file is content-hashed and
immutable. The mutable files — `remoteEntry.js`, `version.json`, `index.html` —
need explicit cache handling (below).

### Cache strategy (implemented in `terraform/main.tf`)

| File | Treatment |
|---|---|
| `remoteEntry.js?v=<commit>` | `Cache-Control: public, max-age=31536000, immutable` + query-string cache key |
| `version.json` | `Cache-Control: no-cache` + CloudFront cache policy TTL 0 |
| `index.html` | `Cache-Control: no-cache` + CloudFront cache policy TTL 0 |
| `main.<hash>.js` + chunks | immutable (content-hashed URLs, default TTL) |

`remoteEntry.js` is cache-busted with `?v=<commit>` — the git SHA baked into
`version.json` by `write-version-json.mjs`. A new commit is a new URL, so the
browser/CloudFront cache it as immutable for a year instead of revalidating.
`version.json` stays `no-cache` because it is the fresh *pointer* the host reads
to learn which commit to load.

### Advanced pattern 1 — versioned remote URLs

Deploy each remote under a versioned path:
`https://cdn/remote-a/1.2.3/remoteEntry.js`. A new remote version is a **new
URL**, so there is never staleness — no invalidation, no revalidation.

- **Cost:** the host must point at the new version URL (rebuild the host, or read
  the version from a config).
- **Fit:** good when remote releases are infrequent and coordinated.

### Advanced pattern 2 — dynamic remotes / runtime manifest — **now implemented** (ADR-0007)

Don't hardcode remote URLs in the webpack config. Instead each app ships a
self-describing **`version.json`** (`{ version, name, id, react, commit }`), and the host
resolves the *version* at runtime while keeping the *base URL* static:

```js
// host/src/loadRemote.js — load a remote whose version is read at runtime
export async function loadRemoteModule(id, modulePath) {
  const { baseUrl } = registry.find((r) => r.id === id);
  const manifest = await (await fetch(`${baseUrl}/version.json`)).json(); // { react, ... }
  if (!window[id]) await loadScript(`${baseUrl}/remoteEntry.js?v=${manifest.commit}`);
  await __webpack_require__.I('default');                       // init host share scope
  await window[id].init(__webpack_require__.S.default);         // join the singleton
  const factory = await window[id].get(modulePath);
  return factory();
}
```

- **Win:** remotes deploy independently; the host picks up new versions without
  a rebuild (the version is read from `version.json` at runtime). The `react`
  field enables a fail-fast skew check (warn, not block) — see ADR-0007.
- **Cost:** more runtime machinery — the loader replicates webpack's native
  remote-loading semantics (share scope = `__webpack_require__.S`/`.I` in
  webpack 5.114), plus dedup of concurrent loads and error handling.
- **Fit:** the "correct" architecture at scale, when teams ship independently.

