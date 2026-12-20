import React, { useState } from 'react';

// Demonstrates version skew (DESIGN.md §2 / ADR-0006). This remote is built on
// React 18; the host runs React 19. The React.version below reveals which copy
// is actually running:
//   - singleton mode: the host's React 19 wins -> shows "19.x.x".
//   - isolated mode: two Reacts -> the useState call throws "Invalid hook call".
export default function VersionSkew() {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '2px dashed rebeccapurple', margin: 8, maxWidth: 320, background: '#fff' }}>
      <div style={{ background: '#1f2430', color: '#fff', padding: '6px 12px', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>Remote React 18</span>
        <span style={{ fontSize: '0.78em', fontWeight: 500, background: 'rgba(255,255,255,0.16)', padding: '2px 8px', borderRadius: 10 }}>
          ⚠️ React 18
        </span>
      </div>
      <div style={{ padding: 12 }}>
        <p>
          Declared React: <code>^18.2.0</code> · Running React: <strong>{React.version}</strong>
        </p>
        <button onClick={() => setCount((c) => c + 1)}>count: {count}</button>
      </div>
    </section>
  );
}
