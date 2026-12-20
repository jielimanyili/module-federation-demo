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
    <section style={{ border: '2px dashed #78716c', borderRadius: 8, margin: 12, maxWidth: 320, background: '#17171b', boxShadow: '0 4px 12px -2px rgba(0, 0, 0, 0.45)', overflow: 'hidden' }}>
      <div style={{ background: '#0c0a09', color: '#f5f5f4', padding: '8px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', fontWeight: 600, letterSpacing: 0.2 }}>Remote React 18 — Legacy API</span>
        <span style={{ fontSize: '0.75em', fontWeight: 500, background: 'rgba(251, 191, 36, 0.18)', padding: '2px 8px', borderRadius: 10 }}>⚠️ React {process.env.REACT_VERSION}</span>
      </div>
      <div style={{ padding: 14 }}>
        <p style={{ margin: 0, color: '#d6d3d1' }}>
          <code>React.createFactory</code>: {typeof factory === 'function' ? 'available ✓' : 'missing'}
        </p>
      </div>
    </section>
  );
}
