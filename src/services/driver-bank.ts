export type DriverBank = {
  id: string; bankCode: string; bankName: string; accountNumber: string; accountHolderName: string;
  createdAt: string; updatedAt: string;
};

export function parseDriverBank(value: unknown): DriverBank {
  const invalid = (): never => { throw new Error('Thông tin ngân hàng không hợp lệ. Vui lòng thử lại.'); };
  if (!value || typeof value !== 'object') return invalid();
  const b = value as DriverBank;
  const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
  if (typeof b.id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(b.id) ||
      !text(b.bankCode, 20) || !text(b.bankName, 150) || !text(b.accountNumber, 50) || !text(b.accountHolderName, 150) ||
      typeof b.createdAt !== 'string' || !Number.isFinite(Date.parse(b.createdAt)) ||
      typeof b.updatedAt !== 'string' || !Number.isFinite(Date.parse(b.updatedAt)) || Date.parse(b.updatedAt) < Date.parse(b.createdAt)) return invalid();
  return {id: b.id, bankCode: b.bankCode, bankName: b.bankName, accountNumber: b.accountNumber,
    accountHolderName: b.accountHolderName, createdAt: b.createdAt, updatedAt: b.updatedAt};
}

export async function readDriverBank(base: string, token: string, signal?: AbortSignal): Promise<DriverBank | null> {
  if (!base.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', abort, {once: true});
  const timer = setTimeout(abort, 15000);
  try {
    const response = await fetch(`${base.trim().replace(/\/+$/, '')}/api/driver/bank`, {
      method: 'GET', headers: {Authorization: `Bearer ${token}`, Accept: 'application/json'},
      signal: controller.signal, cache: 'no-store',
    });
    if (!response.ok) throw new Error(response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
      : 'Không thể tải thông tin ngân hàng. Vui lòng thử lại.');
    if (response.status === 204) return null;
    return parseDriverBank(await response.json());
  } catch (cause) {
    if (cause instanceof Error && !['AbortError', 'TypeError', 'SyntaxError'].includes(cause.name)) throw cause;
    throw new Error('Không thể tải thông tin ngân hàng. Vui lòng kiểm tra kết nối và thử lại.');
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
