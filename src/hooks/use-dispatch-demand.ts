import { cellToLatLng, latLngToCell } from 'h3-js';
import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { dispatchRequest } from '@/services/dispatch';
import { demandFresh, demandHexagons, parseDispatchDemand, type DispatchDemand } from '@/services/dispatch-demand';
import { useDriverAuth } from '@/stores/driver-auth';
import type { DriverFix } from '@/types/dispatch';
import { validCoordinates } from '@/utils/dispatch';

const unavailable = 'Chưa tải được nhu cầu đặt chuyến. Vui lòng thử lại.';

export function useDispatchDemand(fix: DriverFix | null, resolution: number, enabled: boolean) {
  const { session } = useDriverAuth();
  const [appState, setAppState] = useState(AppState.currentState);
  const [now, setNow] = useState(() => Date.now());
  const [snapshot, setSnapshot] = useState<{
    owner: typeof session; center: string; resolution: number; data: DispatchDemand | null; error: string;
  } | null>(null);
  const center = fix && validCoordinates(fix.latitude, fix.longitude) ? latLngToCell(fix.latitude, fix.longitude, resolution) : null;
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => { setAppState(state); setNow(Date.now()); });
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!session || !center || !enabled || appState !== 'active') return;
    let disposed = false; let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    const owner = session, cell = center;
    const [latitude, longitude] = cellToLatLng(cell);
    async function poll() {
      try {
        const result = await dispatchRequest(process.env.EXPO_PUBLIC_API_URL ?? '', owner.accessToken,
          `demand?latitude=${latitude}&longitude=${longitude}`, 'GET', undefined, controller.signal);
        const data = parseDispatchDemand(result, cell, resolution);
        if (!demandFresh(data)) throw new Error(unavailable);
        if (!disposed) setSnapshot({owner, center: cell, resolution, data, error: ''});
      } catch {
        if (!disposed) setSnapshot({owner, center: cell, resolution, data: null, error: unavailable});
      } finally {
        if (!disposed) { setNow(Date.now()); timer = setTimeout(poll, 30000); }
      }
    }
    const expiry = setInterval(() => setNow(Date.now()), 5000);
    void poll();
    return () => { disposed = true; controller.abort(); clearTimeout(timer); clearInterval(expiry); };
  }, [session, center, resolution, enabled, appState]);
  const own = enabled && appState === 'active' && snapshot?.owner === session && snapshot?.center === center && snapshot?.resolution === resolution ? snapshot : null;
  const data = own?.data && demandFresh(own.data, now) ? own.data : null;
  const hexagons = useMemo(() => data ? demandHexagons(data) : [], [data]);
  return {hexagons, loaded: !!data, error: own?.error || (own?.data && !data ? unavailable : '')};
}
