import { useEffect, useState } from 'react';

// The login "session" is NOT React state to federate — it's the credential
// (session cookie, or a Bearer token) that the browser attaches to every request
// automatically. The HOST reads the profile once and owns it; each remote
// receives the user as a plain prop (DESIGN.md §5 / ADR-0004).
//
// Production: `fetch('/me', { credentials: 'include' })` — the cookie rides along
// on the request, so there is no shared auth store.
// Demo: no backend, so we fetch a static mock (public/me.json) and fall back to
// the same mock if it's missing.
const MOCK_USER = { id: 'u-1', name: 'Jie Li', role: 'Admin' };

export default function useUser() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/me.json', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('no /me'))))
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch(() => {
        if (!cancelled) setUser(MOCK_USER);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return user;
}
