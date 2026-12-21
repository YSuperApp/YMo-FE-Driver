export type DriverSession = { sessionId: string; isOnline: boolean; status: number; summaryIsFinal: boolean; pendingReason?: string | null };
export type FaceProof = { requestId: string; verificationToken: string; expiresAt: string };
export type DriverEligibility = {
  eligible: boolean; issues: { code: string; message: string }[]; requestId: string | null; expiresAt: string | null;
  faceCapture?: { motion: 'closer' | 'farther'; durationSeconds: number } | null;
};
export class DriverSessionError extends Error {
  code: string; status: number;
  constructor(code: string, message: string, status: number) { super(message); this.code = code; this.status = status; }
}

async function call<T>(base: string, token: string, path: string, body?: object | FormData, signal?: AbortSignal): Promise<T> {
  if (!base.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), body instanceof FormData ? 75000 : 15000);
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  if (signal?.aborted) controller.abort();
  try {
    const response = await fetch(`${base.trim().replace(/\/+$/, '')}/api/driver/sessions/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: body instanceof FormData ? body : JSON.stringify(body) } : {}), signal: controller.signal,
    });
    const payload = response.status === 204 ? undefined : await response.json().catch(() => null);
    if (!response.ok) throw new DriverSessionError(typeof payload?.code === 'string' ? payload.code : 'SESSION_REQUEST_FAILED',
      response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : typeof payload?.detail === 'string' ? payload.detail : 'Chưa thể xử lý yêu cầu. Vui lòng thử lại.', response.status);
    return payload as T;
  } catch (error) {
    if (error instanceof DriverSessionError) throw error;
    if (signal?.aborted) throw new Error('Đã hủy xác minh.');
    throw new Error('Không thể kết nối YMo. Vui lòng kiểm tra mạng và thử lại.');
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
}

export const checkDriverEligibility = (base: string, token: string, vehicleId: string) => call<DriverEligibility>(base, token, 'eligibility', { vehicleId });
export const getCurrentDriverSession = (base: string, token: string) => call<DriverSession | undefined>(base, token, 'current');
export const heartbeatDriverSession = (base: string, token: string) => call<void>(base, token, 'heartbeat', {});
export const stopDriverSession = (base: string, token: string, sessionId: string) => call<DriverSession>(base, token, 'stop', { sessionId });

export async function verifyDriverVideo(base: string, token: string, requestId: string, videoUri: string, signal?: AbortSignal): Promise<FaceProof> {
  if (!videoUri.startsWith('file://')) throw new Error('Cần video quay trực tiếp từ camera.');
  const form = new FormData(); form.append('requestId', requestId);
  form.append('video', { uri: videoUri, type: 'video/mp4', name: 'face-capture.mp4' } as unknown as Blob);
  const proof = await call<FaceProof>(base, token, 'verify-face/video', form, signal);
  if (proof?.requestId !== requestId || !proof.verificationToken || !(Date.parse(proof.expiresAt) > Date.now())) throw new Error('Kết quả xác minh không hợp lệ hoặc đã hết hạn. Vui lòng quét lại.');
  return proof;
}

export async function startDriverSession(base: string, token: string, proof: FaceProof): Promise<DriverSession> {
  if (!(Date.parse(proof.expiresAt) > Date.now())) throw new Error('Yêu cầu xác minh đã hết hạn. Vui lòng bắt đầu lại.');
  return call<DriverSession>(base, token, 'start', { requestId: proof.requestId, verificationToken: proof.verificationToken });
}
