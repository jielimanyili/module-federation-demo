import { useEffect, useState } from 'react';

const HEALTH_TIMEOUT_MS = 4000;

// Probes each registered remote's version.json at startup (the same first fetch
// the dynamic loader performs). A 2xx marks it 'ok'; timeout, non-2xx, or CORS
// failure marks it 'down'. The host uses this to disable a remote's entry point
// *before* the user clicks.
//
// Honest caveat: this is a *signal*, not a guarantee — a remote can still fail
// after a healthy probe (mid-session outage, remoteEntry.js missing, chunk-load
// failure). The ErrorBoundary remains the final line of defense.
export default function useRemoteHealth(remotes) {
  const [health, setHealth] = useState(() =>
    Object.fromEntries(remotes.map((r) => [r.id, 'checking']))
  );

  useEffect(() => {
    let cancelled = false;

    Promise.all(
      remotes.map(async (r) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
        try {
          const res = await fetch(`${r.baseUrl}/version.json`, {
            method: 'GET',
            signal: controller.signal,
          });
          return [r.id, res.ok ? 'ok' : 'down'];
        } catch {
          return [r.id, 'down'];
        } finally {
          clearTimeout(timer);
        }
      })
    ).then((entries) => {
      if (!cancelled) setHealth(Object.fromEntries(entries));
    });

    return () => {
      cancelled = true;
    };
  }, [remotes]);

  return health;
}
