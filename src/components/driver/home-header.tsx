import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';
import { driverImageSource } from '@/services/driver-profile';
import { useDriverAuth } from '@/stores/driver-auth';

import { DriverIcon } from './driver-icon';

export function HomeHeader({ onNotifications, avatarReference }: { onNotifications: () => void; avatarReference?: string | null }) {
  const { session } = useDriverAuth();
  const avatar = driverImageSource(process.env.EXPO_PUBLIC_API_URL ?? '', session?.accessToken ?? '', avatarReference);
  return (
    <View style={styles.header}>
      <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={styles.brand} />
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Thông báo" onPress={onNotifications} style={({ pressed }) => [styles.notification, pressed && styles.pressed]}>
          <DriverIcon name="bell" size={24} color="#283A79" />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Mở tài khoản" onPress={() => router.navigate('/profile')} style={({ pressed }) => [styles.avatarButton, pressed && styles.pressed]}>
          <Image source={avatar ?? require('@/assets/images/driver-avatar.svg')} cachePolicy="none" style={styles.avatar} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: 64, paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { width: 104, height: 52 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  notification: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  avatarButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.offline },
  pressed: { opacity: 0.65 },
});
