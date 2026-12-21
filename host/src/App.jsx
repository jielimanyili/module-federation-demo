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

const cardStyle = {
  border: '2px dashed #78716c',
  borderRadius: 8,
  margin: 12,
  maxWidth: 420,
  background: '#17171b',
  boxShadow: '0 4px 12px -2px rgba(0, 0, 0, 0.45)',
  overflow: 'hidden',
};
const headerStyle = {
  background: '#0c0a09',
  color: '#f5f5f4',
  padding: '8px 14px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};
const titleStyle = {
  fontFamily: '"Iowan Old Style", Palatino, Georgia, serif',
  fontWeight: 600,
  letterSpacing: 0.2,
};
const badgeStyle = {
  fontSize: '0.75em',
  fontWeight: 500,
  background: 'rgba(251, 191, 36, 0.18)',
  padding: '2px 8px',
  borderRadius: 10,
};

function LoadErrorCard({ name }) {
  return (
    <section style={cardStyle}>
      <div style={headerStyle}>
        <span style={titleStyle}>{name}</span>
        <span style={badgeStyle}>⚠️ unreachable</span>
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
        <span style={badgeStyle}>⚠️ two Reacts</span>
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
        <span style={badgeStyle}>⚠️ running React {process.env.REACT_VERSION}</span>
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
    color: isActive ? '#f5f5f4' : '#a8a29e',
    fontWeight: isActive ? 600 : 400,
    textDecoration: 'none',
    borderBottom: isActive ? '3px solid #fbbf24' : '3px solid transparent',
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
      <h2 style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', fontSize: '1.6rem', fontWeight: 600 }}>Home</h2>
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
      <header style={{ background: '#17171b', color: '#f5f5f4', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <strong style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, "Times New Roman", serif', fontSize: '1.3em', letterSpacing: 0.2 }}>Host</strong>
          <span style={{ opacity: 0.55, fontSize: '0.92em' }}>— Module Federation demo</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '0.85em', fontWeight: 500, opacity: 0.9 }}>{user ? `👤 ${user.name}` : '…'}</span>
          <span style={{ fontSize: '0.75em', fontWeight: 500, background: 'rgba(255, 255, 255, 0.12)', padding: '2px 8px', borderRadius: 10 }}>React {process.env.REACT_VERSION}</span>
        </div>
      </header>
      <nav style={{ padding: '0 20px', borderBottom: '1px solid #2a2a30', background: '#17171b', display: 'flex' }}>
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
      <main style={{ padding: 16, background: '#0e0e11' }}>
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
