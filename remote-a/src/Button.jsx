import React from 'react';

// Exposed as './Button' via remoteEntry.js. Props are the cross-app state
// contract (DESIGN.md §5): the host passes data in, the remote stays isolated.
export default function Button({ label = 'Button', onClick }) {
  return (
    <section style={{ border: '2px dashed #78716c', borderRadius: 8, margin: 12, maxWidth: 320, background: '#17171b', boxShadow: '0 4px 12px -2px rgba(0, 0, 0, 0.45)', overflow: 'hidden' }}>
      <div style={{ background: '#0c0a09', color: '#f5f5f4', padding: '8px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', fontWeight: 600, letterSpacing: 0.2 }}>Remote A</span>
        <span style={{ fontSize: '0.75em', fontWeight: 500, background: 'rgba(255, 255, 255, 0.12)', padding: '2px 8px', borderRadius: 10 }}>React {process.env.REACT_VERSION}</span>
      </div>
      <div style={{ padding: 14 }}>
        <button onClick={onClick} style={{ background: '#fbbf24', color: '#1c1917', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: '0.92em', cursor: 'pointer' }}>
          {label}
        </button>
      </div>
    </section>
  );
}
