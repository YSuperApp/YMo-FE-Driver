import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { loginDriver, type DriverAuthSession } from '@/services/driver-auth';

type DriverAuth = {
  session: DriverAuthSession | null;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => void;
};

const AuthContext = createContext<DriverAuth | null>(null);

export function DriverAuthProvider({ children }: PropsWithChildren) {
  // Keep credentials/tokens out of browser storage. Reloading the app requires login again.
  const [session, setSession] = useState<DriverAuthSession | null>(null);
  const signIn = useCallback(async (username: string, password: string) => {
    setSession(await loginDriver(process.env.EXPO_PUBLIC_API_URL ?? '', username, password));
  }, []);
  const signOut = useCallback(() => setSession(null), []);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(signOut, Math.max(0, Date.parse(session.expiresAt) - Date.now()));
    return () => clearTimeout(timer);
  }, [session, signOut]);
  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useDriverAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('DriverAuthProvider is required.');
  return auth;
}
