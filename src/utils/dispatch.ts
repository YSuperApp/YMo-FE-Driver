import { cellToBoundary, gridDisk, latLngToCell } from 'h3-js';

import type { DispatchHexagon, DispatchOffer, DriverFix } from '../types/dispatch.ts';

export function validCoordinates(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}
export function validDriverFix(fix: DriverFix, now = Date.now()) {
  const observed = Date.parse(fix.observedAt);
  return validCoordinates(fix.latitude, fix.longitude) && Number.isFinite(fix.accuracy) && fix.accuracy >= 0 && fix.accuracy <= 100 &&
    Number.isFinite(observed) && observed >= now - 20000 && observed <= now + 5000;
}
export function dispatchHexagons(lat: number, lng: number, resolution = 9, ring = 3): DispatchHexagon[] {
  if (!validCoordinates(lat, lng) || !Number.isInteger(resolution) || resolution < 7 || resolution > 10 || !Number.isInteger(ring) || ring < 0 || ring > 5)
    throw new Error('Vùng bản đồ không hợp lệ.');
  const current = latLngToCell(lat, lng, resolution);
  return gridDisk(current, ring).map(id => ({ id, current: id === current,
    coordinates: cellToBoundary(id).map(([latitude, longitude]) => ({latitude, longitude})) }));
}
export function visibleOffer(offer: DispatchOffer | null | undefined, now = Date.now()): DispatchOffer | null {
  return offer && Number.isFinite(Date.parse(offer.expiresAt)) && Date.parse(offer.expiresAt) > now ? offer : null;
}
