import React, { useState } from 'react';

// Demonstrates version skew (DESIGN.md §2 / ADR-0006). This remote is built on
// React 18; the host runs React 19. The React.version below reveals which copy
// is actually running:
//   - singleton mode: the host's React 19 wins -> shows "19.x.x".
//   - isolated mode: two Reacts -> the useState call throws "Invalid hook call".
export default function VersionSkew() {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '2px dashed rebeccapurple', padding: 12, margin: 8, maxWidth: 320, background: '#fff' }}>
      <h3>Remote React 18</h3>
      <p>
        Declared React: <code>^18.2.0</code> · Running React: <strong>{React.version}</strong>
      </p>
      <button onClick={() => setCount((c) => c + 1)}>count: {count}</button>
    </section>
  );
}
