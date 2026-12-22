import Constants from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { Marker, Polygon, PROVIDER_GOOGLE } from 'react-native-maps';

import { driverColors as c } from '@/constants/driver-theme';
import { useLanguage } from '@/stores/language';
import type { MapSurfaceProps } from '@/types/driver-map';

export default function NativeDriverMap({fix, hexagons, trip, recenter}: MapSurfaceProps) {
  const map = useRef<MapView>(null);
  const following = useRef(true); const previousRecenter = useRef(recenter);
  const {t} = useLanguage();
  useEffect(() => {
    if (!fix) return;
    if (previousRecenter.current !== recenter) {following.current = true; previousRecenter.current = recenter;}
    if (following.current) map.current?.animateToRegion({latitude: fix.latitude, longitude: fix.longitude, latitudeDelta: 0.014, longitudeDelta: 0.014}, 450);
  }, [fix, recenter]);
  const google = Platform.OS === 'android' || Constants.expoConfig?.extra?.maps?.iosGoogleConfigured;
  return <MapView ref={map} style={StyleSheet.absoluteFill} provider={google ? PROVIDER_GOOGLE : undefined}
    initialRegion={{latitude: fix?.latitude ?? 10.7769, longitude: fix?.longitude ?? 106.7009, latitudeDelta: 0.02, longitudeDelta: 0.02}}
    showsCompass showsMyLocationButton={false} showsUserLocation={false} toolbarEnabled={false}
    onPanDrag={() => {following.current = false;}}
    onMapReady={() => {if (fix) map.current?.animateToRegion({latitude: fix.latitude, longitude: fix.longitude, latitudeDelta: 0.014, longitudeDelta: 0.014}, 450);}}>
    {hexagons.map(cell => <Polygon key={cell.id} coordinates={cell.coordinates} strokeWidth={cell.current ? 2 : 1}
      strokeColor={cell.current ? c.primary : '#0878FF66'} fillColor={cell.current ? '#0878FF22' : '#0878FF06'} tappable={false}/>)}
    {fix && <Marker coordinate={{latitude: fix.latitude, longitude: fix.longitude}} title={t('Vị trí của bạn')} pinColor={c.primary}/>}
    {trip && <>
      <Marker coordinate={{latitude: trip.pickupLatitude, longitude: trip.pickupLongitude}} title={t('Điểm đón')} description={trip.pickupLabel} pinColor={c.success}/>
      <Marker coordinate={{latitude: trip.destinationLatitude, longitude: trip.destinationLongitude}} title={t('Điểm trả')} description={trip.destinationLabel} pinColor={c.destination}/>
    </>}
  </MapView>;
}
