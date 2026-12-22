import { Image, Pressable, Text, View } from '@/components/localized';
import { StyleSheet } from 'react-native';

import { demoNotificationToday, type DriverNotification } from '@/constants/demo-notifications';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';

import { DriverIcon, type DriverIconName } from './driver-icon';

const icons: Record<DriverNotification['kind'], DriverIconName> = { deposit: 'wallet', trip: 'car', withdrawal: 'logOut', profile: 'idCard', policy: 'document' };

export function NotificationListItem({ notification, unread, onPress }: { notification: DriverNotification; unread: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${notification.title}${unread ? ', chưa đọc' : ', đã đọc'}. ${notification.body}`} onPress={onPress} style={({ pressed }) => [s.row, unread ? s.unread : s.read, pressed && s.pressed]}>
    <View style={s.icon}>
      <DriverIcon name={icons[notification.kind]} size={27} color={notification.kind === 'withdrawal' ? c.destination : c.primary} />
      {notification.kind === 'deposit' && <View style={s.depositBadge}><DriverIcon name="plusCircle" size={15} color={c.destination} /></View>}
      {notification.kind === 'profile' && <Image source={require('@/assets/images/driver-icons/verified.svg')} style={s.verified} accessible={false} />}
    </View>
    <View style={s.content}>
      <Text style={s.title}>{notification.title}</Text>
      <Text style={s.body}>{notification.body}</Text>
      <Text style={s.time}>{notification.date === demoNotificationToday ? notification.time : `Hôm qua, ${notification.time}`}</Text>
    </View>
    {unread && <View style={s.dot} />}
  </Pressable>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 10, minHeight: 76, marginBottom: 5 },
  unread: { backgroundColor: '#EAF7FE', borderRadius: 11 },
  read: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#DFE9F9' },
  icon: { width: 43, height: 43, borderRadius: 12, backgroundColor: '#E0F2FF', alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  content: { flex: 1, gap: 3 },
  title: { color: '#101432', fontSize: 14, lineHeight: 20, fontWeight: '800' },
  body: { color: driverAuthColors.muted, fontSize: 12, lineHeight: 18 },
  time: { color: '#657796', fontSize: 11, lineHeight: 16 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF8A00', marginTop: 10 },
  depositBadge: { position: 'absolute', right: -1, bottom: 3, borderRadius: 8, backgroundColor: c.surface },
  verified: { position: 'absolute', right: -2, bottom: 1, width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: c.surface },
  pressed: { opacity: 0.65 },
});
