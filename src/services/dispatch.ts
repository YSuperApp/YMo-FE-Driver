import type { DispatchState, DispatchTrip } from '../types/dispatch.ts';
import { validCoordinates } from '../utils/dispatch.ts';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const date = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));
function invalid(): never { throw new Error('Dữ liệu điều phối chuyến không hợp lệ.'); }
export function parseDispatchTrip(value: unknown): DispatchTrip {
  if (!value || typeof value !== 'object') return invalid();
  const t = value as DispatchTrip;
  if (typeof t.id !== 'string' || !uuid.test(t.id) || !Number.isInteger(t.status) || t.status < 0 || t.status > 6 ||
      !validCoordinates(t.pickupLatitude, t.pickupLongitude) || !validCoordinates(t.destinationLatitude, t.destinationLongitude) ||
      typeof t.pickupLabel !== 'string' || !t.pickupLabel.trim() || t.pickupLabel.length > 180 ||
      typeof t.destinationLabel !== 'string' || !t.destinationLabel.trim() || t.destinationLabel.length > 180 ||
      ![1, 2].includes(t.vehicleType) || ![0, 1].includes(t.payment) || !date(t.createdAt) ||
      !(t.scheduledPickupAt === null || date(t.scheduledPickupAt)) || !(t.completedAt === null || date(t.completedAt)) ||
      !(t.driverId === null || (typeof t.driverId === 'string' && uuid.test(t.driverId)))) return invalid();
  for (const amount of [t.fareAmount, t.commissionAmount, t.driverIncomeAmount]) {
    if (amount != null && (typeof amount !== 'string' || !/^(0|[1-9]\d{0,17})$/.test(amount))) return invalid();
  }
  if (t.fareAmount != null && t.commissionAmount != null) {
    const net = BigInt(t.fareAmount) - BigInt(t.commissionAmount);
    if (net < 0n || (t.driverIncomeAmount != null && BigInt(t.driverIncomeAmount) !== net)) return invalid();
  }
  return t;
}
export function parseDispatchState(value: unknown): DispatchState {
  if (!value || typeof value !== 'object') return invalid();
  const s = value as DispatchState;
  if (typeof s.enabled !== 'boolean' || !Number.isInteger(s.h3Resolution) || s.h3Resolution < 7 || s.h3Resolution > 10 || s.offer === undefined || s.trip === undefined) return invalid();
  if (s.trip !== null) parseDispatchTrip(s.trip);
  if (s.offer !== null) {
    const o = s.offer;
    if (!o || typeof o.id !== 'string' || !uuid.test(o.id) || !date(o.expiresAt) ||
        !Number.isInteger(o.pickupEtaSeconds) || o.pickupEtaSeconds < 0 || o.pickupEtaSeconds > 3600 ||
        !Number.isInteger(o.pickupDistanceMeters) || o.pickupDistanceMeters < 0) return invalid();
    if (parseDispatchTrip(o.trip).status !== 0) return invalid();
    if (o.driverIncomeAmount != null && (typeof o.driverIncomeAmount !== 'number' || !Number.isFinite(o.driverIncomeAmount) || o.driverIncomeAmount < 0)) return invalid();
    for (const metric of [o.distanceMeters, o.durationSeconds]) {
      if (metric != null && (!Number.isSafeInteger(metric) || metric < 0)) return invalid();
    }
    if (o.passengerNote != null && typeof o.passengerNote !== 'string') return invalid();
  }
  return s;
}
export class DispatchApiError extends Error {
  code: string; status: number;
  constructor(code: string, message: string, status: number) { super(message); this.name = 'DispatchApiError'; this.code = code; this.status = status; }
}
export async function dispatchRequest(base: string, token: string, path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<unknown> {
  if (!base.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController(); const abort = () => controller.abort();
  if (signal?.aborted) controller.abort(); signal?.addEventListener('abort', abort, {once: true});
  const timer = setTimeout(abort, 12000);
  try {
    const response = await fetch(`${base.trim().replace(/\/+$/, '')}/api/driver/dispatch/${path}`, {
      method, headers: {Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body === undefined ? {} : {'Content-Type': 'application/json'})},
      ...(body === undefined ? {} : {body: JSON.stringify(body)}), signal: controller.signal,
    });
    const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      const p = payload as {code?: unknown; detail?: unknown} | null;
      throw new DispatchApiError(typeof p?.code === 'string' ? p.code : 'DISPATCH_UNAVAILABLE',
        response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : response.status === 404 ? 'Điều phối chuyến chưa sẵn sàng.' :
          typeof p?.detail === 'string' && p.detail.length <= 300 ? p.detail : 'Không thể kết nối điều phối chuyến. Vui lòng thử lại.', response.status);
    }
    return payload;
  } catch (cause) {
    if (cause instanceof DispatchApiError) throw cause;
    throw new Error('Không thể kết nối điều phối chuyến. Vui lòng thử lại.');
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
