import Constants from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { type MapMarker, Marker, Polygon, PROVIDER_GOOGLE } from 'react-native-maps';

import { Image } from '@/components/localized';
import { driverColors as c, driverDemandColors } from '@/constants/driver-theme';
import { useLanguage } from '@/stores/language';
import type { MapSurfaceProps } from '@/types/driver-map';

export default function NativeDriverMap({fix, hexagons, trip, recenter, vehicleType}: MapSurfaceProps) {
  const map = useRef<MapView>(null);
  const driverMarker = useRef<MapMarker>(null);
  const following = useRef(true); const previousRecenter = useRef(recenter);
  const {t} = useLanguage();
  useEffect(() => {
    if (!fix) return;
    if (previousRecenter.current !== recenter) {following.current = true; previousRecenter.current = recenter;}
    if (following.current) map.current?.animateToRegion({latitude: fix.latitude, longitude: fix.longitude, latitudeDelta: 0.0035, longitudeDelta: 0.0035}, 450);
  }, [fix, recenter]);
  const google = Platform.OS === 'android' || Constants.expoConfig?.extra?.maps?.iosGoogleConfigured;
  const driverImage = vehicleType === 1 ? require('@/assets/images/driver-markers/motorcycle.svg')
    : vehicleType === 2 ? require('@/assets/images/driver-markers/car.svg')
    : require('@/assets/images/driver-icons/user.svg');
  return <MapView ref={map} style={StyleSheet.absoluteFill} provider={google ? PROVIDER_GOOGLE : undefined}
    initialRegion={{latitude: fix?.latitude ?? 10.7769, longitude: fix?.longitude ?? 106.7009, latitudeDelta: 0.0035, longitudeDelta: 0.0035}}
    showsCompass showsMyLocationButton={false} showsUserLocation={false} toolbarEnabled={false}
    onPanDrag={() => {following.current = false;}}
    onMapReady={() => {if (fix) map.current?.animateToRegion({latitude: fix.latitude, longitude: fix.longitude, latitudeDelta: 0.0035, longitudeDelta: 0.0035}, 450);}}>
    {hexagons.map(cell => <Polygon key={cell.id} coordinates={cell.coordinates} strokeWidth={1}
      strokeColor={driverDemandColors[cell.demand ?? 0].stroke} fillColor={driverDemandColors[cell.demand ?? 0].fill} tappable={false}/>)}
    {fix && <Marker key={vehicleType ?? 'driver'} ref={driverMarker}
      coordinate={{latitude: fix.latitude, longitude: fix.longitude}} title={t('Vị trí của bạn')}
      anchor={{x: 0.5, y: 0.5}} tracksViewChanges={false} zIndex={10}>
      <View collapsable={false} style={s.driverMarker}>
        <Image source={driverImage} contentFit="contain" style={s.driverImage} accessible={false}
          onLoad={() => driverMarker.current?.redraw()}/>
      </View>
    </Marker>}
    {trip && <>
      <Marker coordinate={{latitude: trip.pickupLatitude, longitude: trip.pickupLongitude}} title={t('Điểm đón')} description={trip.pickupLabel} pinColor={c.success}/>
      <Marker coordinate={{latitude: trip.destinationLatitude, longitude: trip.destinationLongitude}} title={t('Điểm trả')} description={trip.destinationLabel} pinColor={c.destination}/>
    </>}
  </MapView>;
}

const s = StyleSheet.create({
  driverMarker: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  driverImage: {width: 40, height: 40},
});
