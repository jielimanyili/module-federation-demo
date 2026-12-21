import React from 'react';

// Demonstrates the *silent* version-skew regression (DESIGN.md §2 / ADR-0006):
// this remote declares React 18, but the singleton hands it the host's React 19.
// `React.createFactory` exists in React 18 and was REMOVED in React 19 — so this
// component compiles (against 18) but throws at runtime (on 19), even though the
// singleton "succeeded".
export default function LegacyApi() {
  // Throws on React 19 (createFactory is undefined); returns a factory on React 18.
  const factory = React.createFactory('div');

  return (
    <section style={{ border: '1px solid #1e293b', borderRadius: 12, margin: 14, maxWidth: 440, background: '#11192c', boxShadow: '0 12px 32px -12px rgba(0, 0, 0, 0.6)', overflow: 'hidden' }}>
      <div style={{ background: '#0b101d', color: '#f8fafc', padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b' }}>
        <span style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", fontWeight: 600 }}>Remote React 18 — Legacy API</span>
        <span style={{ fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: '0.72em', fontWeight: 500, color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.35)', background: 'rgba(251, 191, 36, 0.1)', padding: '2px 10px', borderRadius: 999 }}>⚠️ React {process.env.REACT_VERSION}</span>
      </div>
      <div style={{ padding: 16 }}>
        <p style={{ margin: 0, color: '#cbd5e1' }}>
          <code style={{ fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", background: '#020617', color: '#38bdf8', padding: '1px 6px', borderRadius: 4 }}>React.createFactory</code>: {typeof factory === 'function' ? 'available ✓' : 'missing'}
        </p>
      </div>
    </section>
  );
}
