import {createContext, type PropsWithChildren, useContext} from 'react';

import {useDriverTopUp as useTopUpState} from '@/hooks/use-driver-top-up';

const Context = createContext<ReturnType<typeof useTopUpState> | null>(null);
export function DriverTopUpProvider({children}: PropsWithChildren) {
  const value = useTopUpState();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useDriverTopUp() {
  const value = useContext(Context);
  if (!value) throw new Error('DriverTopUpProvider is required.');
  return value;
}
