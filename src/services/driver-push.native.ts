import {requireOptionalNativeModule} from 'expo';
import Constants from 'expo-constants';
import {AppState, Platform} from 'react-native';

import type {DriverAuthSession} from './driver-auth';
import type {PushCallbacks} from './driver-push';
import {driverPushChannel, driverPushSound, pushTarget, PushDeduplication} from './driver-push-core';
import {notificationRequest} from './driver-notifications';

let activeOwner: {driverId: string; seen: PushDeduplication} | null = null;

export async function startDriverPush(session: DriverAuthSession, callbacks: PushCallbacks, signal: AbortSignal): Promise<() => void> {
  if (Platform.OS !== 'android') {callbacks.status('unsupported'); return () => {};}
  if (signal.aborted) return () => {};
  // The notifications entry point requires native code at import time, even with a lazy import.
  if (!requireOptionalNativeModule('ExpoPushTokenManager')) {callbacks.status('rebuild-required'); return () => {};}
  const Notifications = await import('expo-notifications');
  if (signal.aborted) return () => {};
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (typeof projectId !== 'string' || !projectId.trim()) {callbacks.status('unconfigured'); return () => {};}
  const owner = {driverId: session.driverId, seen: new PushDeduplication()}; activeOwner = owner;
  let disposed = false, registering = false, token = '', prompted = false;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  const subscriptions: {remove: () => void}[] = [];
  const base = process.env.EXPO_PUBLIC_API_URL ?? '';
  const revoke = async (value: string) => {
    if (!value) return;
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 3000);
    try {await notificationRequest(base, session.accessToken, '/devices', 'DELETE', {token: value}, controller.signal);} catch { /* Bounded lease also expires abandoned registrations. */ }
    finally {clearTimeout(timer);}
  };
  const cleanup = () => {
    if (disposed) return;
    disposed = true; clearTimeout(retryTimer); subscriptions.forEach(subscription => subscription.remove());
    if (activeOwner === owner) activeOwner = null;
    void revoke(token);
    void Notifications.dismissAllNotificationsAsync().catch(() => {});
  };
  signal.addEventListener('abort', cleanup, {once: true});
  Notifications.setNotificationHandler({handleNotification: async notification => {
    const target = pushTarget(notification.request.content.data);
    const show = !!target && !!activeOwner && target.driverId === activeOwner.driverId && activeOwner.seen.accept(target.notificationId);
    return {shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false};
  }});
  const tap = (data: unknown) => {
    const target = pushTarget(data);
    if (!disposed && !signal.aborted && target?.driverId === session.driverId) callbacks.tapped(target);
  };
  subscriptions.push(Notifications.addNotificationReceivedListener(notification => {
    if (!disposed && pushTarget(notification.request.content.data)?.driverId === session.driverId) callbacks.received();
  }));
  subscriptions.push(Notifications.addNotificationResponseReceivedListener(response => {
    tap(response.notification.request.content.data); void Notifications.clearLastNotificationResponseAsync().catch(() => {});
  }));
  async function register() {
    if (disposed || signal.aborted || registering) return;
    clearTimeout(retryTimer);
    registering = true;
    try {
      await Notifications.setNotificationChannelAsync(driverPushChannel, {
        name: 'Thông báo tài xế', importance: Notifications.AndroidImportance.HIGH, sound: driverPushSound, vibrationPattern: [0, 250, 200, 250],
      });
      let permission = await Notifications.getPermissionsAsync();
      if (!permission.granted && permission.canAskAgain && !prompted) {
        prompted = true; permission = await Notifications.requestPermissionsAsync();
      }
      if (disposed || signal.aborted) return;
      if (!permission.granted) {await revoke(token); token = ''; callbacks.status('denied'); return;}
      const next = (await Notifications.getExpoPushTokenAsync({projectId})).data;
      if (disposed || signal.aborted) return;
      if (token && token !== next) await revoke(token);
      token = next;
      await notificationRequest(base, session.accessToken, '/devices', 'PUT', {token}, signal);
      if (disposed || signal.aborted) {await revoke(token); return;}
      callbacks.status('enabled');
    } catch {
      if (!disposed && !signal.aborted) {
        callbacks.status('unavailable');
        if (AppState.currentState === 'active') retryTimer = setTimeout(() => {void register();}, 30000);
      }
      else await revoke(token);
    } finally {registering = false;}
  }
  subscriptions.push(Notifications.addPushTokenListener(() => {void register();}));
  subscriptions.push(AppState.addEventListener('change', state => {if (state === 'active') void register();}));
  try {
    const response = await Notifications.getLastNotificationResponseAsync();
    if (!disposed && !signal.aborted && response) {
      tap(response.notification.request.content.data);
      await Notifications.clearLastNotificationResponseAsync();
    }
    await register();
  } catch {if (!disposed) callbacks.status('unavailable');}
  return () => {signal.removeEventListener('abort', cleanup); cleanup();};
}
