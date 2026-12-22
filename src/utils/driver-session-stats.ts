import type { DriverSession } from '../services/driver-sessions';

const whole = (value: number) => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;

export function driverSessionStats(session: DriverSession | null | undefined, now: number) {
  if (!session) return { onlineSeconds: 0, completedTrips: 0 };
  const started = Date.parse(session.startedAt);
  const onlineSeconds = session.summaryIsFinal || session.endedAt
    ? whole(session.totalOnlineSeconds)
    : whole((now - started) / 1000);
  return { onlineSeconds, completedTrips: whole(session.completedTripCount) };
}

export function formatOnlineDuration(seconds: number): string {
  const total = whole(seconds);
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}
