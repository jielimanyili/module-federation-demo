import React from 'react';

// Exposed as './Button' via remoteEntry.js. Props are the cross-app state
// contract (DESIGN.md §5): the host passes data in, the remote stays isolated.
export default function Button({ label = 'Button', onClick }) {
  return (
    <section style={{ border: '2px dashed rebeccapurple', borderRadius: 8, margin: 12, maxWidth: 320, background: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
      <div style={{ background: '#1f2430', color: '#fff', padding: '8px 14px', fontWeight: 600, letterSpacing: 0.3 }}>
        Remote A
      </div>
      <div style={{ padding: 14 }}>
        <button onClick={onClick} style={{ background: '#1f2430', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: '0.92em', cursor: 'pointer' }}>
          {label}
        </button>
      </div>
    </section>
  );
}
