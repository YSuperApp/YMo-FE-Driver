import { requireOptionalNativeModule } from 'expo';

import type { DriverFix } from '@/types/dispatch';

import type { LocationAccess } from './driver-location';

type LocationLibrary = typeof import('expo-location');
let library: Promise<LocationLibrary> | undefined;
let permissionRequest: Promise<LocationAccess> | undefined;
export const locationSupported = () => !!requireOptionalNativeModule('ExpoLocation');
async function api() {
  if (!locationSupported()) throw new Error('Ứng dụng cần được cập nhật để sử dụng GPS.');
  return await (library ??= import('expo-location'));
}
function fix(location: import('expo-location').LocationObject): DriverFix {
  return {latitude: location.coords.latitude, longitude: location.coords.longitude,
    accuracy: location.coords.accuracy ?? Infinity, observedAt: new Date(location.timestamp).toISOString()};
}
export async function getLocationAccess(): Promise<LocationAccess> {
  if (!locationSupported()) return 'unavailable';
  return (await (await api()).getForegroundPermissionsAsync()).status;
}
export async function requestLocationAccess(): Promise<LocationAccess> {
  if (!permissionRequest) {
    permissionRequest = (async () => {
      try {
        const location = await api();
        const permission = await location.getForegroundPermissionsAsync();
        if (permission.status === 'granted' || !permission.canAskAgain) return permission.status;
        return (await location.requestForegroundPermissionsAsync()).status;
      }
      finally { permissionRequest = undefined; }
    })();
  }
  return await permissionRequest;
}
export async function currentLocation(): Promise<DriverFix> {
  const location = await api();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return fix(await Promise.race([
      location.getCurrentPositionAsync({accuracy: location.Accuracy.High}),
      new Promise<never>((_, reject) => {timer = setTimeout(() => reject(new Error('Chưa lấy được vị trí GPS chính xác. Vui lòng thử lại.')), 15000);}),
    ]));
  } finally {clearTimeout(timer);}
}
export async function watchLocation(onFix: (fix: DriverFix) => void, onError: (message: string) => void) {
  const location = await api();
  return await location.watchPositionAsync({accuracy: location.Accuracy.High, timeInterval: 5000, distanceInterval: 15},
    value => onFix(fix(value)), () => onError('Chưa lấy được vị trí GPS. Hãy kiểm tra quyền vị trí và thử lại.'));
}
