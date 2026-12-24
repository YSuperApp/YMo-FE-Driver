import { View } from '@/components/localized';
import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvailabilityButton } from '@/components/driver/availability-button';
import { ActiveTripShortcut } from '@/components/driver/active-trip-shortcut';
import { DriverMap } from '@/components/driver/driver-map';
import { HomeHeader } from '@/components/driver/home-header';
import { IncomeSheet } from '@/components/driver/income-sheet';
import { NotificationDialog } from '@/components/driver/notification-dialog';
import { StopSessionDialog } from '@/components/driver/stop-session-dialog';
import { driverColors } from '@/constants/driver-theme';
import { useDriverProfile } from '@/hooks/use-driver-profile';
import { checkDriverEligibility, DriverSessionError, driverStopMessage, stopCurrentDriverSession } from '@/services/driver-sessions';
import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverSession } from '@/stores/driver-session';
import { useDriverDispatch } from '@/stores/driver-dispatch';

export default function DriverHome() {
  const { data, refresh } = useDriverProfile();
  const { session } = useDriverAuth();
  const dispatch = useDriverDispatch();
  const { current: driverSession, update: updateDriverSession } = useDriverSession();
  const online = driverSession === undefined ? data?.profile.isOnline ?? false : driverSession?.isOnline ?? false;
  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [checking, setChecking] = useState(false);
  const [stopPrompt, setStopPrompt] = useState<{ sessionId?: string; error: string; result: string } | null>(null);
  const stopRequest = useRef(false);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const cancelStop = useCallback(() => { if (!stopRequest.current) setStopPrompt(null); }, []);
  const confirmStop = useCallback(async () => {
    if (stopRequest.current || !stopPrompt || !session) return;
    stopRequest.current = true; setChecking(true);
    setStopPrompt(previous => previous ? { ...previous, error: '', result: '' } : null);
    try {
      const stopped = await stopCurrentDriverSession(process.env.EXPO_PUBLIC_API_URL ?? '', session.accessToken, stopPrompt.sessionId);
      updateDriverSession(stopped);
      if (stopped && !stopped.isOnline && stopped.summaryIsFinal) setStopPrompt(null);
      else if (!stopped || !stopped.isOnline) setStopPrompt(previous => previous ? { ...previous, result: driverStopMessage(stopped) } : null);
      else setStopPrompt(previous => previous ? { ...previous, error: driverStopMessage(stopped) } : null);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Chưa thể ngừng nhận chuyến. Vui lòng thử lại.';
      setStopPrompt(previous => previous ? cause instanceof DriverSessionError && cause.code === 'SESSION_CHANGED'
        ? { ...previous, result: message } : { ...previous, error: message } : null);
    } finally { stopRequest.current = false; setChecking(false); refresh(); }
  }, [refresh, session, stopPrompt, updateDriverSession]);
  async function checkAvailability() {
    if (checking || stopRequest.current) return;
    if (online) {
      setAvailabilityMessage('');
      setStopPrompt({ sessionId: driverSession?.sessionId, error: '', result: '' });
      return;
    }
    if (!data?.vehicle || !session) { setAvailabilityMessage('Hãy kiểm tra hồ sơ và phương tiện trong mục Tài khoản.'); return; }
    setChecking(true);
    try {
      if (dispatch.state?.enabled && !await dispatch.requestPosition()) {
        setAvailabilityMessage('Cần cho phép vị trí chính xác để nhận chuyến gần bạn.'); return;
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
          <HomeHeader avatarReference={data?.profile.avatarUrl} onNotifications={() => router.navigate('/notifications')} />
          <DriverMap vehicleType={data?.vehicle?.vehicleType}>
            <AvailabilityButton online={online} onToggle={checkAvailability} disabled={checking} />
          </DriverMap>
          <ActiveTripShortcut />
          <IncomeSheet online={online} />
        </View>
      </ScrollView>
      {stopPrompt && <StopSessionDialog busy={checking} error={stopPrompt.error} result={stopPrompt.result} onCancel={cancelStop} onConfirm={confirmStop} />}
      <NotificationDialog visible={!stopPrompt && !!availabilityMessage} message={availabilityMessage || undefined}
        onClose={() => setAvailabilityMessage('')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: driverColors.surface },
  screen: { flex: 1 },
  scroll: { flexGrow: 1 },
  content: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', backgroundColor: driverColors.surface },
});
