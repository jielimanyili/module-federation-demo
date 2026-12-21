import React, { useState } from 'react';

// Exposed as './Panel' via remoteEntry.js. Kept to `useState` only so it runs
// identically on React 18 (host) and React 19 (this remote's declared version).
//
// `user` is the cross-app state contract (DESIGN.md §5 / ADR-0004): the host owns
// the session profile and passes it in; this remote knows nothing about auth.
export default function Panel({ user }) {
  const [count, setCount] = useState(0);
  return (
    <section className="border border-slate-800 rounded-xl my-3.5 max-w-[440px] bg-[#11192c] shadow-2xl overflow-hidden">
      <div className="bg-[#0b101d] text-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-800">
        <span className="font-semibold">Remote B</span>
        <span className="font-mono text-xs font-medium text-slate-300 border border-slate-600 bg-slate-800/50 px-2.5 py-0.5 rounded-full">React {process.env.REACT_VERSION}</span>
      </div>
      <div className="p-4">
        {user && (
          <p className="mb-3 text-slate-300">
            Logged in as <strong className="text-slate-50">{user.name}</strong>{' '}
            <span className="opacity-60">({user.role})</span>
          </p>
        )}
        <p className="mb-3 text-slate-300">Count: {count}</p>
        <button onClick={() => setCount(count + 1)} className="bg-amber-400 text-stone-900 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer border-0">
          +1
        </button>
      </div>
    </section>
  );
}
