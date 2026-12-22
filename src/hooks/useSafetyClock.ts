import { useEffect, useState } from 'react';

// Read wall-clock time outside render and refresh after tab visibility changes.
export function useSafetyClock(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('mano-g6pd-shield-changed', refresh);
    window.addEventListener('mano-g6pd-household-audit-changed', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('mano-g6pd-shield-changed', refresh);
      window.removeEventListener('mano-g6pd-household-audit-changed', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return now;
}
