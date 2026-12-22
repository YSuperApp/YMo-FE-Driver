import { createContext, useCallback, useContext, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import type { DriverSession } from '@/services/driver-sessions';
import { useDriverAuth } from '@/stores/driver-auth';

type DriverSessionState = {
  current: DriverSession | null | undefined;
  update: (next: DriverSession | undefined, expectedRevision?: number) => void;
  getRevision: () => number;
};

const DriverSessionContext = createContext<DriverSessionState | null>(null);

export function DriverSessionProvider({ children }: PropsWithChildren) {
  const { session } = useDriverAuth();
  const [snapshot, setSnapshot] = useState<{ owner: typeof session; current: DriverSession | null } | null>(null);
  const revision = useRef(0);
  const getRevision = useCallback(() => revision.current, []);
  const update = useCallback((next: DriverSession | undefined, expectedRevision?: number) => {
    if (!session || (expectedRevision !== undefined && expectedRevision !== revision.current)) return;
    revision.current++;
    setSnapshot(previous => ({
      owner: session,
      current: next ?? (previous?.owner === session && previous.current?.summaryIsFinal ? previous.current : null),
    }));
  }, [session]);
  const current = session && snapshot?.owner === session ? snapshot.current : undefined;
  const value = useMemo(() => ({ current, update, getRevision }), [current, getRevision, update]);
  return <DriverSessionContext.Provider value={value}>{children}</DriverSessionContext.Provider>;
}

export function useDriverSession() {
  const state = useContext(DriverSessionContext);
  if (!state) throw new Error('DriverSessionProvider is required.');
  return state;
}
