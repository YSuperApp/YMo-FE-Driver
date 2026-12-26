import {useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';

import {parseActiveTripRoute, ROUTE_LIFETIME_MS, routeTarget, type ActiveTripRoute} from '@/services/active-trip-route';
import {dispatchRequest} from '@/services/dispatch';
import {useDriverAuth} from '@/stores/driver-auth';
import type {DispatchTrip, DriverFix} from '@/types/dispatch';
import {validDriverFix} from '@/utils/dispatch';

const base = process.env.EXPO_PUBLIC_API_URL ?? '';

export function useActiveTripRoute(trip: Pick<DispatchTrip, 'id' | 'status'> | null, fix: DriverFix | null): ActiveTripRoute | null {
  const {session} = useDriverAuth();
  const [appState, setAppState] = useState(AppState.currentState);
  const [now, setNow] = useState(Date.now);
  const [snapshot, setSnapshot] = useState<{owner: object; route: ActiveTripRoute} | null>(null);
  const position = useRef(fix);
  const tripId = trip?.id;
  const target = trip ? routeTarget(trip.status) : null;
  const hasFix = !!fix && validDriverFix(fix, now);

  useEffect(() => {position.current = fix;}, [fix]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', value => {setAppState(value); setNow(Date.now());});
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!session || !target || appState !== 'active') return;
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [session, target, appState]);
  useEffect(() => {
    if (!session || !tripId || !target || !hasFix || appState !== 'active') return;
    const owner = session;
    const controller = new AbortController();
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const latest = position.current;
        if (!latest || !validDriverFix(latest)) {setSnapshot(null); return;}
        const response = await dispatchRequest(base, owner.accessToken, `trips/${encodeURIComponent(tripId!)}/route`, 'POST', latest, controller.signal);
        const route = parseActiveTripRoute(response, tripId!, target!);
        if (!disposed) setSnapshot({owner, route});
      } catch {if (!disposed) setSnapshot(null);}
      finally {if (!disposed) timer = setTimeout(poll, 30_000);}
    }
    void poll();
    return () => {disposed = true; controller.abort(); clearTimeout(timer);};
  }, [session, tripId, target, hasFix, appState]);

  const route = snapshot?.route;
  return session && snapshot?.owner === session && appState === 'active' && hasFix && route &&
    route.tripId === tripId && route.target === target && Date.parse(route.generatedAt) >= now - ROUTE_LIFETIME_MS ? route : null;
}
