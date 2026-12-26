export type DriverSession = {
  sessionId: string; startedAt: string; endedAt: string | null; isOnline: boolean; status: number;
  totalOnlineSeconds: number; completedTripCount: number; summaryIsFinal: boolean; pendingReason?: string | null;
};

export function driverStopMessage(result?: DriverSession): string {
  if (!result) return 'Bạn đang ngoại tuyến.';
  if (result.isOnline) return 'Chưa thể ngừng nhận chuyến. Vui lòng thử lại.';
  if (result.summaryIsFinal) return 'Đã ngừng nhận chuyến và kết thúc phiên.';
  if (result.pendingReason === 'TRIP_IN_PROGRESS') return 'Đã ngừng nhận chuyến mới. Phiên sẽ kết thúc sau khi hoàn tất chuyến đang thực hiện.';
  if (result.pendingReason === 'TRIP_INTEGRATION_UNAVAILABLE') return 'Đã ngừng nhận chuyến mới, nhưng chưa thể chốt phiên vì dữ liệu chuyến đi chưa sẵn sàng. Vui lòng thử lại sau.';
  return 'Đã ngừng nhận chuyến mới. Phiên đang được tổng kết, chưa thể bắt đầu phiên mới.';
}

export type FaceProof = { requestId: string; verificationToken: string; expiresAt: string };
export type DriverEligibility = {
  eligible: boolean; issues: { code: string; message: string }[]; requestId: string | null; expiresAt: string | null;
  faceCapture?: { motion: 'steady' | 'closer' | 'farther'; durationSeconds: number } | null;
};
export class DriverSessionError extends Error {
  code: string; status: number;
  constructor(code: string, message: string, status: number) { super(message); this.code = code; this.status = status; }
}

// Use RN's native networking for session requests. Expo's fetch can stall on
// this Android device even while the same request succeeds through native XHR.
function nativeSessionRequest(url: string, method: string, headers: Record<string, string>, body: string | FormData | undefined, signal: AbortSignal): Promise<Pick<Response, 'ok' | 'status' | 'json'>> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    const cleanup = () => {
      signal.removeEventListener('abort', abort);
      request.onload = request.onerror = request.onabort = null;
    };
    request.onload = () => {
      const status = request.status;
      const text = request.responseText;
      cleanup();
      resolve({ok: status >= 200 && status < 300, status, json: async () => JSON.parse(text)});
    };
    request.onerror = () => { cleanup(); reject(new Error('SESSION_TRANSPORT_FAILED')); };
    request.onabort = () => { cleanup(); reject(new Error('SESSION_REQUEST_ABORTED')); };
    if (signal.aborted) { cleanup(); reject(new Error('SESSION_REQUEST_ABORTED')); return; }
    try {
      request.open(method, url);
      for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
      signal.addEventListener('abort', abort, {once: true});
      request.send(body ?? null);
    } catch (error) { cleanup(); reject(error); }
  });
}

async function call<T>(base: string, token: string, path: string, body?: object | FormData, signal?: AbortSignal): Promise<T> {
  if (!base.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), body instanceof FormData ? 75000 : 15000);
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  if (signal?.aborted) controller.abort();
  try {
    const url = `${base.trim().replace(/\/+$/, '')}/api/driver/sessions/${path}`;
    const method = body === undefined ? 'GET' : 'POST';
    const headers: Record<string, string> = {Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body && !(body instanceof FormData) ? {'Content-Type': 'application/json'} : {})};
    const content = body ? body instanceof FormData ? body : JSON.stringify(body) : undefined;
    const response = typeof XMLHttpRequest === 'function'
      ? await nativeSessionRequest(url, method, headers, content, controller.signal)
      : await fetch(url, {method, headers, ...(content ? {body: content} : {}), signal: controller.signal});
    const payload = response.status === 204 ? undefined : await response.json().catch(() => null);
    if (!response.ok) throw new DriverSessionError(typeof payload?.code === 'string' ? payload.code : 'SESSION_REQUEST_FAILED',
      response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : typeof payload?.detail === 'string' ? payload.detail : 'Chưa thể xử lý yêu cầu. Vui lòng thử lại.', response.status);
    return payload as T;
  } catch (error) {
    if (error instanceof DriverSessionError) throw error;
    if (signal?.aborted) throw new Error('Đã hủy xác minh.');
    if (body instanceof FormData) {
      if (controller.signal.aborted) throw new DriverSessionError('FACE_UPLOAD_TIMEOUT', 'Xác minh quá thời gian chờ. Vui lòng thử lại.', 408);
      throw new DriverSessionError('FACE_UPLOAD_FAILED', 'Không thể gửi video xác minh. Vui lòng thử lại.', 0);
    }
    throw new Error('Không thể kết nối YMo. Vui lòng kiểm tra mạng và thử lại.');
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
}

