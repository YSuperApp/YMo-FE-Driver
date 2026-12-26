export const driverPushChannel = 'driver_notifications_v1';
export const driverPushSound = 'driver_notification.mp3';
export type PushTarget = {notificationId: string; driverId: string};
export function pushTarget(value: unknown): PushTarget | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as PushTarget;
  const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  return typeof data.notificationId === 'string' && uuid.test(data.notificationId) && typeof data.driverId === 'string' && uuid.test(data.driverId)
    ? {notificationId: data.notificationId, driverId: data.driverId} : null;
}
export class PushDeduplication {
  private seen = new Set<string>();
  accept(id: string): boolean {
    if (this.seen.has(id)) return false;
    this.seen.add(id);
    if (this.seen.size > 500) this.seen.delete(this.seen.values().next().value!);
    return true;
  }
}
