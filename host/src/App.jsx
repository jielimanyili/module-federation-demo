import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import ErrorBoundary from './ErrorBoundary';
import useRemoteHealth from './useRemoteHealth';

const REMOTES = [
  { name: 'remoteA', url: process.env.REMOTE_A_ENTRY },
  { name: 'remoteB', url: process.env.REMOTE_B_ENTRY },
  { name: 'remoteReact18', url: process.env.REMOTE_REACT18_ENTRY },
];

// Lazily load remote modules at runtime. This triggers the network fetch of
// each remote's remoteEntry.js and then the exposed component.
const RemoteButton = lazy(() => import('remoteA/Button'));
const RemotePanel = lazy(() => import('remoteB/Panel'));
const RemoteVersionSkew = lazy(() => import('remoteReact18/VersionSkew'));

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

// Dedicated wrapper for the version-skew remote: its error boundary explains the
// "two Reacts" failure specifically, instead of the generic "failed to load".
function VersionSkewDemo() {
  return (
    <ErrorBoundary
      fallback={
        <div style={{ border: '2px dashed crimson', padding: 12, margin: 8 }}>
          <h3>⚠️ Version skew — two Reacts</h3>
          <p>
            This remote (React 18) was built without <code>singleton</code> sharing, so it
            loaded a second React instance and its hook call failed. Fix: share{' '}
            <code>react</code> as a singleton.
          </p>
        </div>
      }
    >
      <Suspense fallback={<div>Loading remote-react18…</div>}>
        <RemoteVersionSkew />
      </Suspense>
    </ErrorBoundary>
  );
}

function Home() {
  return (
    <div>
      <h2>Remotes</h2>
      <p>Loaded at runtime from separate origins:</p>
      <Remote>
        <RemoteButton label="Button from remote-a" onClick={() => console.log('clicked')} />
      </Remote>
      <Remote>
        <RemotePanel />
      </Remote>
      <VersionSkewDemo />
    </div>
  );
}

export default function App() {
  const health = useRemoteHealth(REMOTES);

  const links = [
    { to: '/a', name: 'remoteA', label: 'Remote A' },
    { to: '/b', name: 'remoteB', label: 'Remote B' },
    { to: '/skew', name: 'remoteReact18', label: 'Remote React 18' },
  ];

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <header style={{ background: '#1f2430', color: '#fff', padding: '10px 16px' }}>
        <strong>Host</strong>{' '}
        <span style={{ opacity: 0.65, fontSize: '0.9em' }}>— Module Federation demo</span>
      </header>
      <nav style={{ padding: 8, borderBottom: '1px solid #ccc' }}>
        <Link to="/">Host</Link>
        {links.map((l) => {
          const s = health[l.name];
          const ok = s === 'ok';
          return (
            <React.Fragment key={l.to}>
              {' | '}
              <Link
                to={l.to}
                onClick={(e) => !ok && e.preventDefault()}
                style={{ opacity: ok ? 1 : 0.45, pointerEvents: ok ? 'auto' : 'none' }}
              >
                {l.label}
                {s !== 'ok' ? ` (${statusLabel(s)})` : ''}
              </Link>
            </React.Fragment>
          );
        })}
      </nav>
      <main style={{ padding: 16, background: '#f5f6f8', minHeight: '100vh' }}>
        <Routes>
          {/* Deep links mount a remote per route — see DESIGN.md §3. */}
          <Route path="/" element={<Home />} />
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
                <RemotePanel />
              </Remote>
            }
          />
          <Route path="/skew" element={<VersionSkewDemo />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
