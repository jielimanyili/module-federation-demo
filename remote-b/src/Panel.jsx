import React, { useState } from 'react';

// Exposed as './Panel' via remoteEntry.js. Kept to `useState` only so it runs
// identically on React 18 (host) and React 19 (this remote's declared version).
export default function Panel() {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '2px dashed rebeccapurple', padding: 12, margin: 8, maxWidth: 320, background: '#fff' }}>
      <h3>Remote B</h3>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>+1</button>
    </section>
  );
}
