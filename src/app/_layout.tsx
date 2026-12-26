import { View } from '@/components/localized';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';


import { driverColors } from '@/constants/driver-theme';
import { DriverAuthProvider, useDriverAuth } from '@/stores/driver-auth';
import { DriverSessionProvider } from '@/stores/driver-session';
import { DriverDispatchProvider } from '@/stores/driver-dispatch';
import { LanguageProvider, useLanguage } from '@/stores/language';
import { useDriverSessionHeartbeat } from '@/hooks/use-driver-session-heartbeat';
import { DriverDispatchOverlays } from '@/components/driver/dispatch-offer-dialog';
import { useActiveTripNavigation } from '@/hooks/use-active-trip-navigation';
import { useDriverPush } from '@/hooks/use-driver-push';
import { DriverNotificationsProvider } from '@/stores/driver-notifications';
import { DriverTopUpProvider } from '@/stores/driver-top-up';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return <DriverAuthProvider><DriverSessionProvider><LanguageProvider><DriverDispatchProvider><DriverNotificationsProvider><DriverTopUpProvider><RootNavigator /></DriverTopUpProvider></DriverNotificationsProvider></DriverDispatchProvider></LanguageProvider></DriverSessionProvider></DriverAuthProvider>;
}

function RootNavigator() {
  useDriverSessionHeartbeat();
  const { session } = useDriverAuth();
  const { ready } = useLanguage();
  useDriverPush(ready);
  useActiveTripNavigation(ready);
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;
  return (
    <View style={{ flex: 1, backgroundColor: driverColors.surface }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: driverColors.surface } }}>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="active-trip" />
          <Stack.Screen name="face-verification" options={{ gestureEnabled: false }} />
          <Stack.Screen name="explore" />
          <Stack.Screen name="account-details" />
          <Stack.Screen name="trip-preferences" />
          <Stack.Screen name="support" />
          <Stack.Screen name="bank-account" />
          <Stack.Screen name="wallet-top-up" />
          <Stack.Screen name="wallet-top-up-qr" />
        </Stack.Protected>
      </Stack>
      <DriverDispatchOverlays />
    </View>
  );
}
