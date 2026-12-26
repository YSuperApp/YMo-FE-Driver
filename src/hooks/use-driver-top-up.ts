import {uuid} from 'expo';
import {useCallback, useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';

import {requestTopUp, type DriverTopUp} from '@/services/driver-top-up';
import {useDriverAuth} from '@/stores/driver-auth';

export function useDriverTopUp() {
  const {session} = useDriverAuth();
  const [result, setResult] = useState<{owner: typeof session; data: DriverTopUp | null; error: string} | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const owner = useRef(session); owner.current = session;
  const operation = useRef(false), refreshing = useRef(false);
  const attempt = useRef<{owner: typeof session; amount: number; requestId: string} | null>(null);
  const activeId = useRef<{owner: typeof session; id: string} | null>(null);
  const queuedId = useRef<{owner: typeof session; id: string} | null>(null);
  const revision = useRef(0);
  const latestResult = useRef(result); latestResult.current = result;
  const cancellations = useRef(new Map<string, {owner: typeof session; task: Promise<DriverTopUp | undefined>}>());
  const lifetime = useRef(new AbortController());
  const base = process.env.EXPO_PUBLIC_API_URL ?? '';
  const data = result?.owner === session ? result?.data ?? null : null;
  const error = result?.owner === session ? result?.error ?? '' : '';
  useEffect(() => {
    const controller = new AbortController(); lifetime.current = controller;
    operation.current = false; refreshing.current = false; setBusy(false); setChecking(false);
    cancellations.current.clear(); setCancelling(false);
    return () => controller.abort();
  }, [session]);

  const refresh = useCallback(async (requestedId?: string): Promise<void> => {
    const hasQueuedRequest = () => queuedId.current?.owner === session;
    if (!session) return;
    if (requestedId) queuedId.current = {owner: session, id: requestedId};
    if (refreshing.current || operation.current) return;
    refreshing.current = true; setChecking(true);
    const signal = lifetime.current.signal;
    const requestRevision = revision.current;
    const id = queuedId.current?.owner === session ? queuedId.current.id : activeId.current?.owner === session ? activeId.current.id : undefined;
    queuedId.current = null;
    const validId = typeof id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? id : null;
    if (validId) activeId.current = {owner: session, id: validId};
    try {
      const next = await requestTopUp(base, session.accessToken, validId ? `/${validId}` : '/latest', signal);
      if (next && validId && next.id !== validId) throw new Error('Dữ liệu nạp tiền không hợp lệ. Vui lòng thử lại.');
      if (!signal.aborted && owner.current === session && revision.current === requestRevision) {
        if (next) activeId.current = {owner: session, id: next.id};
        setResult(previous => ({owner: session,
          data: next?.status === 'Pending' && previous?.owner === session && previous.data?.id === next.id && previous.data.status === 'Pending'
            ? {...next, qrCode: next.qrCode ?? previous.data.qrCode, paymentDetails: next.paymentDetails ?? previous.data.paymentDetails} : next,
          error: next ? '' : previous?.owner === session ? previous.error : ''}));
      }
    } catch (cause) {
      if (!signal.aborted && owner.current === session && revision.current === requestRevision) setResult(previous => ({owner: session, data: previous?.owner === session ? previous.data : null,
        error: cause instanceof Error ? cause.message : 'Không thể kiểm tra thanh toán.'}));
    } finally {if (owner.current === session && revision.current === requestRevision) {
      refreshing.current = false;
      if (!signal.aborted) {setChecking(false); if (hasQueuedRequest()) void refresh();}
    }}
  }, [base, session]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {setForeground(state === 'active'); if (state === 'active') void refresh();});
    return () => subscription.remove();
  }, [refresh]);
  useEffect(() => {
    if (!foreground || data?.status !== 'Pending') return;
    const timer = setInterval(() => {void refresh();}, 10000);
    return () => clearInterval(timer);
  }, [data?.status, foreground, refresh]);

  async function pay(amount: number) {
    if (!session || operation.current || refreshing.current) return;
    operation.current = true; setBusy(true);
    const signal = lifetime.current.signal;
    if (attempt.current?.owner !== session || attempt.current.amount !== amount) attempt.current = {owner: session, amount, requestId: uuid.v4()};
    try {
      const next = await requestTopUp(base, session.accessToken, '', signal, {requestId: attempt.current.requestId, amount});
      if (signal.aborted || owner.current !== session || !next) return;
      if (next.amount !== String(amount)) throw new Error('Dữ liệu nạp tiền không hợp lệ. Vui lòng thử lại.');
      activeId.current = {owner: session, id: next.id}; setResult({owner: session, data: next, error: ''});
      return next;
    } catch (cause) {
      if (!signal.aborted && owner.current === session) setResult(previous => ({owner: session, data: previous?.owner === session ? previous.data : null,
        error: cause instanceof Error ? cause.message : 'Không thể mở trang thanh toán.'}));
    } finally {if (owner.current === session) {operation.current = false; if (!signal.aborted) {setBusy(false); void refresh();}}}
  }
  const cancel = useCallback(async (id: string): Promise<DriverTopUp | undefined> => {
    if (!session || owner.current !== session || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return;
    const inflight = cancellations.current.get(id);
    if (inflight?.owner === session) return inflight.task;
    const current = latestResult.current?.owner === session ? latestResult.current.data : null;
    if (current?.id === id && current.status !== 'Pending') return current;
    const signal = lifetime.current.signal;
    let task!: Promise<DriverTopUp | undefined>;
    task = (async () => {
      operation.current = true; revision.current++; refreshing.current = false; setChecking(false);
      queuedId.current = activeId.current?.owner === session && activeId.current.id !== id ? activeId.current : null;
      setCancelling(true);
      setResult(previous => ({owner: session, data: previous?.owner === session && previous.data
        ? previous.data.id === id ? {...previous.data, qrCode: null, paymentDetails: null} : previous.data : null, error: ''}));
      try {
        const next = await requestTopUp(base, session.accessToken, `/${id}/cancel`, signal);
        if (signal.aborted || owner.current !== session || !next) return;
        if (next.id !== id || next.status === 'Pending') throw new Error('Chưa hủy được yêu cầu nạp tiền. Vui lòng kiểm tra trạng thái và thử hủy lại.');
        attempt.current = null;
        setResult(previous => previous?.owner === session && previous.data && previous.data.id !== id ? previous : {owner: session, data: {...next, qrCode: null, paymentDetails: null}, error: ''});
        return next;
      } catch (cause) {
        if (!signal.aborted && owner.current === session) setResult(previous => ({owner: session, data: previous?.owner === session ? previous.data : null,
          error: cause instanceof Error ? cause.message : 'Chưa hủy được yêu cầu nạp tiền. Vui lòng thử lại.'}));
      } finally {
        if (cancellations.current.get(id)?.task === task) cancellations.current.delete(id);
        if (!signal.aborted && owner.current === session) {
          const remaining = [...cancellations.current.values()].some(value => value.owner === session);
          operation.current = remaining; setCancelling(remaining);
          if (!remaining && queuedId.current?.owner === session) void refresh();
        }
      }
    })();
    cancellations.current.set(id, {owner: session, task});
    return task;
  }, [base, session, refresh]);
  function newPayment() {attempt.current = null; activeId.current = null; setResult({owner: session, data: null, error: ''});}
  return {data, error, busy, checking, cancelling, pay, refresh, cancel, newPayment};
}
