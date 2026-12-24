import {HubConnectionBuilder, HubConnectionState, LogLevel} from '@microsoft/signalr';
import {createContext, type PropsWithChildren, useContext, useEffect, useState, useSyncExternalStore} from 'react';
import {AppState} from 'react-native';

import {NotificationFeed, notificationRequest, parseNotificationPage} from '@/services/driver-notifications';
import {useDriverAuth} from './driver-auth';

type Notifications = ReturnType<typeof useNotificationFeed>;
const NotificationsContext = createContext<Notifications | null>(null);

function useNotificationFeed() {
  const {session} = useDriverAuth();
  const [owner, setOwner] = useState<{session: typeof session; feed: NotificationFeed} | null>(null);
  const feed = owner?.session === session ? owner?.feed : undefined;
  const [empty] = useState(() => new NotificationFeed(async () => {throw new Error('Chưa đăng nhập.');}, async () => {}));
  const active = feed ?? empty;
  const state = useSyncExternalStore(active.subscribe, active.getSnapshot, active.getSnapshot);
  const [connectionState, setConnectionState] = useState('Đang kết nối');

  useEffect(() => {
    if (!session) return;
    const base = process.env.EXPO_PUBLIC_API_URL ?? '';
    const abort = new AbortController(); let disposed = false; let connecting = false;
    const next = new NotificationFeed(
      async (page, unreadOnly) => parseNotificationPage(await notificationRequest(base, session.accessToken, `?page=${page}&pageSize=20&unreadOnly=${unreadOnly}`, 'GET', undefined, abort.signal)),
      (path, method, body) => notificationRequest(base, session.accessToken, path, method, body, abort.signal),
    );
    const connection = new HubConnectionBuilder().withUrl(`${base.trim().replace(/\/+$/, '')}/hubs/driver-sessions`,
      {accessTokenFactory: () => session.accessToken, withCredentials: false}).configureLogging(LogLevel.None)
      .withAutomaticReconnect({nextRetryDelayInMilliseconds: context => Math.min(30000, 1000 * 2 ** Math.min(context.previousRetryCount, 5))}).build();
    connection.on('NotificationsChanged', () => {void next.refresh();});
    connection.onreconnecting(() => {if (!disposed) setConnectionState('Đang kết nối lại');});
    connection.onreconnected(() => {if (!disposed) {setConnectionState('Đang kết nối trực tiếp'); void next.refresh();}});
    connection.onclose(() => {if (!disposed) setConnectionState('Mất kết nối trực tiếp');});
    async function connect() {
      if (disposed || connecting || connection.state !== HubConnectionState.Disconnected || !base.trim()) return;
      connecting = true;
      try {await connection.start(); if (!disposed) {setConnectionState('Đang kết nối trực tiếp'); await next.refresh();}}
      catch {if (!disposed) setConnectionState('Đang kết nối lại');}
      finally {connecting = false; if (disposed) void connection.stop().catch(() => {});}
    }
    void next.refresh().then(() => {if (!disposed) setOwner({session, feed: next});}); void connect();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {void next.refresh(); void connect();}
    }, 30000);
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') {void next.refresh(); void connect();}
    });
    return () => {disposed = true; clearInterval(timer); subscription.remove(); next.dispose(); abort.abort(); void connection.stop().catch(() => {});};
  }, [session]);

  return {...state, connectionState,
    refresh: active.refresh, loadMore: active.loadMore, setUnreadOnly: active.setUnreadOnly,
    markRead: (id: string, isRead = true) => active.mutate(`/${encodeURIComponent(id)}/read`, 'PUT', {isRead}),
    markAllRead: () => active.mutate('/read-all', 'PUT'),
    deleteNotification: (id: string) => active.mutate(`/${encodeURIComponent(id)}`, 'DELETE'),
  };
}

export function DriverNotificationsProvider({children}: PropsWithChildren) {
  const value = useNotificationFeed();
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}
export function useDriverNotifications() {
  const value = useContext(NotificationsContext);
  if (!value) throw new Error('DriverNotificationsProvider is required.');
  return value;
}
