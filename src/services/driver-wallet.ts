export type Wallet = {id: string | null; balance: string; heldBalance: string; currency: 'VND'; updatedAt: string | null};
export type WalletTransaction = {
  id: string; type: 1 | 2 | 3 | 4 | 5 | 6; amount: string; balanceChange: string; heldBalanceChange: string;
  balanceAfter: string; heldBalanceAfter: string; tripId: string | null; withdrawalId: string | null;
  description: string; createdAt: string; topUpId?: string | null;
};
export type WalletHistory = {items: WalletTransaction[]; page: number; pageSize: number; totalCount: number; hasMore: boolean};
export type WalletDirection = 'all' | 'in' | 'out';
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const money = (value: unknown): value is string => typeof value === 'string' && /^(0|[1-9]\d{0,17})$/.test(value);
const balance = (value: unknown): value is string => typeof value === 'string' && /^(0|-?[1-9]\d{0,17})$/.test(value);
const date = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));
const negative = (value: string) => value === '0' ? '0' : `-${value}`;
function invalid(): never {throw new Error('Dữ liệu ví không hợp lệ. Vui lòng thử lại.');}

export function parseWallet(value: unknown): Wallet {
  if (!value || typeof value !== 'object') return invalid();
  const w = value as Wallet;
  if (!(w.id === null || uuid(w.id)) || !balance(w.balance) || !money(w.heldBalance) || w.currency !== 'VND' ||
      !(w.updatedAt === null || date(w.updatedAt)) || (w.id === null && (w.balance !== '0' || w.heldBalance !== '0' || w.updatedAt !== null))) return invalid();
  return {id: w.id, balance: w.balance, heldBalance: w.heldBalance, currency: 'VND', updatedAt: w.updatedAt};
}
export function parseWalletHistory(value: unknown): WalletHistory {
  if (!value || typeof value !== 'object') return invalid();
  const h = value as WalletHistory;
  if (!Number.isInteger(h.page) || h.page < 1 || h.page > 10000 || !Number.isInteger(h.pageSize) || h.pageSize < 1 || h.pageSize > 50 ||
      !Number.isSafeInteger(h.totalCount) || h.totalCount < 0 || !Array.isArray(h.items) || h.items.length > h.pageSize || h.items.length > h.totalCount ||
      typeof h.hasMore !== 'boolean' || h.hasMore !== (h.page * h.pageSize < h.totalCount)) return invalid();
  const ids = new Set<string>();
  for (const t of h.items) {
    if (!t || !uuid(t.id) || ids.has(t.id) || !Number.isInteger(t.type) || t.type < 1 || t.type > 6 ||
        !money(t.amount) || t.amount === '0' || !balance(t.balanceAfter) || !money(t.heldBalanceAfter) || !date(t.createdAt) ||
        typeof t.description !== 'string' || !t.description.trim() || t.description.length > 500 ||
        !(t.tripId === null || uuid(t.tripId)) || !(t.withdrawalId === null || uuid(t.withdrawalId))) return invalid();
    const expectedAvailable = t.type === 1 || t.type === 4 || t.type === 6 ? t.amount : t.type === 5 ? '0' : negative(t.amount);
    const expectedHeld = t.type === 3 ? t.amount : t.type === 4 || t.type === 5 ? negative(t.amount) : '0';
    if (t.balanceChange !== expectedAvailable || t.heldBalanceChange !== expectedHeld ||
        (t.type === 6 ? !uuid(t.topUpId) || t.tripId !== null || t.withdrawalId !== null :
          t.topUpId != null || (t.type >= 3 ? t.withdrawalId === null || t.tripId !== null : t.withdrawalId !== null || (t.type === 1 && t.tripId === null)))) return invalid();
    ids.add(t.id);
  }
  return h;
}
export function formatWalletMoney(value: string | null): string {
  return value === null ? '—' : `${value.replace(/\B(?=(\d{3})+(?!\d))/g, '.')} đ`;
}
export function walletDate(value: string): string {
  return new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(0, 10);
}
export function walletTime(value: string): string {
  return new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(11, 16);
}
async function request(base: string, token: string, path: string, signal?: AbortSignal): Promise<unknown> {
  if (!base.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController(); const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', abort, {once: true});
  const timer = setTimeout(abort, 15000);
  try {
    const response = await fetch(`${base.trim().replace(/\/+$/, '')}/api/driver/wallet${path}`, {
      method: 'GET', headers: {Authorization: `Bearer ${token}`, Accept: 'application/json'}, cache: 'no-store', signal: controller.signal,
    });
    if (!response.ok) throw new Error(response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : 'Không thể tải dữ liệu ví. Vui lòng thử lại.');
    return await response.json();
  } catch (cause) {
    if (cause instanceof Error && !['AbortError', 'TypeError', 'SyntaxError'].includes(cause.name)) throw cause;
    throw new Error('Không thể tải dữ liệu ví. Vui lòng kiểm tra kết nối và thử lại.');
  } finally {clearTimeout(timer); signal?.removeEventListener('abort', abort);}
}
export async function readWallet(base: string, token: string, signal?: AbortSignal): Promise<Wallet> {
  return parseWallet(await request(base, token, '', signal));
}
export async function readWalletHistory(base: string, token: string, filter: {page: number; direction: WalletDirection; date: string | null}, signal?: AbortSignal): Promise<WalletHistory> {
  const query = new URLSearchParams({page: String(filter.page), pageSize: '20', direction: filter.direction});
  if (filter.date) query.set('date', filter.date);
  const history = parseWalletHistory(await request(base, token, `/transactions?${query}`, signal));
  if (history.page !== filter.page || history.pageSize !== 20) return invalid();
  return history;
}
