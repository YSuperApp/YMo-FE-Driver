import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { millisecondsUntilVietnamMidnight } from '@/services/driver-income';
import { DriverTripHistoryFeed, readTripHistory } from '@/services/driver-trip-history';
import { walletDate } from '@/services/driver-wallet';
import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverDispatch } from '@/stores/driver-dispatch';
import type { TripFilter } from '@/types/trip';

export function useDriverTripHistory(status: TripFilter, date: string | null) {
  const { session } = useDriverAuth();
  const { statisticsRevision } = useDriverDispatch();
  const [today, setToday] = useState(() => walletDate(new Date().toISOString()));
  const focused = useRef(false);
  const lastRevision = useRef(statisticsRevision);
  const feed = useMemo(() => new DriverTripHistoryFeed((page, signal) =>
    readTripHistory(process.env.EXPO_PUBLIC_API_URL ?? '', session!.accessToken, {status, date}, page, signal)), [session, status, date]);
  const snapshot = useSyncExternalStore(feed.subscribe, feed.getSnapshot, feed.getSnapshot);

  useFocusEffect(useCallback(() => {
    if (!session) return;
    focused.current = true;
    let timer: ReturnType<typeof setTimeout>;
    function resume() {
      clearTimeout(timer);
      setToday(walletDate(new Date().toISOString()));
      void feed.refresh();
      timer = setTimeout(resume, millisecondsUntilVietnamMidnight(Date.now()) + 1);
    }
    if (AppState.currentState === 'active') resume();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') resume();
      else { clearTimeout(timer); feed.cancel(); }
    });
    return () => { focused.current = false; clearTimeout(timer); subscription.remove(); feed.cancel(); };
  }, [feed, session]));

  useEffect(() => {
    if (lastRevision.current === statisticsRevision) return;
    lastRevision.current = statisticsRevision;
    if (session && focused.current && AppState.currentState === 'active') void feed.refresh();
  }, [feed, session, statisticsRevision]);

  return {...snapshot, today, refresh: feed.refresh, loadMore: feed.loadMore, retryLoadMore: feed.retryLoadMore};
}