export const checkDriverEligibility = (base: string, token: string, vehicleId: string) => call<DriverEligibility>(base, token, 'eligibility', { vehicleId });
export const getCurrentDriverSession = (base: string, token: string) => call<DriverSession | undefined>(base, token, 'current');
export const getDriverSession = (base: string, token: string, sessionId: string, signal?: AbortSignal) =>
  call<DriverSession>(base, token, encodeURIComponent(sessionId), undefined, signal);
export async function sessionAfterDispatchEvent(base: string, token: string, knownSessionId: string | undefined, event: unknown): Promise<DriverSession | undefined> {
  const current = await getCurrentDriverSession(base, token);
  if (current) return current;
  const changed = event as Partial<DriverSession> | null;
  if (!knownSessionId || changed?.sessionId !== knownSessionId || changed.summaryIsFinal !== true || !/^[0-9a-f-]{36}$/i.test(knownSessionId)) return undefined;
  const ended = await call<DriverSession>(base, token, encodeURIComponent(knownSessionId));
  return ended?.sessionId === knownSessionId && ended.summaryIsFinal === true ? ended : undefined;
}
export const heartbeatDriverSession = (base: string, token: string) => call<void>(base, token, 'heartbeat', {});
export const stopDriverSession = (base: string, token: string, sessionId: string) => call<DriverSession>(base, token, 'stop', { sessionId });

export async function stopCurrentDriverSession(base: string, token: string, expectedSessionId?: string): Promise<DriverSession | undefined> {
  const current = await getCurrentDriverSession(base, token);
  if (!current) return undefined;
  if (expectedSessionId && current.sessionId !== expectedSessionId)
    throw new DriverSessionError('SESSION_CHANGED', 'Phiên nhận chuyến đã thay đổi. Hãy đóng thông báo và thử lại.', 409);
  return current.summaryIsFinal ? current : stopDriverSession(base, token, current.sessionId);
}

export async function verifyDriverVideo(base: string, token: string, requestId: string, video: Blob & { readonly uri: string }, signal?: AbortSignal): Promise<FaceProof> {
  if (!video.uri.startsWith('file://')) throw new Error('Cần video quay trực tiếp từ camera.');
  const form = new FormData(); form.append('requestId', requestId);
  if (typeof XMLHttpRequest === 'function') {
    // RN multipart accepts local URI descriptors, not Expo File/Blob objects.
    form.append('video', {uri: video.uri, type: 'video/mp4', name: 'face-capture.mp4'} as unknown as Blob);
  } else form.append('video', video, 'face-capture.mp4');
  const proof = await call<FaceProof>(base, token, 'verify-face/video', form, signal);
  if (proof?.requestId !== requestId || !proof.verificationToken || !(Date.parse(proof.expiresAt) > Date.now())) throw new Error('Kết quả xác minh không hợp lệ hoặc đã hết hạn. Vui lòng quét lại.');
  return proof;
}

export async function startDriverSession(base: string, token: string, proof: FaceProof): Promise<DriverSession> {
  if (!(Date.parse(proof.expiresAt) > Date.now())) throw new Error('Yêu cầu xác minh đã hết hạn. Vui lòng bắt đầu lại.');
  return call<DriverSession>(base, token, 'start', { requestId: proof.requestId, verificationToken: proof.verificationToken });
}
