import { createContext, type PropsWithChildren, useCallback, useContext, useMemo, useState } from 'react';

import { demoNotifications, type DriverNotification } from '@/constants/demo-notifications';
import { unreadNotificationCount } from '@/utils/notifications';

import { useDriverAuth } from './driver-auth';

type DriverNotifications = {
  notifications: readonly DriverNotification[];
  readIds: ReadonlySet<string>;
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
};
const NotificationsContext = createContext<DriverNotifications | null>(null);
const emptyReadIds: ReadonlySet<string> = new Set();

export function DriverNotificationsProvider({ children }: PropsWithChildren) {
  const { session } = useDriverAuth();
  const [readState, setReadState] = useState(() => ({ owner: session, ids: new Set<string>() }));
  const readIds = readState.owner === session ? readState.ids : emptyReadIds;
  const markRead = useCallback((id: string) => {
    setReadState(previous => ({ owner: session, ids: new Set([...(previous.owner === session ? previous.ids : emptyReadIds), id]) }));
  }, [session]);
  const markAllRead = useCallback(() => setReadState({ owner: session, ids: new Set(demoNotifications.map(item => item.id)) }), [session]);
  const value = useMemo(() => ({ notifications: demoNotifications, readIds, unreadCount: unreadNotificationCount(demoNotifications, readIds), markRead, markAllRead }), [markAllRead, markRead, readIds]);
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useDriverNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('DriverNotificationsProvider is required.');
  return context;
}
