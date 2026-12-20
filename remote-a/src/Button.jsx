import React from 'react';

// Exposed as './Button' via remoteEntry.js. Props are the cross-app state
// contract (DESIGN.md §5): the host passes data in, the remote stays isolated.
export default function Button({ label = 'Button', onClick }) {
  return (
    <section style={{ border: '2px dashed rebeccapurple', padding: 12, margin: 8, maxWidth: 320, background: '#fff' }}>
      <h3>Remote A</h3>
      <button onClick={onClick}>{label}</button>
    </section>
  );
}
