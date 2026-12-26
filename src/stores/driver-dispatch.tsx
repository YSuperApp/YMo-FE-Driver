import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { dispatchRequest, parseDispatchState } from '@/services/dispatch';
import { completeTrip } from '@/services/trip-completion';
import { currentLocation, getLocationAccess, requestLocationAccess, watchLocation, type LocationAccess } from '@/services/driver-location';
import { getDriverSession, sessionAfterDispatchEvent } from '@/services/driver-sessions';
import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverSession } from '@/stores/driver-session';
import type { DispatchAction, DispatchState, DriverFix } from '@/types/dispatch';
import { validDriverFix, visibleOffer } from '@/utils/dispatch';

type DispatchContextValue = {
  state: DispatchState | null; fix: DriverFix | null; access: LocationAccess | 'checking'; locationError: string; connectionError: string;
  offer: DispatchState['offer']; trip: DispatchState['trip']; busy: boolean; message: string; now: number;
  requestPosition: () => Promise<DriverFix | null>; refresh: () => void; clearMessage: () => void;
  perform: (action: DispatchAction) => Promise<void>;
  completedTrip: DispatchState['trip']; dismissCompletedTrip: () => void;
  statisticsRevision: number;
};
const DispatchContext = createContext<DispatchContextValue | null>(null);
const base = process.env.EXPO_PUBLIC_API_URL ?? '';

