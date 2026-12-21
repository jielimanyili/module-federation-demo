import React, { useState } from 'react';

// Exposed as './Panel' via remoteEntry.js. Kept to `useState` only so it runs
// identically on React 18 (host) and React 19 (this remote's declared version).
//
// `user` is the cross-app state contract (DESIGN.md §5 / ADR-0004): the host owns
// the session profile and passes it in; this remote knows nothing about auth.
export default function Panel({ user }) {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '1px solid #1e293b', borderRadius: 12, margin: 14, maxWidth: 440, background: '#11192c', boxShadow: '0 12px 32px -12px rgba(0, 0, 0, 0.6)', overflow: 'hidden' }}>
      <div style={{ background: '#0b101d', color: '#f8fafc', padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b' }}>
        <span style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", fontWeight: 600 }}>Remote B</span>
        <span style={{ fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: '0.72em', fontWeight: 500, color: '#cbd5e1', border: '1px solid rgba(148, 163, 184, 0.28)', background: 'rgba(148, 163, 184, 0.08)', padding: '2px 10px', borderRadius: 999 }}>React {process.env.REACT_VERSION}</span>
      </div>
      <div style={{ padding: 16 }}>
        {user && (
          <p style={{ margin: '0 0 12px', color: '#cbd5e1' }}>
            Logged in as <strong style={{ color: '#f8fafc' }}>{user.name}</strong>{' '}
            <span style={{ opacity: 0.6 }}>({user.role})</span>
          </p>
        )}
        <p style={{ margin: '0 0 12px', color: '#cbd5e1' }}>Count: {count}</p>
        <button onClick={() => setCount(count + 1)} style={{ background: '#fbbf24', color: '#1c1917', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: '0.92em', cursor: 'pointer', fontWeight: 500 }}>
          +1
        </button>
      </div>
    </section>
  );
}
