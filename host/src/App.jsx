import React, { lazy, Suspense, useState, useRef, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import ErrorBoundary from './ErrorBoundary';
import useRemoteHealth from './useRemoteHealth';
import { loadRemoteModule } from './loadRemote';
import useUser from './useUser';
import ArchitectureDiagram from './ArchitectureDiagram';

const REMOTES = process.env.REMOTES_REGISTRY;

// Lazily load remote modules at runtime via the dynamic loader (version.json ->
// remoteEntry.js -> container.get). No build-time `remotes` config here.
const RemoteButton = lazy(() => loadRemoteModule('remoteA', './Button'));
const RemotePanel = lazy(() => loadRemoteModule('remoteB', './Panel'));
const RemoteVersionSkew = lazy(() => loadRemoteModule('remoteReact18', './VersionSkew'));
const RemoteLegacyApi = lazy(() => loadRemoteModule('remoteReact18', './LegacyApi'));

// Every remote is wrapped in Suspense (async load) + an ErrorBoundary (failure).
function Remote({ children }) {
  return (
    <ErrorBoundary fallback={<div className="text-red-400">Remote failed to load.</div>}>
      <Suspense fallback={<div className="text-slate-400">Loading remote…</div>}>{children}</Suspense>
    </ErrorBoundary>
  );
}

function statusLabel(status) {
  if (status === 'checking') return 'checking…';
  if (status === 'down') return 'down';
  return '';
}

// Distinguish "the remote didn't load" (remoteEntry.js unreachable) from a real
// render error inside the remote, so the boundary shows the right fallback.
function isLoadError(error) {
  const msg = String((error && error.message) || error || '');
  return /dynamically imported|Loading chunk|Failed to fetch|ChunkLoadError|Cannot find module/i.test(msg);
}

const CARD = 'border border-slate-800 rounded-xl my-3.5 max-w-[440px] bg-[#11192c] shadow-2xl overflow-hidden';
const CARD_HEADER = 'bg-[#0b101d] text-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-800';
const CARD_TITLE = 'font-semibold';
const CODE = 'font-mono text-sky-400';
const BADGE_BASE = 'font-mono text-xs font-medium px-2.5 py-0.5 rounded-full border';
const BADGE_NEUTRAL = `${BADGE_BASE} text-slate-300 border-slate-600 bg-slate-800/50`;
const BADGE_WARN = `${BADGE_BASE} text-amber-400 border-amber-500/40 bg-amber-500/10`;
const BADGE_ERROR = `${BADGE_BASE} text-red-400 border-red-500/40 bg-red-500/10`;
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

function LoadErrorCard({ name }) {
  return (
    <section className={CARD}>
      <div className={CARD_HEADER}>
        <span className={CARD_TITLE}>{name}</span>
        <span className={BADGE_ERROR}>⚠️ unreachable</span>
      </div>
      <div className="p-4">
        <p className="text-slate-300">
          <code className={CODE}>remoteEntry.js</code> could not be fetched — the host degrades this region instead of crashing.
        </p>
      </div>
    </section>
  );
}

function TwoReactsCard() {
  return (
    <section className={CARD}>
      <div className={CARD_HEADER}>
        <span className={CARD_TITLE}>Remote React 18</span>
        <span className={BADGE_ERROR}>⚠️ two Reacts</span>
      </div>
      <div className="p-4">
        <p className="text-slate-300">
          Built without <code className={CODE}>singleton</code> sharing, so it loaded a second React instance
          and its hook call failed. Fix: share <code className={CODE}>react</code> as a singleton.
        </p>
      </div>
    </section>
  );
}

function RegressionCard() {
  return (
    <section className={CARD}>
      <div className={CARD_HEADER}>
        <span className={CARD_TITLE}>Remote React 18 — Legacy API</span>
        <span className={BADGE_WARN}>⚠️ running React {process.env.REACT_VERSION}</span>
      </div>
      <div className="p-4">
        <p className="text-slate-300">
          <strong className="text-slate-50">Regression:</strong> this remote calls{' '}
          <code className={CODE}>React.createFactory</code>, removed in React 19. Built for 18, running on 19 —
          it throws even though the singleton "succeeded."
        </p>
      </div>
    </section>
  );
}

function HowItWasBuilt() {
  const items = [
    { t: 'Shared singletons', d: 'react / react-dom shared as singletons — one React. A React 18 remote proves the version-skew failure mode (ADR-0006).' },
    { t: 'Dynamic remotes', d: 'Each app ships a version.json; the host reads the version at runtime — no host rebuild on a remote release (ADR-0007).' },
    { t: 'Cache-busting', d: 'remoteEntry.js?v=<git-commit> (immutable per commit); version.json + index.html stay no-cache as the pointer.' },
    { t: 'Failure isolation', d: 'Suspense + error boundaries that distinguish "unreachable" from "rendered but crashed".' },
    { t: 'No shared state', d: 'Props / events / URL only. Login user = cookie → /me → prop, not a federated store (ADR-0004).' },
    { t: 'Cross-origin', d: 'CORS via a CloudFront response-headers policy + Origin Access Control on private buckets.' },
    { t: 'Webpack gotchas', d: 'concatenateModules: false + mangle: false — else the shared-module runtime silently breaks.' },
  ];
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={it.t} className="rounded-lg border border-slate-800 bg-[#0b101d] p-3">
          <div className="text-sm font-semibold text-slate-50">{i + 1}. {it.t}</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{it.d}</p>
        </div>
      ))}
      <div className="text-xs text-slate-400">
        Repo:{' '}
        <a href="https://github.com/jielimanyili/module-federation-demo" target="_blank" rel="noreferrer" className="text-sky-400 underline">
          github.com/jielimanyili/module-federation-demo
        </a>
        {' · '}Decisions: <code className={CODE}>docs/adr/</code> (0001–0007)
      </div>
    </div>
  );
}

