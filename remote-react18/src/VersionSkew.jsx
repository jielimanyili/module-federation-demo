import React, { useState } from 'react';

// Demonstrates version skew (DESIGN.md §2 / ADR-0006). This remote is built on
// React 18; the host runs React 19. The React.version below reveals which copy
// is actually running:
//   - singleton mode: the host's React 19 wins -> shows "19.x.x".
//   - isolated mode: two Reacts -> the useState call throws "Invalid hook call".
export default function VersionSkew() {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '1px solid #1e293b', borderRadius: 12, margin: 14, maxWidth: 440, background: '#11192c', boxShadow: '0 12px 32px -12px rgba(0, 0, 0, 0.6)', overflow: 'hidden' }}>
      <div style={{ background: '#0b101d', color: '#f8fafc', padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b' }}>
        <span style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", fontWeight: 600 }}>Remote React 18</span>
        <span style={{ fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: '0.72em', fontWeight: 500, color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.35)', background: 'rgba(251, 191, 36, 0.1)', padding: '2px 10px', borderRadius: 999 }}>
          ⚠️ React {process.env.REACT_VERSION}
        </span>
      </div>
      <div style={{ padding: 16 }}>
        <p style={{ margin: '0 0 12px', color: '#cbd5e1' }}>
          Declared <code style={{ fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", background: '#020617', color: '#38bdf8', padding: '1px 6px', borderRadius: 4 }}>^18.2.0</code> · Running <strong style={{ color: '#f8fafc' }}>{React.version}</strong>
        </p>
        <button onClick={() => setCount((c) => c + 1)} style={{ background: '#fbbf24', color: '#1c1917', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: '0.92em', cursor: 'pointer', fontWeight: 500 }}>
          count: {count}
        </button>
      </div>
    </section>
  );
}