export function DriverDispatchProvider({ children }: PropsWithChildren) {
  const { session } = useDriverAuth();
  const { current: onlineSession, update, getRevision } = useDriverSession();
  const online = !!onlineSession?.isOnline;
  const [appState, setAppState] = useState(AppState.currentState);
  const [revision, setRevision] = useState(0);
  const [gpsRevision, setGpsRevision] = useState(0);
  const [gps, setGps] = useState<{ owner: typeof session; fix: DriverFix | null; access: LocationAccess; error: string } | null>(null);
  const [network, setNetwork] = useState<{owner: typeof session; data: DispatchState | null; error: string; receivedAt: number} | null>(null);
  const [actionState, setActionState] = useState<{owner: typeof session; busy: boolean; message: string} | null>(null);
  const [completion, setCompletion] = useState<{owner: typeof session; trip: NonNullable<DispatchState['trip']>; dismissed: boolean} | null>(null);
  const [tick, setTick] = useState(() => Date.now());
  const sequence = useRef(0);
  const actionBusy = useRef(false);
  const activeActions = useRef(new Set<AbortController>());
  const ownGps = gps?.owner === session ? gps : null;
  const ownNetwork = network?.owner === session ? network : null;
  const ownAction = actionState?.owner === session ? actionState : null;
  const ownCompletion = session && completion?.owner === session ? completion : null;
  const access = ownGps?.access ?? 'checking';
  const enabled = ownNetwork?.data?.enabled === true;
  const now = Math.max(tick, ownNetwork?.receivedAt ?? 0);
  const offer = online && appState === 'active' && enabled ? visibleOffer(ownNetwork?.data?.offer, now) : null;
  const trip = ownNetwork?.data?.trip ?? null;
  const hasTrip = !!trip;
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  const clearMessage = useCallback(() => setActionState(previous => previous?.owner === session ? {...previous, message: ''} : null), [session]);
  const dismissCompletedTrip = useCallback(() => setCompletion(previous => previous?.owner === session ? {...previous, dismissed: true} : previous), [session]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {setAppState(state); if (state === 'active') setTick(Date.now());});
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    const requests = activeActions.current;
    return () => { for (const request of requests) request.abort(); requests.clear(); actionBusy.current = false; };
  }, [session]);

  const requestPosition = useCallback(async () => {
    if (!session) return null;
    try {
      const permission = await requestLocationAccess();
      if (permission !== 'granted') {
        setGps({owner: session, fix: null, access: permission, error: permission === 'unavailable'
          ? Platform.OS === 'web' ? 'Vị trí GPS cần được mở trong ứng dụng trên điện thoại.' : 'Ứng dụng cần được cập nhật để sử dụng GPS.'
          : 'Cần cho phép vị trí chính xác để nhận chuyến gần bạn.'});
        return null;
      }
      setGps(previous => ({owner: session, access: permission, fix: previous?.owner === session ? previous.fix : null, error: ''}));
      const fix = await currentLocation();
      if (!validDriverFix(fix)) throw new Error('Chưa lấy được vị trí GPS chính xác. Vui lòng thử lại.');
      setGps({owner: session, fix, access: permission, error: ''}); setGpsRevision(value => value + 1);
      return fix;
    } catch (cause) {
      setGps(previous => ({owner: session, access: previous?.owner === session ? previous.access : 'unavailable', fix: null,
        error: cause instanceof Error ? cause.message : 'Chưa lấy được vị trí GPS chính xác. Vui lòng thử lại.'}));
      return null;
    }
  }, [session]);

  useEffect(() => {
    if (!session || appState !== 'active') return;
    let disposed = false; let subscription: {remove: () => void} | undefined;
    const receive = (fix: DriverFix) => {
      if (disposed) return;
      setGps({owner: session, access: 'granted', fix: validDriverFix(fix) ? fix : null,
        error: validDriverFix(fix) ? '' : 'Chưa lấy được vị trí GPS chính xác. Vui lòng thử lại.'});
    };
    void getLocationAccess().then(async permission => {
      if (disposed) return;
      if (permission === 'undetermined') {
        permission = await requestLocationAccess();
        if (disposed) return;
      }
      setGps(previous => ({owner: session, access: permission, fix: previous?.owner === session ? previous.fix : null, error: ''}));
      if (permission !== 'granted') return;
      subscription = await watchLocation(receive, error => { if (!disposed) setGps({owner: session, access: permission, fix: null, error}); });
      if (disposed) { subscription.remove(); return; }
      receive(await currentLocation());
    }).catch(() => { if (!disposed) setGps(previous => ({owner: session,
      access: previous?.owner === session ? previous.access : 'unavailable', fix: null,
      error: 'Chưa lấy được vị trí GPS chính xác. Vui lòng thử lại.'})); });
    return () => { disposed = true; subscription?.remove(); };
  }, [session, appState, gpsRevision]);

  useEffect(() => {
    if (!session || appState !== 'active') return;
    let disposed = false; let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function poll() {
      const request = ++sequence.current; let delay = online ? 5000 : 20000;
      try {
        const data = parseDispatchState(await dispatchRequest(base, session!.accessToken, 'state', 'GET', undefined, controller.signal));
        if (!disposed && request === sequence.current) setNetwork({owner: session, data, error: '', receivedAt: Date.now()});
      } catch (cause) {
        delay = 30000;
        if (!disposed && request === sequence.current) setNetwork(previous => ({owner: session, data: previous?.owner === session ? previous.data : null,
          error: cause instanceof Error ? cause.message : 'Điều phối chuyến chưa sẵn sàng.', receivedAt: previous?.owner === session ? previous.receivedAt : 0}));
      } finally { if (!disposed) timer = setTimeout(poll, delay); }
    }
    void poll();
    return () => { disposed = true; controller.abort(); clearTimeout(timer); };
  }, [session, appState, online, revision]);

  useEffect(() => {
    if (!session || !onlineSession?.isOnline || !enabled || access !== 'granted' || appState !== 'active') return;
    let disposed = false; let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController(); const driverSessionId = onlineSession.sessionId;
    async function publish() {
      try {
        const fix = await currentLocation();
        if (disposed) return;
        if (!validDriverFix(fix)) throw new Error('Chưa lấy được vị trí GPS chính xác. Vui lòng thử lại.');
        setGps({owner: session, fix, access: 'granted', error: ''});
        await dispatchRequest(base, session!.accessToken, 'location', 'PUT', {...fix, sessionId: driverSessionId}, controller.signal);
      } catch (cause) {
        if (!disposed) setGps(previous => ({owner: session, fix: previous?.owner === session ? previous.fix : null, access: 'granted',
          error: cause instanceof Error ? cause.message : 'Chưa lấy được vị trí GPS chính xác. Vui lòng thử lại.'}));
      } finally { if (!disposed) timer = setTimeout(publish, 10000); }
    }
    void publish();
    return () => {
      disposed = true; controller.abort(); clearTimeout(timer);
      void dispatchRequest(base, session.accessToken, `location?sessionId=${encodeURIComponent(driverSessionId)}`, 'DELETE').catch(() => {});
    };
  }, [session, onlineSession?.sessionId, onlineSession?.isOnline, enabled, access, appState]);

  useEffect(() => {
    if (!session || appState !== 'active' || (!enabled && !hasTrip)) return;
    let disposed = false;
    const connection = new HubConnectionBuilder().withUrl(`${base.trim().replace(/\/+$/, '')}/hubs/driver-sessions`,
      {accessTokenFactory: () => session.accessToken, withCredentials: false})
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000]).configureLogging(LogLevel.None).build();
    connection.on('DispatchChanged', refresh); connection.onreconnected(refresh);
    connection.on('SessionChanged', event => {
      const revision = getRevision();
      void sessionAfterDispatchEvent(base, session.accessToken, onlineSession?.sessionId, event).then(value => { if (!disposed) update(value, revision); }).catch(() => {});
      refresh();
    });
    void connection.start().then(() => { if (!disposed) refresh(); }).catch(() => {});
    return () => { disposed = true; void connection.stop().catch(() => {}); };
  }, [session, appState, enabled, hasTrip, onlineSession?.sessionId, refresh, getRevision, update]);

  const offerId = ownNetwork?.data?.offer?.id;
  useEffect(() => {
    if (!offerId) return;
    const timer = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [offerId]);

  const perform = useCallback(async (action: DispatchAction) => {
    if (!session || actionBusy.current) return;
    const target = action === 'accept' || action === 'decline' ? offer : trip;
    if (!target) return;
    const path = `trips/${encodeURIComponent(target.id)}/${action}`;
    const controller = new AbortController(); activeActions.current.add(controller); actionBusy.current = true;
    setActionState({owner: session, busy: true, message: ''}); sequence.current++;
    async function reloadState() {
      const request = ++sequence.current;
      const data = parseDispatchState(await dispatchRequest(base, session!.accessToken, 'state', 'GET', undefined, controller.signal));
      if (!controller.signal.aborted && request === sequence.current) setNetwork({owner: session, data, error: '', receivedAt: Date.now()});
    }
    try {
      if (action === 'complete') {
        await completeTrip({tripId: target.id, signal: controller.signal,
          request: () => dispatchRequest(base, session.accessToken, path, 'POST', undefined, controller.signal),
          onConfirmed: receipt => {
            setCompletion(previous => previous?.owner === session && previous.trip.id === receipt.id ? previous : {owner: session, trip: receipt, dismissed: false});
            setNetwork(previous => previous?.owner === session && previous.data?.trip?.id === receipt.id
              ? {...previous, data: {...previous.data, trip: null}, error: ''} : previous);
          }, refresh: async () => {
            const expectedRevision = getRevision();
            await Promise.all([reloadState(), onlineSession?.sessionId
              ? getDriverSession(base, session.accessToken, onlineSession.sessionId, controller.signal).then(value => {
                if (!controller.signal.aborted) update(value, expectedRevision);
              }) : Promise.resolve()]);
          },
          onRefreshError: () => setNetwork(previous => previous?.owner === session ? {...previous, error: 'Chưa cập nhật được danh sách chuyến. Vui lòng thử lại.'} : previous),
        });
      } else {
        await dispatchRequest(base, session.accessToken, path, 'POST', undefined, controller.signal);
        await reloadState();
      }
    } catch (cause) {
      if (!controller.signal.aborted) setActionState({owner: session, busy: false,
        message: cause instanceof Error ? cause.message : 'Không thể kết nối điều phối chuyến. Vui lòng thử lại.'});
    } finally {
      if (!controller.signal.aborted) actionBusy.current = false;
      activeActions.current.delete(controller);
      if (!controller.signal.aborted) setActionState(previous => previous?.owner === session ? {...previous, busy: false} : previous);
      refresh();
    }
  }, [session, offer, trip, refresh, onlineSession?.sessionId, getRevision, update]);

  const value = useMemo<DispatchContextValue>(() => ({state: ownNetwork?.data ?? null, fix: ownGps?.fix ?? null, access,
    locationError: ownGps?.error ?? '', connectionError: ownNetwork?.error ?? '', offer, trip, busy: ownAction?.busy ?? false,
    message: ownAction?.message ?? '', now, requestPosition, refresh, clearMessage, perform,
    completedTrip: ownCompletion && !ownCompletion.dismissed ? ownCompletion.trip : null, dismissCompletedTrip, statisticsRevision: revision}),
  [ownNetwork, ownGps, access, offer, trip, ownAction, ownCompletion, now, requestPosition, refresh, clearMessage, perform, dismissCompletedTrip, revision]);
  return <DispatchContext.Provider value={value}>{children}</DispatchContext.Provider>;
}
export function useDriverDispatch() {
  const context = useContext(DispatchContext);
  if (!context) throw new Error('DriverDispatchProvider is required.');
  return context;
}
