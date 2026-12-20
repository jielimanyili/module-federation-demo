import React, { useState } from 'react';

// Exposed as './Panel' via remoteEntry.js. Kept to `useState` only so it runs
// identically on React 18 (host) and React 19 (this remote's declared version).
export default function Panel() {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '2px dashed rebeccapurple', margin: 8, maxWidth: 320, background: '#fff' }}>
      <div style={{ background: '#1f2430', color: '#fff', padding: '6px 12px', fontWeight: 600 }}>
        Remote B
      </div>
      <div style={{ padding: 12 }}>
        <p>Count: {count}</p>
        <button onClick={() => setCount(count + 1)}>+1</button>
      </div>
    </section>
  );
}
