import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { driverColors } from '@/constants/driver-theme';
import { DriverAuthProvider, useDriverAuth } from '@/stores/driver-auth';
import { useDriverSessionHeartbeat } from '@/hooks/use-driver-session-heartbeat';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return <DriverAuthProvider><RootNavigator /></DriverAuthProvider>;
}

function RootNavigator() {
  useDriverSessionHeartbeat();
  const { session } = useDriverAuth();
  return (
    <View style={{ flex: 1, backgroundColor: driverColors.surface }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: driverColors.surface } }}>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="face-verification" options={{ gestureEnabled: false }} />
          <Stack.Screen name="explore" />
        </Stack.Protected>
      </Stack>
    </View>
  );
}
