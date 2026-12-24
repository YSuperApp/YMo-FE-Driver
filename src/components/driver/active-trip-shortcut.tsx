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
    <View style={s.icon}><DriverIcon name="car" color={c.primary} size={23}/></View>
    <View style={s.copy}><Text style={s.title}>Bạn đang có chuyến</Text><Text style={s.subtitle}>Mở chuyến đang chạy</Text></View>
    <DriverIcon name="arrow" color={c.primary} size={18}/>
  </Pressable>;
}
const s = StyleSheet.create({
  link: {flexDirection: 'row', alignItems: 'center', gap: 12, margin: 16, padding: 14, borderRadius: 16, backgroundColor: c.primarySoft, minHeight: 72},
  icon: {width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface},
  copy: {flex: 1, gap: 3}, title: {fontSize: 15, fontWeight: '700', color: c.ink}, subtitle: {fontSize: 12, color: c.primary},
});
