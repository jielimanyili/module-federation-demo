# Module Federation Reference — Micro-Frontends Demo

A minimal, **deployed** reference for Webpack 5 Module Federation: one **host**
consuming three **independently-deployed remotes**, with deep-linking, pitfalls,
state management, and version-skew analysis documented — not just "hello world."

Built to demonstrate the *real* considerations of running Module Federation in
production: cross-origin runtime loading, shared singletons, and the tradeoffs.

## What this demonstrates

- **Host + 3 remotes**, each built and deployed independently.
- **Cross-origin runtime loading** — the host fetches `remoteEntry.js` from another origin.
- **Dynamic remotes** — each app ships a `version.json`; the host reads each remote's version at runtime (no host rebuild on remote release) — see ADR-0007.
- **Cache-busting** — `remoteEntry.js` is fetched as `remoteEntry.js?v=<commit>` (git SHA), so a new deploy is a new immutable URL (see DESIGN.md §6).
- **Shared `react` / `react-dom` as singletons** (the "one React" guarantee).
- **Lazy loading** (`React.lazy`) + `Suspense` + error boundary.
- **Version skew** — a React 18 remote vs the React 19 host, demonstrated live (DESIGN.md §2).
- **Deep-linking, pitfalls, and state management** — documented in `DESIGN.md`.

## Repo structure

```
module-federation-demo/
├── host/                 # consumes three remotes (lazy + Suspense + error boundary)
├── remote-a/             # exposes a component; singleton shared react
├── remote-b/             # second remote
├── remote-react18/       # React 18 remote — live version-skew demo
├── terraform/            # S3 + CloudFront + CORS (IaC)
├── scripts/              # build-time version.json generator
├── e2e/                  # Puppeteer runtime checks (version-skew)
├── ARCHITECTURE.md       # topology + runtime flow + deployment diagram
├── DESIGN.md             # goals, alternatives, and the depth sections
└── docs/adr/             # decision records
```

## Run locally

```bash
# terminal 1 — remote-a (port 3002)
cd remote-a && npm install && npm start

# terminal 2 — remote-b (port 3003)
cd remote-b && npm install && npm start

# terminal 3 — remote-react18 (port 3004)
cd remote-react18 && npm install && npm start

# terminal 4 — host (port 3001)
cd host && npm install && npm start
```

Open http://localhost:3001. The host lazy-loads `Button` from remote-a and the
second component from remote-b at runtime.

## Deploy (AWS S3 + CloudFront + Terraform)

One command: **`./deploy.sh`** — applies Terraform, builds with content-hashed
filenames, and uploads to S3. See [docs/deploy.md](docs/deploy.md) for the manual
two-phase process and Terraform usage.

## Production build

`npm run build` emits minified, content-hashed assets. Two webpack optimizations
are disabled because they silently break MF (see ARCHITECTURE.md): scope hoisting
(`concatenateModules: false`) and terser name mangling (`mangle: false`).

## Design documents

- [ARCHITECTURE.md](ARCHITECTURE.md) — topology, runtime flow, deployment.
- [DESIGN.md](DESIGN.md) — goals, alternatives, version skew, deep-linking, pitfalls, state, caching.
- [docs/adr/](docs/adr/) — decision records.
