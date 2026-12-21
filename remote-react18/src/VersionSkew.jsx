import React, { useState } from 'react';

// Demonstrates version skew (DESIGN.md §2 / ADR-0006). This remote is built on
// React 18; the host runs React 19. The React.version below reveals which copy
// is actually running:
//   - singleton mode: the host's React 19 wins -> shows "19.x.x".
//   - isolated mode: two Reacts -> the useState call throws "Invalid hook call".
export default function VersionSkew() {
  const [count, setCount] = useState(0);
  return (
    <section className="border border-slate-800 rounded-xl my-3.5 max-w-[440px] bg-[#11192c] shadow-2xl overflow-hidden">
      <div className="bg-[#0b101d] text-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-800">
        <span className="font-semibold">Remote React 18</span>
        <span className="font-mono text-xs font-medium text-amber-400 border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 rounded-full">
          ⚠️ React {process.env.REACT_VERSION}
        </span>
      </div>
      <div className="p-4">
        <p className="mb-3 text-slate-300">
          Declared <code className="font-mono bg-[#020617] text-sky-400 px-1.5 py-0.5 rounded">^18.2.0</code> · Running <strong className="text-slate-50">{React.version}</strong>
        </p>
        <button onClick={() => setCount((c) => c + 1)} className="bg-amber-400 text-stone-900 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer border-0">
          count: {count}
        </button>
      </div>
    </section>
  );
}
