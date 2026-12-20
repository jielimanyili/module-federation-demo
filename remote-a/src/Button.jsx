import React from 'react';

// Exposed as './Button' via remoteEntry.js. Props are the cross-app state
// contract (DESIGN.md §5): the host passes data in, the remote stays isolated.
export default function Button({ label = 'Button', onClick }) {
  return (
    <section style={{ border: '2px dashed rebeccapurple', margin: 8, maxWidth: 320, background: '#fff' }}>
      <div style={{ background: '#1f2430', color: '#fff', padding: '6px 12px', fontWeight: 600 }}>
        Remote A
      </div>
      <div style={{ padding: 12 }}>
        <button onClick={onClick}>{label}</button>
      </div>
    </section>
  );
}