function navLinkClass(isActive, ok = true) {
  return `px-3.5 py-3 text-sm no-underline ${
    isActive
      ? 'text-slate-50 font-semibold border-b-[3px] border-sky-400'
      : 'text-slate-400 border-b-[3px] border-transparent'
  } ${ok ? '' : 'opacity-40 pointer-events-none'}`;
}

// Wraps the version-skew remote. On a load failure show "unreachable"; on the real
// render error (two Reacts -> Invalid hook call) show the version-skew explanation.
function VersionSkewDemo() {
  return (
    <ErrorBoundary fallback={(error) => (isLoadError(error) ? <LoadErrorCard name="Remote React 18" /> : <TwoReactsCard />)}>
      <Suspense fallback={<div className="text-slate-400">Loading remote-react18…</div>}>
        <RemoteVersionSkew />
      </Suspense>
    </ErrorBoundary>
  );
}

// Wraps the legacy-API remote. On a load failure show "unreachable"; on the real
// render error (React.createFactory removed in 19) show the regression explanation.
function LegacyApiDemo() {
  return (
    <ErrorBoundary fallback={(error) => (isLoadError(error) ? <LoadErrorCard name="Remote React 18 — Legacy API" /> : <RegressionCard />)}>
      <Suspense fallback={<div className="text-slate-400">Loading remote-react18…</div>}>
        <RemoteLegacyApi />
      </Suspense>
    </ErrorBoundary>
  );
}

function Home({ user }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold text-slate-50">Home</h2>
      <ArchitectureDiagram />
      <p>Loaded at runtime from separate origins:</p>
      <Remote>
        <RemoteButton label="Button from remote-a" onClick={() => console.log('clicked')} />
      </Remote>
      <Remote>
        <RemotePanel user={user} />
      </Remote>
      <VersionSkewDemo />
      <LegacyApiDemo />
    </div>
  );
}

