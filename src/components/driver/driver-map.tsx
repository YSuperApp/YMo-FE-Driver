import { type ReactNode, useState } from 'react';
import { Linking, StyleSheet } from 'react-native';

import { Pressable, Text, View } from '@/components/localized';
import { driverColors as c } from '@/constants/driver-theme';
import { useDispatchDemand } from '@/hooks/use-dispatch-demand';
import { useDriverDispatch } from '@/stores/driver-dispatch';

import { DriverIcon } from './driver-icon';
import { MapSurface } from './map-surface';

export function DriverMap({children, vehicleType}: {children?: ReactNode; vehicleType?: number | null}) {
  const {fix, state, access, locationError, connectionError, requestPosition, trip, offer} = useDriverDispatch();
  const [recenter, setRecenter] = useState(0);
  const [locating, setLocating] = useState(false);
  const resolution = state?.h3Resolution ?? 9;
  const demand = useDispatchDemand(fix, resolution, state?.enabled === true);
  async function locate() {
    if (locating) return;
    setLocating(true);
    try {if (await requestPosition()) setRecenter(value => value + 1);}
    finally {setLocating(false);}
  }
  const needsPermission = access === 'denied' || access === 'undetermined';
  const message = locationError || (fix ? connectionError || (state?.enabled === false ? 'Điều phối chuyến chưa được bật.' : demand.error)
    : needsPermission ? 'Cho phép vị trí để tìm chuyến gần bạn.' : '');
  return <View style={s.map}>
    <MapSurface fix={fix} hexagons={demand.hexagons} trip={trip ?? offer?.trip ?? null} recenter={recenter} vehicleType={vehicleType}/>
    {!!message && <View style={s.status} pointerEvents="box-none">
      <View style={s.statusText}><DriverIcon name="layers" size={18} color={c.primary}/><Text style={s.statusLabel}>{fix ? 'Khu vực nhận chuyến' : 'Vị trí tài xế'}</Text></View>
      {!!message && <Text style={s.hint}>{message}</Text>}
      {!fix && (needsPermission || (access === 'granted' && !!locationError)) && <Pressable accessibilityRole="button" onPress={access === 'denied' ? () => {void Linking.openSettings();} : locate} disabled={locating} style={s.permission}>
        <Text style={s.permissionText}>{access === 'denied' ? 'Mở cài đặt' : locating ? 'Đang lấy vị trí…' : access === 'granted' ? 'Thử lại GPS' : 'Cho phép vị trí'}</Text>
      </Pressable>}
    </View>}
    {children}
    <Pressable accessibilityRole="button" accessibilityLabel="Đưa bản đồ về vị trí hiện tại" onPress={locate} disabled={locating}
      style={({pressed}) => [s.recenter, (pressed || locating) && s.pressed]}><DriverIcon name="locate" color={c.primary} size={22}/></Pressable>
  </View>;
}
const s = StyleSheet.create({
  map: {flex: 1, minHeight: 320, overflow: 'hidden', backgroundColor: '#F2F7FC'},
  status: {position: 'absolute', top: 12, left: 16, right: 16, alignSelf: 'flex-start', backgroundColor: '#FFFFFFF2', borderRadius: 14, padding: 12, gap: 5},
  statusText: {flexDirection: 'row', alignItems: 'center', gap: 7}, statusLabel: {fontSize: 13, fontWeight: '700', color: c.ink},
  hint: {fontSize: 12, lineHeight: 17, color: c.secondary}, permission: {alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center', paddingHorizontal: 4},
  permissionText: {fontSize: 13, fontWeight: '700', color: c.primary},
  recenter: {position: 'absolute', right: 16, bottom: 36, width: 48, height: 48, borderRadius: 24, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 12px #27384A14'},
  pressed: {opacity: 0.7},
});
