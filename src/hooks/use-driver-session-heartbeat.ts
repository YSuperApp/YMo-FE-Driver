import { useEffect } from 'react';
import { AppState } from 'react-native';

import { getCurrentDriverSession, heartbeatDriverSession } from '@/services/driver-sessions';
import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverSession } from '@/stores/driver-session';

export function useDriverSessionHeartbeat() {
  const { session } = useDriverAuth();
  const { update, getRevision } = useDriverSession();
  useEffect(() => {
    if (!session) return;
    let disposed = false; let pending = false; let timer: ReturnType<typeof setTimeout> | undefined;
    const base = process.env.EXPO_PUBLIC_API_URL ?? '';
    async function tick() {
      if (pending || disposed) return;
      clearTimeout(timer); pending = true;
      try {
        if (AppState.currentState === 'active') {
          const revision = getRevision();
          const current = await getCurrentDriverSession(base, session!.accessToken);
          if (!disposed && AppState.currentState === 'active') {
            update(current, revision);
            if (current?.isOnline) await heartbeatDriverSession(base, session!.accessToken);
          }
        }
      } catch { /* The server fences an unresponsive session; connectivity never grants online state. */ }
      finally { pending = false; if (!disposed) timer = setTimeout(tick, 25000); }
    }
    void tick();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void tick(); });
    return () => { disposed = true; clearTimeout(timer); subscription.remove(); };
  }, [getRevision, session, update]);
}
