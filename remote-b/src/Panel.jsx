import React, { useState } from 'react';

// Exposed as './Panel' via remoteEntry.js. Kept to `useState` only so it runs
// identically on React 18 (host) and React 19 (this remote's declared version).
export default function Panel() {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '2px dashed rebeccapurple', borderRadius: 8, margin: 12, maxWidth: 320, background: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
      <div style={{ background: '#1f2430', color: '#fff', padding: '8px 14px', fontWeight: 600, letterSpacing: 0.3 }}>
        Remote B
      </div>
      <div style={{ padding: 14 }}>
        <p style={{ margin: '0 0 12px', color: '#3a3f4b' }}>Count: {count}</p>
        <button onClick={() => setCount(count + 1)} style={{ background: '#1f2430', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: '0.92em', cursor: 'pointer' }}>
          +1
        </button>
      </div>
    </section>
  );
}
