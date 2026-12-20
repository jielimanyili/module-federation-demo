import React, { useState } from 'react';

// Exposed as './Panel' via remoteEntry.js. Kept to `useState` only so it runs
// identically on React 18 (host) and React 19 (this remote's declared version).
export default function Panel() {
  const [count, setCount] = useState(0);
  return (
    <section style={{ border: '2px dashed #78716c', borderRadius: 8, margin: 12, maxWidth: 320, background: '#17171b', boxShadow: '0 4px 12px -2px rgba(0, 0, 0, 0.45)', overflow: 'hidden' }}>
      <div style={{ background: '#0c0a09', color: '#f5f5f4', padding: '8px 14px' }}>
        <span style={{ fontFamily: '"Iowan Old Style", Palatino, Georgia, serif', fontWeight: 600, letterSpacing: 0.2 }}>Remote B</span>
      </div>
      <div style={{ padding: 14 }}>
        <p style={{ margin: '0 0 12px', color: '#d6d3d1' }}>Count: {count}</p>
        <button onClick={() => setCount(count + 1)} style={{ background: '#fbbf24', color: '#1c1917', border: 'none', borderRadius: 6, padding: '8px 14px', fontSize: '0.92em', cursor: 'pointer' }}>
          +1
        </button>
      </div>
    </section>
  );
}
