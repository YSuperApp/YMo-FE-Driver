export type TripPreferences = {
  acceptScheduledTrips: boolean;
  autoAcceptTrips: boolean;
  acceptCash: boolean;
  acceptOnlinePayment: boolean;
};

export async function requestTripPreferences(baseUrl: string, token: string, signal?: AbortSignal, values?: TripPreferences): Promise<TripPreferences> {
  if (!baseUrl.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 15000);
  try {
    const response = await fetch(`${baseUrl.trim().replace(/\/+$/, '')}/api/driver/trip-preferences`, {
      method: values ? 'PUT' : 'GET', signal: controller.signal,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', ...(values ? {'Content-Type': 'application/json'} : {}) },
      ...(values ? {body: JSON.stringify(values)} : {}),
    });
    if (!response.ok) throw new Error(response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : 'Không thể tải hoặc lưu tùy chọn nhận chuyến. Vui lòng thử lại.');
    const data: unknown = await response.json();
    if (!data || typeof data !== 'object') throw new Error('Dữ liệu tùy chọn nhận chuyến không hợp lệ.');
    const p = data as Record<string, unknown>;
    if (typeof p.acceptScheduledTrips !== 'boolean' || typeof p.autoAcceptTrips !== 'boolean' || typeof p.acceptCash !== 'boolean' || typeof p.acceptOnlinePayment !== 'boolean') throw new Error('Dữ liệu tùy chọn nhận chuyến không hợp lệ.');
    return {acceptScheduledTrips: p.acceptScheduledTrips, autoAcceptTrips: p.autoAcceptTrips, acceptCash: p.acceptCash, acceptOnlinePayment: p.acceptOnlinePayment};
  } catch (cause) {
    if (cause instanceof Error && !['AbortError', 'TypeError', 'SyntaxError'].includes(cause.name)) throw cause;
    throw new Error('Không thể kết nối YMo. Vui lòng kiểm tra mạng và thử lại.');
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
