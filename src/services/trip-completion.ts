import type {DispatchTrip} from '../types/dispatch.ts';
import {parseDispatchTrip} from './dispatch.ts';

export function parseCompletedTrip(value: unknown, expectedTripId: string): DispatchTrip {
  const trip = parseDispatchTrip(value);
  if (trip.id !== expectedTripId || trip.status !== 4 || !trip.completedAt) throw new Error('Chưa xác nhận hoàn tất chuyến. Vui lòng thử lại.');
  return trip;
}

export async function completeTrip({tripId, signal, request, onConfirmed, refresh, onRefreshError}: {
  tripId: string; signal: AbortSignal; request: () => Promise<unknown>;
  onConfirmed: (trip: DispatchTrip) => void; refresh: () => Promise<void>; onRefreshError: (error: unknown) => void;
}): Promise<void> {
  const response = await request();
  if (signal.aborted) return;
  const trip = parseCompletedTrip(response, tripId);
  onConfirmed(trip);
  try {await refresh();}
  catch (error) {if (!signal.aborted) onRefreshError(error);}
}
