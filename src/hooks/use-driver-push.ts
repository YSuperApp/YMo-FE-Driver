import {router} from 'expo-router';
import {useEffect, useRef} from 'react';

import {startDriverPush} from '@/services/driver-push';
import {useDriverAuth} from '@/stores/driver-auth';
import {useDriverNotifications} from '@/stores/driver-notifications';

export function useDriverPush(ready: boolean) {
  const {session} = useDriverAuth();
  const {refresh} = useDriverNotifications();
  const latestRefresh = useRef(refresh);
  useEffect(() => {latestRefresh.current = refresh;}, [refresh]);
  useEffect(() => {
    if (!session || !ready) return;
    const controller = new AbortController(); let stop: (() => void) | undefined;
    void startDriverPush(session, {
      received: () => {if (!controller.signal.aborted) void latestRefresh.current();},
      tapped: target => {
        if (controller.signal.aborted || target.driverId !== session.driverId) return;
        void latestRefresh.current(); router.navigate('/notifications');
      }, status: () => {},
    }, controller.signal).then(cleanup => {stop = cleanup; if (controller.signal.aborted) cleanup();}).catch(() => {});
    return () => {controller.abort(); stop?.();};
  }, [session, ready]);
}
