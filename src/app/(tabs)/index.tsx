import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvailabilityButton } from '@/components/driver/availability-button';
import { DriverMap } from '@/components/driver/driver-map';
import { HomeHeader } from '@/components/driver/home-header';
import { IncomeSheet } from '@/components/driver/income-sheet';
import { NotificationDialog } from '@/components/driver/notification-dialog';
import { driverColors } from '@/constants/driver-theme';
import { useDriverProfile } from '@/hooks/use-driver-profile';
import { checkDriverEligibility, getCurrentDriverSession, stopDriverSession } from '@/services/driver-sessions';
import { useDriverAuth } from '@/stores/driver-auth';

export default function DriverHome() {
  const { data, refresh } = useDriverProfile();
  const { session } = useDriverAuth();
  const online = data?.profile.isOnline ?? false;
  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [checking, setChecking] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  async function checkAvailability() {
    if (checking) return;
    if (!data?.vehicle || !session) { setAvailabilityMessage('Hãy kiểm tra hồ sơ và phương tiện trong mục Tài khoản.'); return; }
    setChecking(true);
    try {
      if (online) {
        const current = await getCurrentDriverSession(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken);
        if (current) await stopDriverSession(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken, current.sessionId);
        setAvailabilityMessage('Đã gửi yêu cầu ngừng nhận chuyến.');
        return;
      }
      const result = await checkDriverEligibility(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken, data.vehicle.id);
      if (!result.eligible) { setAvailabilityMessage(result.issues.map(issue => issue.message).join('\n')); return; }
      if (!result.requestId || !result.expiresAt || !result.faceCapture) { setAvailabilityMessage('Dịch vụ xác minh tạm thời chưa sẵn sàng. Vui lòng thử lại sau.'); return; }
      setAvailabilityMessage('');
      router.push({ pathname: '/face-verification', params: { requestId: result.requestId, expiresAt: result.expiresAt, motion: result.faceCapture.motion } });
    } catch (error) { setAvailabilityMessage(error instanceof Error ? error.message : 'Không thể kiểm tra điều kiện nhận chuyến.'); }
    finally { setChecking(false); refresh(); }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <ScrollView bounces={false} contentContainerStyle={styles.scroll} style={styles.screen}>
        <View style={styles.content}>
          <HomeHeader avatarReference={data?.profile.avatarUrl} onNotifications={() => setNotificationsVisible(true)} />
          <DriverMap>
            <AvailabilityButton online={online} onToggle={checkAvailability} />
          </DriverMap>
          <IncomeSheet online={online} />
          {!!availabilityMessage && <View style={styles.message}><Text accessibilityRole="alert">{availabilityMessage}</Text><Pressable accessibilityRole="button" onPress={() => setAvailabilityMessage('')} style={styles.close}><Text>Đóng</Text></Pressable></View>}
        </View>
      </ScrollView>
      <NotificationDialog visible={notificationsVisible} onClose={() => setNotificationsVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  message: { padding: 20, gap: 12, backgroundColor: driverColors.primarySoft },
  close: { padding: 12, alignItems: 'center' },
  safe: { flex: 1, backgroundColor: driverColors.surface },
  screen: { flex: 1 },
  scroll: { flexGrow: 1 },
  content: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', backgroundColor: driverColors.surface },
});
