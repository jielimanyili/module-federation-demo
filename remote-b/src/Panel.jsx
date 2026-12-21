import React, { useState } from 'react';

// Exposed as './Panel' via remoteEntry.js. Kept to `useState` only so it runs
// identically on React 18 (host) and React 19 (this remote's declared version).
//
// `user` is the cross-app state contract (DESIGN.md §5 / ADR-0004): the host owns
// the session profile and passes it in; this remote knows nothing about auth.
export default function Panel({ user }) {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '2px dashed #78716c', borderRadius: 8, margin: 12, maxWidth: 420, background: '#17171b', boxShadow: '0 4px 12px -2px rgba(0, 0, 0, 0.45)', overflow: 'hidden' }}>
      <div style={{ background: '#0c0a09', color: '#f5f5f4', padding: '8px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', fontWeight: 600, letterSpacing: 0.2 }}>Remote B</span>
        <span style={{ fontSize: '0.75em', fontWeight: 500, background: 'rgba(255, 255, 255, 0.12)', padding: '2px 8px', borderRadius: 10 }}>React {process.env.REACT_VERSION}</span>
      </div>
      <div style={{ padding: 14 }}>
        {user && (
          <p style={{ margin: '0 0 12px', color: '#d6d3d1' }}>
            Logged in as <strong style={{ color: '#f5f5f4' }}>{user.name}</strong>{' '}
            <span style={{ opacity: 0.6 }}>({user.role})</span>
          </p>
        )}
        <p style={{ margin: '0 0 12px', color: '#d6d3d1' }}>Count: {count}</p>
        <button onClick={() => setCount(count + 1)} style={{ background: '#fbbf24', color: '#1c1917', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: '0.92em', cursor: 'pointer' }}>
          +1
        </button>
      </div>
    </section>
  );
}
