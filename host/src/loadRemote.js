// Dynamic remote loader. Replaces webpack's build-time `remotes` config with a
// runtime registry + per-remote version.json, so the host never rebuilds when a
// remote releases — the *version* (and the React contract) is read at runtime.
//
// Flow per module: fetch `${baseUrl}/version.json` -> load `${baseUrl}/remoteEntry.js`
// -> container.init(host share scope) -> container.get(modulePath) -> factory().

const registry = process.env.REMOTES_REGISTRY;

const manifestPromises = {};
const scriptPromises = {};
const initPromises = {};

function loadScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${url}`));
    document.head.appendChild(script);
  });
}

function reactMajor(version) {
  const match = String(version).match(/\d+/);
  return match ? Number(match[0]) : null;
}

// Fetches and caches a remote's version.json (self-description: version + react).
// The promise is cached (not just the result) so concurrent imports dedupe.
async function getManifest(id) {
  if (manifestPromises[id]) return manifestPromises[id];
  const reg = registry.find((r) => r.id === id);
  if (!reg) throw new Error(`Remote "${id}" is not in the registry`);
  manifestPromises[id] = (async () => {
    const res = await fetch(`${reg.baseUrl}/version.json`);
    if (!res.ok) throw new Error(`version.json unreachable for "${id}" (${res.status})`);
    const manifest = await res.json();
    if (manifest.id && manifest.id !== id) {
      throw new Error(`Remote "${id}" claims to be "${manifest.id}" — contract mismatch`);
    }
    // Fail-fast (non-blocking) skew signal: warn, don't block the load.
    const hostMajor = reactMajor(process.env.REACT_VERSION);
    const remoteMajor = reactMajor(manifest.react);
    if (hostMajor !== null && remoteMajor !== null && hostMajor !== remoteMajor) {
      console.warn(
        `[mf] ${id} declares react ${manifest.react} but the host runs ${process.env.REACT_VERSION} — version skew`
      );
    }
    return manifest;
  })();
  return manifestPromises[id];
}

// Loads (once) a remote's remoteEntry.js and returns its container. Deduped so
// concurrent imports of the same remote share one script load — executing
// remoteEntry.js twice would reset the container's share scope and break sharing.
async function loadContainer(id, baseUrl, commit) {
  if (window[id]) return window[id];
  if (!scriptPromises[id]) {
    // ?v=<commit> turns remoteEntry.js into an immutable-per-commit URL, so a new
    // deploy is a new URL (no revalidation). CloudFront keys the cache on the query
    // string; 'unknown' (no git) falls back to the bare URL.
    const bust = commit && commit !== 'unknown' ? `?v=${commit}` : '';
    scriptPromises[id] = loadScript(`${baseUrl}/remoteEntry.js${bust}`).then(() => {
      if (!window[id]) throw new Error(`Container "${id}" not found after loading remoteEntry.js`);
      return window[id];
    });
  }
  return scriptPromises[id];
}

// Initializes (once) a container against the host's share scope, so a singleton
// remote consumes the host's React rather than bundling a second copy.
// webpack 5 exposes the share scope on the module require function
// (__webpack_require__.S), not as a global — verified against webpack 5.114.
function initContainer(id, container) {
  if (!container.init) return Promise.resolve();
  if (initPromises[id]) return initPromises[id];
  // Set the promise synchronously so concurrent imports share one init.
  initPromises[id] = (async () => {
    if (typeof __webpack_require__.I === 'function') {
      await __webpack_require__.I('default');
    }
    const shareScope =
      typeof __webpack_require__.S !== 'undefined' ? __webpack_require__.S.default : undefined;
    try {
      await container.init(shareScope);
    } catch (err) {
      // Already initialized with a different scope — degrade to the remote's own
      // scope (no singleton) rather than crash the lazy load.
      console.warn(`[mf] ${id} could not join the host share scope: ${err.message}`);
    }
  })();
  return initPromises[id];
}

// Loads a remote's container (remoteEntry.js) and returns its module namespace.
export async function loadRemoteModule(id, modulePath) {
  const reg = registry.find((r) => r.id === id);
  if (!reg) throw new Error(`Remote "${id}" is not in the registry`);

  const manifest = await getManifest(id); // version check + cache-buster

  const container = await loadContainer(id, reg.baseUrl, manifest.commit);
  await initContainer(id, container);

  const factory = await container.get(modulePath);
  return factory();
}
