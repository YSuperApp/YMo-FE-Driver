export type RouteTarget = 'pickup' | 'destination';
export type ActiveTripRoute = {
  tripId: string; target: RouteTarget; distanceMeters: number; durationSeconds: number; generatedAt: string;
};
export const ROUTE_LIFETIME_MS = 60_000;

export function routeTarget(status: number): RouteTarget | null {
  return status === 1 ? 'pickup' : status === 2 || status === 3 ? 'destination' : null;
}

export function parseActiveTripRoute(value: unknown, tripId: string, target: RouteTarget, now = Date.now()): ActiveTripRoute {
  const route = value as ActiveTripRoute | null;
  const generated = typeof route?.generatedAt === 'string' ? Date.parse(route.generatedAt) : NaN;
  if (!route || route.tripId !== tripId || route.target !== target ||
      !Number.isSafeInteger(route.distanceMeters) || route.distanceMeters < 0 ||
      !Number.isSafeInteger(route.durationSeconds) || route.durationSeconds < 0 || route.durationSeconds > 86400 ||
      !Number.isFinite(generated) || generated < now - ROUTE_LIFETIME_MS || generated > now + 5000) {
    throw new Error('Dữ liệu quãng đường chưa sẵn sàng.');
  }
  return route;
}

export function formatRouteDistance(meters: number): string {
  return `${new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 1}).format(meters / 1000)} km`;
}

export function formatRouteMinutes(seconds: number): number {return Math.ceil(seconds / 60);}
