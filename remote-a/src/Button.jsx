import React from 'react';

// Exposed as './Button' via remoteEntry.js. Props are the cross-app state
// contract (DESIGN.md §5): the host passes data in, the remote stays isolated.
export default function Button({ label = 'Button', onClick }) {
  return (
    <section style={{ border: '2px dashed #d97706', borderRadius: 8, margin: 12, maxWidth: 320, background: '#fff', boxShadow: '0 4px 12px -2px rgba(9, 9, 11, 0.08)', overflow: 'hidden' }}>
      <div style={{ background: '#1c1917', color: '#fff', padding: '8px 14px' }}>
        <span style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', fontWeight: 600, letterSpacing: 0.2 }}>Remote A</span>
      </div>
      <div style={{ padding: 14 }}>
        <button onClick={onClick} style={{ background: '#d97706', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: '0.92em', cursor: 'pointer' }}>
          {label}
        </button>
      </div>
    </section>
  );
}
