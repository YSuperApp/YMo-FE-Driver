import { useCallback, useEffect, useRef, useState } from 'react';

import { requestTripPreferences, type TripPreferences } from '@/services/trip-preferences';
import { useDriverAuth } from '@/stores/driver-auth';

export function useTripPreferences() {
  const { session } = useDriverAuth();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{owner: typeof session; revision: number; data: TripPreferences | null; error: string; saving: boolean} | null>(null);
  const [message, setMessage] = useState('');
  const active = useRef<{controller: AbortController; busy: boolean} | null>(null);
  const refresh = useCallback(() => { setMessage(''); setRevision(value => value + 1); }, []);
  useEffect(() => {
    if (!session) return;
    const request = {controller: new AbortController(), busy: false}; active.current = request;
    requestTripPreferences(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken, request.controller.signal)
      .then(data => { if (!request.controller.signal.aborted) setState({owner: session, revision, data, saving: false, error: ''}); })
      .catch((cause: Error) => { if (!request.controller.signal.aborted) {
        setState({owner: session, revision, data: null, saving: false, error: cause.message}); setMessage(cause.message);
      } });
    return () => { request.controller.abort(); if (active.current === request) active.current = null; };
  }, [session, revision]);
  const current = state?.owner === session && state?.revision === revision ? state : null;
  const change = async (key: keyof TripPreferences, value: boolean) => {
    const request = active.current;
    if (!session || !current?.data || current.error || !request || request.busy) return;
    request.busy = true; const previous = current.data;
    setState({...current, data: {...previous, [key]: value}, saving: true});
    try {
      const data = await requestTripPreferences(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken, request.controller.signal, {...previous, [key]: value});
      if (!request.controller.signal.aborted) setState({...current, data, saving: false});
    } catch (cause) {
      if (!request.controller.signal.aborted) {
        const error = cause instanceof Error ? cause.message : 'Không thể tải hoặc lưu tùy chọn nhận chuyến. Vui lòng thử lại.';
        // A timed-out PUT may have committed. Require a fresh read before another edit.
        setState({...current, data: previous, saving: false, error}); setMessage(error);
      }
    } finally { request.busy = false; }
  };
  return {data: current?.data ?? null, loading: !current, saving: current?.saving ?? false, error: current?.error ?? '', message, closeMessage: () => setMessage(''), refresh, change};
}
