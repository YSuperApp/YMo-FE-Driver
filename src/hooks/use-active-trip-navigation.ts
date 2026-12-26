import { router, usePathname, useRootNavigationState } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverDispatch } from '@/stores/driver-dispatch';
import { tripNavigationDecision } from '@/utils/active-trip-navigation';

export function useActiveTripNavigation(enabled: boolean) {
  const { session } = useDriverAuth();
  const { trip, completedTrip } = useDriverDispatch();
  const pathname = usePathname();
  const navigationKey = useRootNavigationState()?.key;
  const previous = useRef<{owner: typeof session; tripId: string | null}>({owner: null, tripId: null});
  useEffect(() => {
    if (!session) { previous.current = {owner: null, tripId: null}; return; }
    if (!enabled || !navigationKey) return;
    if (completedTrip) {
      if (pathname !== '/') router.replace('/(tabs)');
      return;
    }
    const decision = tripNavigationDecision(previous.current.owner === session ? previous.current.tripId : null, trip, pathname);
    previous.current = {owner: session, tripId: decision.tripId};
    if (decision.open) router.navigate('/active-trip');
  }, [enabled, navigationKey, pathname, session, trip, completedTrip]);
}
