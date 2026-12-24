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

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return <DriverAuthProvider><DriverSessionProvider><LanguageProvider><DriverDispatchProvider><RootNavigator /></DriverDispatchProvider></LanguageProvider></DriverSessionProvider></DriverAuthProvider>;
}

function RootNavigator() {
  useDriverSessionHeartbeat();
  const { session } = useDriverAuth();
  const { ready } = useLanguage();
  useActiveTripNavigation(ready);
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;
  return (
    <View style={{ flex: 1, backgroundColor: driverColors.surface }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: driverColors.surface } }}>
        <Stack.Screen name="trip-demo" />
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
        </Stack.Protected>
      </Stack>
      <DriverDispatchOverlays />
    </View>
  );
}
