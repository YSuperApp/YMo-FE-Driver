import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { ActiveTripCard } from '@/components/driver/active-trip-card';
import { DriverIcon } from '@/components/driver/driver-icon';
import { MapSurface } from '@/components/driver/map-surface';
import { driverColors as c } from '@/constants/driver-theme';
import { useDriverDispatch } from '@/stores/driver-dispatch';
import { activeTripId } from '@/utils/active-trip-navigation';

export default function ActiveTripPage() {
  const { trip, fix, state, connectionError, refresh } = useDriverDispatch();
  const [recenter, setRecenter] = useState(0);
  const active = activeTripId(trip) !== null;
  function home() { router.replace('/(tabs)'); }
  function back() { if (router.canGoBack()) router.back(); else home(); }
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.container}>
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={back} style={s.back}>
          <View style={s.backArrow}><DriverIcon name="arrow" color={c.ink} size={20}/></View>
        </Pressable>
        <Text accessibilityRole="header" style={s.title}>Chuyến đang chạy</Text>
        <View style={s.back}/>
      </View>
      {active && trip ? <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.map}>
          <MapSurface fix={fix} trip={trip} hexagons={[]} recenter={recenter} vehicleType={trip.vehicleType}/>
          <Pressable accessibilityRole="button" accessibilityLabel="Đưa bản đồ về chuyến đang chạy" onPress={() => setRecenter(value => value + 1)} style={s.recenter}>
            <DriverIcon name="locate" color={c.primary} size={23}/>
          </Pressable>
        </View>
        <View style={s.meta}>
          <Text translate={false} style={s.service}>{trip.vehicleType === 1 ? 'YMo Bike' : 'YMo Car'}</Text>
          <Text style={s.payment}>{trip.payment === 0 ? 'Tiền mặt' : 'Thanh toán trực tuyến'}</Text>
        </View>
        <ActiveTripCard key={trip.id}/>
      </ScrollView> : <View style={s.empty}>
        {!state && !connectionError ? <><ActivityIndicator color={c.primary}/><Text style={s.description}>Đang cập nhật chuyến đi…</Text></> : <>
          <View style={s.emptyIcon}><DriverIcon name="car" color={c.primary} size={36}/></View>
          <Text accessibilityRole="header" style={s.emptyTitle}>{connectionError ? 'Chưa thể cập nhật chuyến' : 'Không có chuyến đang chạy'}</Text>
          <Text style={s.description}>{connectionError || 'Chuyến đã kết thúc hoặc hiện chưa có chuyến được giao cho bạn.'}</Text>
          {!!connectionError && <Pressable accessibilityRole="button" onPress={refresh} style={s.retry}><Text style={s.retryText}>Thử lại</Text></Pressable>}
          <Pressable accessibilityRole="button" onPress={home} style={s.primary}><Text style={s.primaryText}>Về trang chủ</Text></Pressable>
        </>}
      </View>}
    </View>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: c.surface}, container: {flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center'},
  header: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border},
  back: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'}, backArrow: {transform: [{rotate: '180deg'}]},
  title: {flex: 1, fontSize: 18, fontWeight: '800', color: c.ink, textAlign: 'center'},
  content: {flexGrow: 1, paddingBottom: 12}, map: {height: 300, backgroundColor: '#F2F7FC', overflow: 'hidden'},
  recenter: {position: 'absolute', right: 16, bottom: 16, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface},
  meta: {paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  service: {fontSize: 14, fontWeight: '800', color: c.primary}, payment: {fontSize: 12, color: c.secondary, flexShrink: 1},
  empty: {flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 28},
  emptyIcon: {width: 80, height: 80, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: c.primarySoft},
  emptyTitle: {fontSize: 19, fontWeight: '800', color: c.ink, textAlign: 'center'}, description: {fontSize: 14, lineHeight: 21, color: c.secondary, textAlign: 'center'},
  primary: {minHeight: 48, borderRadius: 14, backgroundColor: c.primary, paddingHorizontal: 28, justifyContent: 'center'}, primaryText: {color: c.surface, fontSize: 14, fontWeight: '700'},
  retry: {minHeight: 44, paddingHorizontal: 24, justifyContent: 'center'}, retryText: {color: c.primary, fontWeight: '700'},
});
