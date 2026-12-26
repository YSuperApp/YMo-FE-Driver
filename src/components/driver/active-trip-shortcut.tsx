import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Pressable, Text, View } from '@/components/localized';
import { driverColors as c } from '@/constants/driver-theme';
import { useDriverDispatch } from '@/stores/driver-dispatch';
import { activeTripId } from '@/utils/active-trip-navigation';

import { DriverIcon } from './driver-icon';

export function ActiveTripShortcut() {
  const { trip } = useDriverDispatch();
  if (!activeTripId(trip)) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel="Mở chuyến đang chạy" onPress={() => router.navigate('/active-trip')} style={s.link}>
    <View style={s.icon}><DriverIcon name="car" color={c.primary} size={19}/></View>
    <View style={s.copy}><Text style={s.title}>Bạn đang có chuyến</Text><Text style={s.subtitle}>Mở chuyến đang chạy</Text></View>
    <DriverIcon name="arrow" color={c.primary} size={16}/>
  </Pressable>;
}
const s = StyleSheet.create({
  link: {flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: c.primarySoft, minHeight: 56},
  icon: {width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface},
  copy: {flex: 1, gap: 2}, title: {fontSize: 14, fontWeight: '700', color: c.ink}, subtitle: {fontSize: 11, color: c.primary},
});
