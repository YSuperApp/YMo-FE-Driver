import { useCallback, useEffect, useState } from 'react';

import { readDriverBank, type DriverBank } from '@/services/driver-bank';
import { useDriverAuth } from '@/stores/driver-auth';

export function useDriverBank() {
  const {session} = useDriverAuth();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    owner: typeof session; revision: number; data: DriverBank | null; error: string;
  } | null>(null);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    readDriverBank(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult({owner: session, revision, data, error: ''}); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setResult({owner: session, revision, data: null,
        error: cause instanceof Error ? cause.message : 'Không thể tải thông tin ngân hàng. Vui lòng thử lại.'}); });
    return () => controller.abort();
  }, [session, revision]);
  const current = session && result?.owner === session && result.revision === revision ? result : null;
  return {data: current?.data ?? null, error: current?.error ?? '', loading: !!session && !current, refresh};
}
