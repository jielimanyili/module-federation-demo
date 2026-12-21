import React from 'react';

// Exposed as './Button' via remoteEntry.js. Props are the cross-app state
// contract (DESIGN.md §5): the host passes data in, the remote stays isolated.
export default function Button({ label = 'Button', onClick }) {
  return (
    <section className="border border-slate-800 rounded-xl my-3.5 max-w-[440px] bg-[#11192c] shadow-2xl overflow-hidden">
      <div className="bg-[#0b101d] text-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-800">
        <span className="font-semibold">Remote A</span>
        <span className="font-mono text-xs font-medium text-slate-300 border border-slate-600 bg-slate-800/50 px-2.5 py-0.5 rounded-full">React {process.env.REACT_VERSION}</span>
      </div>
      <div className="p-4">
        <button onClick={onClick} className="bg-amber-400 text-stone-900 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer border-0">
          {label}
        </button>
      </div>
    </section>
  );
}
