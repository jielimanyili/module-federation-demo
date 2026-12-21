import React from 'react';

// Demonstrates the *silent* version-skew regression (DESIGN.md §2 / ADR-0006):
// this remote declares React 18, but the singleton hands it the host's React 19.
// `React.createFactory` exists in React 18 and was REMOVED in React 19 — so this
// component compiles (against 18) but throws at runtime (on 19), even though the
// singleton "succeeded".
export default function LegacyApi() {
  // Throws on React 19 (createFactory is undefined); returns a factory on React 18.
  const factory = React.createFactory('div');

  return (
    <section className="border border-slate-800 rounded-xl my-3.5 max-w-[440px] bg-[#11192c] shadow-2xl overflow-hidden">
      <div className="bg-[#0b101d] text-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-800">
        <span className="font-semibold">Remote React 18 — Legacy API</span>
        <span className="font-mono text-xs font-medium text-amber-400 border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 rounded-full">⚠️ React {process.env.REACT_VERSION}</span>
      </div>
      <div className="p-4">
        <p className="text-slate-300">
          <code className="font-mono bg-[#020617] text-sky-400 px-1.5 py-0.5 rounded">React.createFactory</code>: {typeof factory === 'function' ? 'available ✓' : 'missing'}
        </p>
      </div>
    </section>
  );
}
