import { useCallback, useEffect, useState } from 'react';

import { fetchDriverProfile, type DriverOnboarding } from '@/services/driver-profile';
import { useDriverAuth } from '@/stores/driver-auth';

export function useDriverProfile() {
  const { session } = useDriverAuth();
  const [result, setResult] = useState<{ session: typeof session; revision: number; data: DriverOnboarding | null; error: string } | null>(null);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    let active = true;
    if (!session) return;
    fetchDriverProfile(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken)
      .then(data => { if (active) setResult({ session, revision, data, error: '' }); })
      .catch((cause: unknown) => { if (active) setResult(previous => ({ session, revision, data: previous?.session === session ? previous.data : null, error: cause instanceof Error ? cause.message : 'Không thể tải hồ sơ.' })); });
    return () => { active = false; };
  }, [session, revision]);
  const current = session && result?.session === session ? result : null;
  return { data: current?.data ?? null, error: current?.error ?? '', loading: !!session && (!current || current.revision !== revision), refresh };
}
