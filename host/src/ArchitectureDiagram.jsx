import React from 'react';

const CSS = `
@keyframes arch-dash { to { stroke-dashoffset: -28; } }
@keyframes arch-pulse-host {
  0%, 20% { stroke: #38bdf8; stroke-width: 2.5; filter: drop-shadow(0 0 10px rgba(56,189,248,.45)); }
  24%, 100% { stroke: #38bdf8; stroke-width: 1.5; filter: none; }
}
@keyframes arch-pulse-a {
  0%, 22% { stroke: #64748b; stroke-width: 1.5; filter: none; }
  25%, 45% { stroke: #e2e8f0; stroke-width: 2.5; filter: drop-shadow(0 0 10px rgba(226,232,240,.35)); }
  50%, 100% { stroke: #64748b; stroke-width: 1.5; filter: none; }
}
@keyframes arch-pulse-b {
  0%, 47% { stroke: #64748b; stroke-width: 1.5; filter: none; }
  50%, 70% { stroke: #e2e8f0; stroke-width: 2.5; filter: drop-shadow(0 0 10px rgba(226,232,240,.35)); }
  75%, 100% { stroke: #64748b; stroke-width: 1.5; filter: none; }
}
@keyframes arch-pulse-r18 {
  0%, 72% { stroke: #fbbf24; stroke-width: 1.5; filter: none; }
  75%, 95% { stroke: #fde68a; stroke-width: 2.5; filter: drop-shadow(0 0 12px rgba(251,191,36,.5)); }
  100% { stroke: #fbbf24; stroke-width: 1.5; filter: none; }
}
.arch-connector { stroke-dasharray: 8 6; animation: arch-dash 1.1s linear infinite; }
.arch-host { animation: arch-pulse-host 6s ease-in-out infinite; }
.arch-a { animation: arch-pulse-a 6s ease-in-out infinite; }
.arch-b { animation: arch-pulse-b 6s ease-in-out infinite; }
.arch-r18 { animation: arch-pulse-r18 6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .arch-connector, .arch-host, .arch-a, .arch-b, .arch-r18 { animation: none; }
}
`;

export default function ArchitectureDiagram({ onShowHow }) {
  return (
    <>
      <style>{CSS}</style>
      <section className="border border-slate-800 rounded-xl my-3.5 bg-[#11192c] shadow-2xl overflow-hidden">
        <div className="bg-[#0b101d] text-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-800">
          <div>
            <div className="font-semibold">Architecture</div>
            <div className="font-mono text-[0.7em] text-slate-400 mt-0.5">host loads 3 remotes at runtime</div>
          </div>
          <span className="font-mono text-xs font-medium text-emerald-400 border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
            runtime
          </span>
        </div>
        <div className="p-4">
          <svg
            viewBox="0 0 920 380"
            className="w-full h-auto rounded-xl border border-slate-800 bg-[#0a0f1c]"
            role="img"
            aria-label="Module Federation architecture: a host shell loads three remotes at runtime"
          >
            <defs>
              <marker id="arch-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#94a3b8" />
              </marker>
            </defs>

            {/* connectors: host -> remotes */}
            <line x1="460" y1="120" x2="160" y2="250" stroke="#94a3b8" strokeWidth="2.2" className="arch-connector" markerEnd="url(#arch-arrow)" />
            <line x1="460" y1="120" x2="460" y2="250" stroke="#94a3b8" strokeWidth="2.2" className="arch-connector" markerEnd="url(#arch-arrow)" />
            <line x1="460" y1="120" x2="760" y2="250" stroke="#94a3b8" strokeWidth="2.2" className="arch-connector" markerEnd="url(#arch-arrow)" />

            {/* edge labels */}
            <text x="310" y="176" textAnchor="middle" fill="#94a3b8" fontFamily="JetBrains Mono, monospace" fontSize="11">remoteEntry.js</text>
            <text x="468" y="183" fill="#94a3b8" fontFamily="JetBrains Mono, monospace" fontSize="11">remoteEntry.js</text>
            <text x="610" y="176" textAnchor="middle" fill="#94a3b8" fontFamily="JetBrains Mono, monospace" fontSize="11">remoteEntry.js</text>

            {/* host */}
            <g transform="translate(310, 20)">
              <rect width="300" height="100" rx="12" fill="#11192c" stroke="#38bdf8" strokeWidth="1.5" className="arch-host" />
              <text x="16" y="28" fill="#38bdf8" fontFamily="JetBrains Mono, monospace" fontSize="11">HOST</text>
              <text x="16" y="54" fill="#ffffff" fontFamily="Inter, sans-serif" fontSize="15" fontWeight="600">Module Federation shell</text>
              <text x="16" y="80" fill="#cbd5e1" fontFamily="JetBrains Mono, monospace" fontSize="11">react 19 · react-router</text>
            </g>

            {/* remote A */}
            <g transform="translate(40, 250)">
              <rect width="240" height="100" rx="12" fill="#11192c" stroke="#64748b" strokeWidth="1.5" className="arch-a" />
              <text x="16" y="28" fill="#94a3b8" fontFamily="JetBrains Mono, monospace" fontSize="11">REMOTE A</text>
              <text x="16" y="54" fill="#ffffff" fontFamily="Inter, sans-serif" fontSize="15" fontWeight="600">exposes Button</text>
              <text x="16" y="80" fill="#cbd5e1" fontFamily="JetBrains Mono, monospace" fontSize="11">react 19</text>
            </g>

            {/* remote B */}
            <g transform="translate(340, 250)">
              <rect width="240" height="100" rx="12" fill="#11192c" stroke="#64748b" strokeWidth="1.5" className="arch-b" />
              <text x="16" y="28" fill="#94a3b8" fontFamily="JetBrains Mono, monospace" fontSize="11">REMOTE B</text>
              <text x="16" y="54" fill="#ffffff" fontFamily="Inter, sans-serif" fontSize="15" fontWeight="600">exposes Panel</text>
              <text x="16" y="80" fill="#cbd5e1" fontFamily="JetBrains Mono, monospace" fontSize="11">react 19</text>
            </g>

            {/* remote react 18 */}
            <g transform="translate(640, 250)">
              <rect width="240" height="100" rx="12" fill="#11192c" stroke="#fbbf24" strokeWidth="1.5" className="arch-r18" />
              <text x="16" y="28" fill="#fbbf24" fontFamily="JetBrains Mono, monospace" fontSize="11">REMOTE REACT 18</text>
              <text x="16" y="54" fill="#ffffff" fontFamily="Inter, sans-serif" fontSize="15" fontWeight="600">exposes VersionSkew</text>
              <text x="16" y="80" fill="#fbbf24" fontFamily="JetBrains Mono, monospace" fontSize="11">react 18 · skew</text>
            </g>
          </svg>
        </div>
        <div className="px-4 pb-4 pt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm border-t border-slate-800">
          <a
            href="https://webpack.js.org/concepts/module-federation/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300"
          >
            what is Module Federation?
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 17L17 7M9 7h8v8" />
            </svg>
          </a>
          <button
            onClick={onShowHow}
            className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 cursor-pointer"
          >
            how I built this
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>
    </>
  );
}
