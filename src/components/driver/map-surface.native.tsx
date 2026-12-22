import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import { lazy, Suspense } from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';

import type { MapSurfaceProps } from '@/types/driver-map';

import { MapPlaceholder } from './map-placeholder';

const NativeMap = lazy(() => import('./native-driver-map'));
export function MapSurface(props: MapSurfaceProps) {
  if (Platform.OS === 'android' && !Constants.expoConfig?.extra?.maps?.androidConfigured && !isRunningInExpoGo())
    return <MapPlaceholder message="Bản đồ chưa được kích hoạt. Vui lòng liên hệ hỗ trợ."/>;
  if (!TurboModuleRegistry.get('RNMapsAirModule'))
    return <MapPlaceholder message="Cập nhật ứng dụng để sử dụng bản đồ."/>;
  return <Suspense fallback={<MapPlaceholder message="Đang tải bản đồ…"/>}><NativeMap {...props}/></Suspense>;
}
