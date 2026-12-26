import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { millisecondsUntilVietnamMidnight, readDailyIncome, type DailyDriverIncome } from '@/services/driver-income';
import { walletDate } from '@/services/driver-wallet';
import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverDispatch } from '@/stores/driver-dispatch';
import { useDriverSession } from '@/stores/driver-session';

export function useDriverIncome() {
  const { session } = useDriverAuth();
  const { statisticsRevision } = useDriverDispatch();
  const { current } = useDriverSession();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [day, setDay] = useState(() => walletDate(new Date().toISOString()));
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<{owner: typeof session; data: DailyDriverIncome | null; error: boolean} | null>(null);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state === 'active') setDay(walletDate(new Date().toISOString()));
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!foreground) return;
    const timer = setTimeout(() => setDay(walletDate(new Date().toISOString())), millisecondsUntilVietnamMidnight(Date.now()) + 1);
    return () => clearTimeout(timer);
  }, [foreground, day]);

  useEffect(() => {
    if (!session || !foreground) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function poll() {
      try {
        const data = await readDailyIncome(process.env.EXPO_PUBLIC_API_URL ?? '', session!.accessToken, controller.signal);
        if (!disposed) setSnapshot({owner: session, data, error: false});
      } catch {
        if (!disposed) setSnapshot({owner: session, data: null, error: true});
      } finally {
        if (!disposed) timer = setTimeout(poll, Math.min(20000, millisecondsUntilVietnamMidnight(Date.now())));
      }
    }
    void poll();
    return () => { disposed = true; controller.abort(); clearTimeout(timer); };
  }, [session, foreground, statisticsRevision, current?.sessionId, revision, day]);

  const own = session && snapshot?.owner === session ? snapshot : null;
  return {amount: own?.data?.date === day ? own.data.driverIncomeAmount : null, error: own?.error ?? false, refresh};
}
