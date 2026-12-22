import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useDriverSession } from '@/stores/driver-session';
import { driverSessionStats, formatOnlineDuration } from '@/utils/driver-session-stats';

export function useDriverSessionStats() {
  const { current } = useDriverSession();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!current?.isOnline) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const tick = () => setNow(Date.now());
    if (AppState.currentState === 'active') timer = setInterval(tick, 1000);
    const foreground = AppState.addEventListener('change', state => {
      clearInterval(timer);
      if (state === 'active') { tick(); timer = setInterval(tick, 1000); }
    });
    return () => { clearInterval(timer); foreground.remove(); };
  }, [current?.isOnline, current?.sessionId]);
  const stats = driverSessionStats(current, now);
  return { ...stats, onlineTime: formatOnlineDuration(stats.onlineSeconds) };
}
