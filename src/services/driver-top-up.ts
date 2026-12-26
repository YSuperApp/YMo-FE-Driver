export type TopUpPaymentDetails = {bankBin: string; accountNumber: string; accountName: string; description: string; expiresAt: string};
export type DriverTopUp = {id: string; amount: string; status: 'Pending' | 'Paid' | 'Cancelled' | 'Expired'; checkoutUrl: string | null; createdAt: string; paidAt: string | null; qrCode: string | null; paymentDetails?: TopUpPaymentDetails | null};
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function parseTopUp(value: unknown): DriverTopUp {
  const p = value as DriverTopUp;
  const date = (input: unknown): input is string => typeof input === 'string' && Number.isFinite(Date.parse(input));
  if (!p || !uuid.test(p.id) || typeof p.amount !== 'string' || !/^[1-9]\d{0,8}$/.test(p.amount) || Number(p.amount) < 2000 ||
      !['Pending', 'Paid', 'Cancelled', 'Expired'].includes(p.status) || !date(p.createdAt) ||
      !(p.checkoutUrl === null || (typeof p.checkoutUrl === 'string' && /^https:\/\/pay\.payos\.vn\/web\/[0-9a-f]{32}$/.test(p.checkoutUrl))) ||
      (p.status === 'Paid' ? !date(p.paidAt) : p.paidAt !== null) ||
      (p.qrCode != null && (p.status !== 'Pending' || typeof p.qrCode !== 'string' || p.qrCode.length > 2048 || !/^000201[^\u0000-\u001f\u007f]*6304[0-9a-f]{4}$/i.test(p.qrCode)))) throw new Error('Dữ liệu nạp tiền không hợp lệ. Vui lòng thử lại.');
  const details = p.paymentDetails;
  const text = (input: unknown, limit: number): input is string => typeof input === 'string' && input.trim().length > 0 && input.length <= limit && !/[\u0000-\u001f\u007f]/.test(input);
  if (details != null && (typeof details !== 'object' || typeof details.bankBin !== 'string' || !/^\d{6}$/.test(details.bankBin) ||
      !text(details.accountNumber, 64) || !text(details.accountName, 200) || !text(details.description, 200) || !date(details.expiresAt))) {
    throw new Error('Dữ liệu nạp tiền không hợp lệ. Vui lòng thử lại.');
  }
  return {...p, qrCode: p.qrCode ?? null, paymentDetails: p.status === 'Pending' ? details ?? null : null};
}

export async function requestTopUp(base: string, token: string, path: string, signal: AbortSignal, body?: {requestId: string; amount: number}): Promise<DriverTopUp | null> {
  if (!base.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController(); const abort = () => controller.abort();
  signal.addEventListener('abort', abort, {once: true}); if (signal.aborted) abort();
  const timer = setTimeout(abort, 35000);
  try {
    const response = await fetch(`${base.trim().replace(/\/+$/, '')}/api/driver/wallet/top-ups${path}`, {
      method: body || path.endsWith('/cancel') ? 'POST' : 'GET', headers: {Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body ? {'Content-Type': 'application/json'} : {})},
      ...(body ? {body: JSON.stringify(body)} : {}), signal: controller.signal, cache: 'no-store',
    });
    if (!response.ok) {
      let code = ''; try {const error = await response.json(); code = error?.code ?? '';} catch { /* Use the safe fallback below. */ }
      if (code === 'PAYOS_DISABLED') throw new Error('Nạp tiền chưa sẵn sàng. Vui lòng thử lại sau.');
      if (code === 'TOP_UP_PARTIALLY_PAID') throw new Error('Giao dịch đã nhận một phần tiền nên chưa thể hủy. Vui lòng liên hệ hỗ trợ.');
      if (response.status === 401) throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      if (path.endsWith('/cancel')) throw new Error('Chưa hủy được yêu cầu nạp tiền. Vui lòng kiểm tra trạng thái và thử hủy lại.');
      throw new Error('Chưa thể kiểm tra giao dịch. Vui lòng thử lại; không tạo yêu cầu mới nếu bạn đã chuyển tiền.');
    }
    if (response.status === 204 && !body && path === '/latest') return null;
    const data: unknown = await response.json();
    if (data === null && !body && path === '/latest') return null;
    return parseTopUp(data);
  } catch (cause) {
    if (cause instanceof Error && !['AbortError', 'TypeError', 'SyntaxError'].includes(cause.name)) throw cause;
    throw new Error('Không thể kết nối dịch vụ thanh toán. Vui lòng kiểm tra mạng và thử lại giao dịch hiện tại.');
  } finally {clearTimeout(timer); signal.removeEventListener('abort', abort);}
}
