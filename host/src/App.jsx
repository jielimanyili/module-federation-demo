import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import ErrorBoundary from './ErrorBoundary';
import useRemoteHealth from './useRemoteHealth';
import { loadRemoteModule } from './loadRemote';
import useUser from './useUser';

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
    <ErrorBoundary fallback={<div style={{ color: 'crimson' }}>Remote failed to load.</div>}>
      <Suspense fallback={<div>Loading remote…</div>}>{children}</Suspense>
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

const SANS = "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const cardStyle = {
  border: '1px solid #1e293b',
  borderRadius: 12,
  margin: 14,
  maxWidth: 440,
  background: '#11192c',
  boxShadow: '0 12px 32px -12px rgba(0, 0, 0, 0.6)',
  overflow: 'hidden',
};
const headerStyle = {
  background: '#0b101d',
  color: '#f8fafc',
  padding: '10px 16px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  borderBottom: '1px solid #1e293b',
};
const titleStyle = {
  fontFamily: SANS,
  fontWeight: 600,
  letterSpacing: -0.01,
};
const baseBadge = {
  fontFamily: MONO,
  fontSize: '0.72em',
  fontWeight: 500,
  padding: '2px 10px',
  borderRadius: 999,
};
const neutralBadge = { ...baseBadge, color: '#cbd5e1', border: '1px solid rgba(148, 163, 184, 0.28)', background: 'rgba(148, 163, 184, 0.08)' };
const warnBadge = { ...baseBadge, color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.35)', background: 'rgba(251, 191, 36, 0.1)' };
const errorBadge = { ...baseBadge, color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.35)', background: 'rgba(248, 113, 113, 0.1)' };

function LoadErrorCard({ name }) {
  return (
    <section style={cardStyle}>
      <div style={headerStyle}>
        <span style={titleStyle}>{name}</span>
        <span style={errorBadge}>⚠️ unreachable</span>
      </div>
      <div style={{ padding: 14 }}>
        <p style={{ margin: 0, color: '#d6d3d1' }}>
          <code>remoteEntry.js</code> could not be fetched — the host degrades this region instead of crashing.
        </p>
      </div>
    </section>
  );
}

function TwoReactsCard() {
  return (
    <section style={cardStyle}>
      <div style={headerStyle}>
        <span style={titleStyle}>Remote React 18</span>
        <span style={errorBadge}>⚠️ two Reacts</span>
      </div>
      <div style={{ padding: 14 }}>
        <p style={{ margin: 0, color: '#d6d3d1' }}>
          Built without <code>singleton</code> sharing, so it loaded a second React instance
          and its hook call failed. Fix: share <code>react</code> as a singleton.
        </p>
      </div>
    </section>
  );
}

function RegressionCard() {
  return (
    <section style={cardStyle}>
      <div style={headerStyle}>
        <span style={titleStyle}>Remote React 18 — Legacy API</span>
        <span style={warnBadge}>⚠️ running React {process.env.REACT_VERSION}</span>
      </div>
      <div style={{ padding: 14 }}>
        <p style={{ margin: 0, color: '#d6d3d1' }}>
          <strong style={{ color: '#f5f5f4' }}>Regression:</strong> this remote calls{' '}
          <code>React.createFactory</code>, removed in React 19. Built for 18, running on 19 —
          it throws even though the singleton "succeeded."
        </p>
      </div>
    </section>
  );
}

function navLinkStyle(isActive, ok = true) {
  return {
    padding: '12px 14px',
    color: isActive ? '#f8fafc' : '#94a3b8',
    fontWeight: isActive ? 600 : 400,
    textDecoration: 'none',
    borderBottom: isActive ? '3px solid #38bdf8' : '3px solid transparent',
    opacity: ok ? 1 : 0.4,
    pointerEvents: ok ? 'auto' : 'none',
  };
}

// Wraps the version-skew remote. On a load failure show "unreachable"; on the real
// render error (two Reacts -> Invalid hook call) show the version-skew explanation.
function VersionSkewDemo() {
  return (
    <ErrorBoundary fallback={(error) => (isLoadError(error) ? <LoadErrorCard name="Remote React 18" /> : <TwoReactsCard />)}>
      <Suspense fallback={<div>Loading remote-react18…</div>}>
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
      <Suspense fallback={<div>Loading remote-react18…</div>}>
        <RemoteLegacyApi />
      </Suspense>
    </ErrorBoundary>
  );
}

function Home({ user }) {
  return (
    <div>
      <h2 style={{ fontFamily: SANS, fontSize: '1.6rem', fontWeight: 600, color: '#f8fafc' }}>Home</h2>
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

  const links = [
    { to: '/a', name: 'remoteA', label: 'Remote A' },
    { to: '/b', name: 'remoteB', label: 'Remote B' },
    { to: '/skew', name: 'remoteReact18', label: 'Remote React 18' },
  ];

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <header style={{ background: '#0b101d', color: '#f8fafc', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #1e293b' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <strong style={{ fontFamily: SANS, fontSize: '1.3em', letterSpacing: -0.01 }}>Host</strong>
          <span style={{ opacity: 0.55, fontSize: '0.92em' }}>— Module Federation demo</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '0.85em', fontWeight: 500, opacity: 0.9 }}>{user ? `👤 ${user.name}` : '…'}</span>
          <span style={neutralBadge}>React {process.env.REACT_VERSION}</span>
        </div>
      </header>
      <nav style={{ padding: '0 20px', borderBottom: '1px solid #1e293b', background: '#0b101d', display: 'flex' }}>
        <NavLink to="/" end style={({ isActive }) => navLinkStyle(isActive)}>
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
              style={({ isActive }) => navLinkStyle(isActive, ok)}
            >
              {l.label}
              {s !== 'ok' ? ` (${statusLabel(s)})` : ''}
            </NavLink>
          );
        })}
      </nav>
      <main style={{ padding: 20, background: '#0d1322' }}>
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
    </BrowserRouter>
  );
}
