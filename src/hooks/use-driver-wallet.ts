import { useCallback, useEffect, useState } from 'react';

import { readWallet, readWalletHistory, type Wallet, type WalletDirection, type WalletTransaction } from '@/services/driver-wallet';
import { useDriverAuth } from '@/stores/driver-auth';

const message = (cause: unknown) => cause instanceof Error ? cause.message : 'Không thể tải dữ liệu ví. Vui lòng thử lại.';

export function useDriverWallet(direction: WalletDirection, date: string | null) {
  const {session} = useDriverAuth();
  const [revision, setRevision] = useState(0);
  const key = `${direction}|${date ?? ''}|${revision}`;
  const [pagination, setPagination] = useState({owner: session, key, page: 1});
  const page = pagination.owner === session && pagination.key === key ? pagination.page : 1;
  const [summary, setSummary] = useState<{owner: typeof session; revision: number; data: Wallet | null; error: string} | null>(null);
  const [history, setHistory] = useState<{owner: typeof session; key: string; page: number; items: WalletTransaction[]; hasMore: boolean; error: string} | null>(null);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    readWallet(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken, controller.signal)
      .then(data => {if (!controller.signal.aborted) setSummary({owner: session, revision, data, error: ''});})
      .catch(cause => {if (!controller.signal.aborted) setSummary({owner: session, revision, data: null, error: message(cause)});});
    return () => controller.abort();
  }, [session, revision]);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    readWalletHistory(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken, {page, direction, date}, controller.signal)
      .then(data => {
        if (controller.signal.aborted) return;
        setHistory(previous => {
          const prior = page > 1 && previous?.owner === session && previous.key === key && previous.page === page - 1 ? previous.items : [];
          const ids = new Set(prior.map(item => item.id));
          return {owner: session, key, page, items: [...prior, ...data.items.filter(item => !ids.has(item.id))], hasMore: data.hasMore, error: ''};
        });
      }).catch(cause => {if (!controller.signal.aborted) setHistory(previous => ({owner: session, key, page,
        items: previous?.owner === session && previous.key === key ? previous.items : [], hasMore: false, error: message(cause)}));});
    return () => controller.abort();
  }, [session, key, page, direction, date]);

  const ownSummary = session && summary?.owner === session && summary.revision === revision ? summary : null;
  const ownHistory = session && history?.owner === session && history.key === key ? history : null;
  const walletLoading = !!session && !ownSummary;
  const historyLoading = !!session && (!ownHistory || ownHistory.page !== page);
  return {wallet: ownSummary?.data ?? null, walletError: ownSummary?.error ?? '', walletLoading,
    items: ownHistory?.items ?? [], historyError: ownHistory?.error ?? '', historyLoading: historyLoading && page === 1,
    loadingMore: historyLoading && page > 1, hasMore: ownHistory?.hasMore ?? false, refresh,
    loadMore: () => {if (ownHistory?.hasMore && !historyLoading && !ownHistory.error) setPagination({owner: session, key, page: page + 1});}};
}
