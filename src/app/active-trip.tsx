import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { ActiveTripScreen } from '@/components/driver/active-trip-screen';
import { DriverIcon } from '@/components/driver/driver-icon';
import { driverColors as c } from '@/constants/driver-theme';
import { useDriverDispatch } from '@/stores/driver-dispatch';
import { activeTripId } from '@/utils/active-trip-navigation';
import { useActiveTripRoute } from '@/hooks/use-active-trip-route';

export default function ActiveTripPage() {
  const { trip, fix, state, busy, perform, connectionError, refresh } = useDriverDispatch();
  const route = useActiveTripRoute(trip, fix);
  const active = activeTripId(trip) !== null;
  function home() { router.replace('/(tabs)'); }
  function back() { if (router.canGoBack()) router.back(); else home(); }
  if (active && trip) return <ActiveTripScreen key={trip.id} trip={trip} fix={fix} route={route} busy={busy} connectionError={connectionError}
    onAction={action => {void perform(action);}} onBack={back} onSupport={() => router.push('/support')} onRefresh={refresh}/>;
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.container}>
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={back} style={s.back}>
          <View style={s.backArrow}><DriverIcon name="arrow" color={c.ink} size={20}/></View>
        </Pressable>
        <Text accessibilityRole="header" style={s.title}>Chuyến đang chạy</Text>
        <View style={s.back}/>
      </View>
      <View style={s.empty}>
        {!state && !connectionError ? <><ActivityIndicator color={c.primary}/><Text style={s.description}>Đang cập nhật chuyến đi…</Text></> : <>
          <View style={s.emptyIcon}><DriverIcon name="car" color={c.primary} size={36}/></View>
          <Text accessibilityRole="header" style={s.emptyTitle}>{connectionError ? 'Chưa thể cập nhật chuyến' : 'Không có chuyến đang chạy'}</Text>
          <Text style={s.description}>{connectionError || 'Chuyến đã kết thúc hoặc hiện chưa có chuyến được giao cho bạn.'}</Text>
          {!!connectionError && <Pressable accessibilityRole="button" onPress={refresh} style={s.retry}><Text style={s.retryText}>Thử lại</Text></Pressable>}
          <Pressable accessibilityRole="button" onPress={home} style={s.primary}><Text style={s.primaryText}>Về trang chủ</Text></Pressable>
        </>}
      </View>
    </View>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: c.surface}, container: {flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center'},
  header: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border},
  back: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'}, backArrow: {transform: [{rotate: '180deg'}]},
  title: {flex: 1, fontSize: 18, fontWeight: '800', color: c.ink, textAlign: 'center'},
  empty: {flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 28},
  emptyIcon: {width: 80, height: 80, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: c.primarySoft},
  emptyTitle: {fontSize: 19, fontWeight: '800', color: c.ink, textAlign: 'center'}, description: {fontSize: 14, lineHeight: 21, color: c.secondary, textAlign: 'center'},
  primary: {minHeight: 48, borderRadius: 14, backgroundColor: c.primary, paddingHorizontal: 28, justifyContent: 'center'}, primaryText: {color: c.surface, fontSize: 14, fontWeight: '700'},
  retry: {minHeight: 44, paddingHorizontal: 24, justifyContent: 'center'}, retryText: {color: c.primary, fontWeight: '700'},
});
