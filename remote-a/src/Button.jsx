import React from 'react';

// Exposed as './Button' via remoteEntry.js. Props are the cross-app state
// contract (DESIGN.md §5): the host passes data in, the remote stays isolated.
export default function Button({ label = 'Button', onClick }) {
  return (
    <section style={{ border: '2px dashed #2a9d8f', padding: 12, margin: 8 }}>
      <h3>Remote A</h3>
      <button onClick={onClick}>{label}</button>
    </section>
  );
}
