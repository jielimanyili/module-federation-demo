import React, { useState } from 'react';

// Demonstrates version skew (DESIGN.md §2 / ADR-0006). This remote is built on
// React 18; the host runs React 19. The React.version below reveals which copy
// is actually running:
//   - singleton mode: the host's React 19 wins -> shows "19.x.x".
//   - isolated mode: two Reacts -> the useState call throws "Invalid hook call".
export default function VersionSkew() {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '2px dashed #d97706', borderRadius: 8, margin: 12, maxWidth: 320, background: '#fff', boxShadow: '0 4px 12px -2px rgba(9, 9, 11, 0.08)', overflow: 'hidden' }}>
      <div style={{ background: '#1c1917', color: '#fff', padding: '8px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', fontWeight: 600, letterSpacing: 0.2 }}>Remote React 18</span>
        <span style={{ fontSize: '0.75em', fontWeight: 500, background: 'rgba(217, 119, 6, 0.28)', padding: '2px 8px', borderRadius: 10 }}>
          ⚠️ React 18
        </span>
      </div>
      <div style={{ padding: 14 }}>
        <p style={{ margin: '0 0 12px', color: '#57534e' }}>
          Declared <code>^18.2.0</code> · Running <strong>{React.version}</strong>
        </p>
        <button onClick={() => setCount((c) => c + 1)} style={{ background: '#d97706', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: '0.92em', cursor: 'pointer' }}>
          count: {count}
        </button>
      </div>
    </section>
  );
}
