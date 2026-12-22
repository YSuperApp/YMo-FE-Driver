import type { DriverFix } from '@/types/dispatch';

export type LocationAccess = 'granted' | 'denied' | 'undetermined' | 'unavailable';
export const locationSupported = () => false;
export async function getLocationAccess(): Promise<LocationAccess> { return 'unavailable'; }
export async function requestLocationAccess(): Promise<LocationAccess> { return 'unavailable'; }
export async function currentLocation(): Promise<DriverFix> { throw new Error('Vị trí GPS cần được mở trong ứng dụng trên điện thoại.'); }
export async function watchLocation(_onFix: (fix: DriverFix) => void, _onError: (message: string) => void): Promise<{remove: () => void}> { return {remove: () => {}}; }