export default function App() {
  const health = useRemoteHealth(REMOTES);
  const user = useUser(); // host owns the session profile (cookie -> /me -> prop)
  const [showHow, setShowHow] = useState(false);
  const drawerRef = useRef(null);
  const triggerRef = useRef(null);

  // ESC to close + focus trap while the "How I built this" drawer is open.
  useEffect(() => {
    if (!showHow) return;

    const drawer = drawerRef.current;
    drawer?.querySelector('button')?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowHow(false);
        return;
      }
      if (e.key !== 'Tab' || !drawer) return;

      const focusables = Array.from(drawer.querySelectorAll(FOCUSABLE));
      if (focusables.length === 0) return;
      const firstEl = focusables[0];
      const lastEl = focusables[focusables.length - 1];
      const active = document.activeElement;

      // If focus escaped the drawer, pull it back in.
      if (!drawer.contains(active)) {
        e.preventDefault();
        firstEl.focus();
        return;
      }
      if (e.shiftKey && active === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && active === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      triggerRef.current?.focus();
    };
  }, [showHow]);

  const links = [
    { to: '/a', name: 'remoteA', label: 'Remote A' },
    { to: '/b', name: 'remoteB', label: 'Remote B' },
    { to: '/skew', name: 'remoteReact18', label: 'Remote React 18' },
  ];

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <header className="bg-[#0b101d] text-slate-50 px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-baseline gap-2.5">
          <a
            href="https://webpack.js.org/concepts/module-federation/"
            target="_blank"
            rel="noreferrer"
            title="Module Federation — webpack docs"
            className="text-[1.3em] font-semibold text-slate-50 hover:text-sky-400"
          >
            Module Federation
          </a>
          <span className="text-[0.92em] text-slate-400">Demo</span>
          <span className="font-mono text-xs text-slate-300 border border-slate-600 rounded px-1.5 py-0.5">Host</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[0.85em] font-medium opacity-90">{user ? `👤 ${user.name}` : '…'}</span>
          <span className={BADGE_NEUTRAL}>React {process.env.REACT_VERSION}</span>
          <button
            ref={triggerRef}
            onClick={() => setShowHow((v) => !v)}
            className="font-medium text-sm text-stone-900 bg-sky-400 hover:bg-sky-300 rounded-lg px-4 py-2 cursor-pointer"
          >
            {showHow ? 'Hide how' : 'How I built this'}
          </button>
        </div>
      </header>
      <nav className="px-5 border-b border-slate-800 bg-[#0b101d] flex">
        <NavLink to="/" end className={({ isActive }) => navLinkClass(isActive)}>
          Home
        </NavLink>
        {links.map((l) => {
          const s = health[l.name];
          const ok = s === 'ok';
          return (
            <NavLink
              key={l.to}
              to={l.to}
              onClick={(e) => !ok && e.preventDefault()}
              className={({ isActive }) => navLinkClass(isActive, ok)}
            >
              {l.label}
              {s !== 'ok' ? ` (${statusLabel(s)})` : ''}
            </NavLink>
          );
        })}
      </nav>
      <main className="p-5 bg-[#0d1322]">
        <Routes>
          {/* Deep links mount a remote per route — see DESIGN.md §3. */}
          <Route path="/" element={<Home user={user} />} />
          <Route
            path="/a"
            element={
              <Remote>
                <RemoteButton label="Deep-linked remote-a" />
              </Remote>
            }
          />
          <Route
            path="/b"
            element={
              <Remote>
                <RemotePanel user={user} />
              </Remote>
            }
          />
          <Route path="/skew" element={<VersionSkewDemo />} />
        </Routes>
      </main>

      {/* Slide-in drawer (right -> left) */}
      <div
        onClick={() => setShowHow(false)}
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 ${showHow ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      />
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="How I built this"
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#0d1322] border-l border-slate-800 shadow-2xl transition-transform duration-300 ease-out flex flex-col ${showHow ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#0b101d] shrink-0">
          <div>
            <div className="font-semibold text-slate-50">How I built this</div>
            <div className="font-mono text-[0.7em] text-slate-400 mt-0.5">7 decisions</div>
          </div>
          <button
            onClick={() => setShowHow(false)}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-100 text-xl leading-none px-2 py-1 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">
          <HowItWasBuilt />
        </div>
      </aside>
    </BrowserRouter>
  );
}
