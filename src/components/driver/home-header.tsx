import { Image, Pressable, Text, View } from '@/components/localized';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';
import { driverImageSource } from '@/services/driver-profile';
import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverNotifications } from '@/stores/driver-notifications';

import { DriverIcon } from './driver-icon';

export function HomeHeader({ onNotifications, avatarReference }: { onNotifications: () => void; avatarReference?: string | null }) {
  const { session } = useDriverAuth();
  const { unreadCount } = useDriverNotifications();
  const avatar = useMemo(() => driverImageSource(process.env.EXPO_PUBLIC_API_URL ?? '', session?.accessToken ?? '', avatarReference), [session?.accessToken, avatarReference]);
  return (
    <View style={styles.header}>
      <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={styles.brand} />
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'} onPress={onNotifications} style={({ pressed }) => [styles.notification, pressed && styles.pressed]}>
          <DriverIcon name="bell" size={24} color="#283A79" />
          {unreadCount > 0 && <View testID="notifications-unread-badge" pointerEvents="none" style={styles.badge}><Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text></View>}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Mở cài đặt" onPress={() => router.navigate('/profile')} style={({ pressed }) => [styles.avatarButton, pressed && styles.pressed]}>
          <Image source={avatar ?? require('@/assets/images/driver-avatar.svg')} cachePolicy="memory" style={styles.avatar} />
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
  badge: { position: 'absolute', top: 2, right: 1, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, borderWidth: 2, borderColor: c.surface, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ED3B4F' },
  badgeText: { color: c.surface, fontSize: 9, lineHeight: 12, fontWeight: '800' },
  avatarButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.offline },
  pressed: { opacity: 0.65 },
});
