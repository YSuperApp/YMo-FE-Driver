export type NotificationRecord = {
  id: string; type: 1 | 2 | 3 | 4 | 5 | 6; title: string; body: string; createdAt: string; readAt: string | null;
  tripId: string | null; walletTransactionId: string | null; withdrawalId: string | null; expiresAt: string | null;
};
export type NotificationPage = {items: NotificationRecord[]; page: number; pageSize: number; totalCount: number; hasMore: boolean; unreadCount: number};
export type DriverNotification = NotificationRecord & {date: string; time: string; read: boolean; expired: boolean; kind: 'trip' | 'wallet' | 'withdrawal' | 'profile' | 'policy' | 'system'};
const uuid = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const date = (x: unknown): x is string => typeof x === 'string' && Number.isFinite(Date.parse(x));
function invalid(): never {throw new Error('Dữ liệu thông báo không hợp lệ. Vui lòng thử lại.');}
export function parseNotification(value: unknown): NotificationRecord {
  if (!value || typeof value !== 'object') return invalid();
  const n = value as NotificationRecord;
  if (!uuid(n.id) || !Number.isInteger(n.type) || n.type < 1 || n.type > 6 ||
      typeof n.title !== 'string' || !n.title.trim() || n.title.length > 200 || typeof n.body !== 'string' || !n.body.trim() || n.body.length > 5000 ||
      !date(n.createdAt) || !(n.readAt === null || date(n.readAt)) || !(n.expiresAt === null || date(n.expiresAt)) ||
      ![n.tripId, n.walletTransactionId, n.withdrawalId].every(x => x === null || uuid(x))) return invalid();
  return n;
}
export function parseNotificationPage(value: unknown): NotificationPage {
  if (!value || typeof value !== 'object') return invalid();
  const p = value as NotificationPage;
  if (!Number.isInteger(p.page) || p.page < 1 || p.page > 10000 || !Number.isInteger(p.pageSize) || p.pageSize < 1 || p.pageSize > 50 ||
      !Number.isSafeInteger(p.totalCount) || p.totalCount < 0 || !Number.isSafeInteger(p.unreadCount) || p.unreadCount < 0 ||
      typeof p.hasMore !== 'boolean' || p.hasMore !== (p.page * p.pageSize < p.totalCount) ||
      !Array.isArray(p.items) || p.items.length > p.pageSize || p.items.length > p.totalCount) return invalid();
  const ids = new Set<string>();
  for (const entry of p.items) {parseNotification(entry); if (ids.has(entry.id)) return invalid(); ids.add(entry.id);}
  return p;
}
export function notificationDate(value: string): string {return new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(0, 10);}
export function notificationDayTitle(value: string, now = new Date()): string {
  if (value === notificationDate(now.toISOString())) return 'Hôm nay';
  if (value === notificationDate(new Date(now.getTime() - 86400000).toISOString())) return 'Hôm qua';
  return value.split('-').reverse().join('/');
}
export function notificationView(n: NotificationRecord): DriverNotification {
  const kinds = {1: 'trip', 2: 'wallet', 3: 'withdrawal', 4: 'profile', 5: 'policy', 6: 'system'} as const;
  return {...n, date: notificationDate(n.createdAt), time: new Date(Date.parse(n.createdAt) + 7 * 3600000).toISOString().slice(11, 16), read: n.readAt !== null, expired: n.expiresAt !== null && Date.parse(n.expiresAt) <= Date.now(), kind: kinds[n.type]};
}
export async function notificationRequest(base: string, token: string, path: string, method = 'GET', body?: object, signal?: AbortSignal): Promise<unknown> {
  if (!base.trim()) throw new Error('Chưa cấu hình kết nối YMo.');
  const controller = new AbortController(); const abort = () => controller.abort();
  const timer = setTimeout(abort, 15000); signal?.addEventListener('abort', abort, {once: true});
  if (signal?.aborted) abort();
  try {
    const response = await fetch(`${base.trim().replace(/\/+$/, '')}/api/driver/notifications${path}`, {
      method, headers: {Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body ? {'Content-Type': 'application/json'} : {})},
      ...(body ? {body: JSON.stringify(body)} : {}), cache: 'no-store', signal: controller.signal,
    });
    if (!response.ok) throw new Error(response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' :
      response.status === 404 ? 'Thông báo không còn tồn tại. Vui lòng tải lại.' : 'Không thể cập nhật thông báo. Vui lòng thử lại.');
    return response.status === 204 ? undefined : await response.json();
  } catch (error) {
    if (error instanceof Error && !['TypeError', 'AbortError', 'SyntaxError'].includes(error.name)) throw error;
    throw new Error('Không thể kết nối YMo. Vui lòng kiểm tra mạng và thử lại.');
  } finally {clearTimeout(timer); signal?.removeEventListener('abort', abort);}
}
export type NotificationFeedState = {
  notifications: DriverNotification[]; unreadCount: number; hasMore: boolean; loading: boolean; refreshing: boolean;
  loadingMore: boolean; mutating: boolean; error: string | null; unreadOnly: boolean;
};
const initialState = (): NotificationFeedState => ({notifications: [], unreadCount: 0, hasMore: false, loading: true, refreshing: false, loadingMore: false, mutating: false, error: null, unreadOnly: false});

// A feed belongs to exactly one authenticated account.
export class NotificationFeed {
  private state = initialState();
  private listeners = new Set<() => void>();
  private disposed = false;
  private busy = false;
  private queuedRefresh = false;
  private revision = 0;
  private page = 0;
  private readPage: (page: number, unreadOnly: boolean) => Promise<NotificationPage>;
  private write: (path: string, method: string, body?: object) => Promise<unknown>;
  constructor(readPage: (page: number, unreadOnly: boolean) => Promise<NotificationPage>, write: (path: string, method: string, body?: object) => Promise<unknown>) {
    this.readPage = readPage; this.write = write;
  }
  getSnapshot = () => this.state;
  subscribe = (callback: () => void) => {this.listeners.add(callback); return () => {this.listeners.delete(callback);};};
  private update(change: Partial<NotificationFeedState>) {
    if (this.disposed) return;
    this.state = {...this.state, ...change}; for (const listener of this.listeners) listener();
  }
  dispose = () => {this.disposed = true; this.revision++; this.listeners.clear();};
  setUnreadOnly = (unreadOnly: boolean) => {
    if (unreadOnly === this.state.unreadOnly) return;
    this.page = 0; this.update({unreadOnly, notifications: [], hasMore: false, loading: true}); void this.refresh();
  };
  refresh = async () => {
    if (this.disposed) return;
    this.revision++;
    if (this.busy) {this.queuedRefresh = true; return;}
    await this.fetchPage(1);
  };
  loadMore = async () => {
    if (this.disposed || this.busy || this.state.mutating || !this.state.hasMore) return;
    await this.fetchPage(this.page + 1);
  };
  private async fetchPage(page: number) {
    this.busy = true; const revision = this.revision;
    this.update({refreshing: page === 1 && this.page > 0, loadingMore: page > 1, error: null});
    try {
      const result = await this.readPage(page, this.state.unreadOnly);
      if (this.disposed || revision !== this.revision) return;
      if (result.page !== page || result.pageSize !== 20) return invalid();
      const entries = result.items.map(notificationView);
      const merged = page === 1 ? entries : [...this.state.notifications, ...entries];
      this.page = page;
      this.update({notifications: [...new Map(merged.map(n => [n.id, n])).values()], unreadCount: result.unreadCount, hasMore: result.hasMore});
    } catch (error) {
      if (revision === this.revision) this.update({error: error instanceof Error ? error.message : 'Không thể tải thông báo.'});
    } finally {
      this.busy = false; this.update({loading: false, refreshing: false, loadingMore: false});
      if (this.queuedRefresh && !this.disposed) {this.queuedRefresh = false; void this.refresh();}
    }
  }
  mutate = async (path: string, method: string, body?: object): Promise<boolean> => {
    if (this.disposed || this.state.mutating) return false;
    this.revision++; this.update({mutating: true, error: null});
    try {
      await this.write(path, method, body);
      if (this.disposed) return false;
      await this.refresh(); return true;
    } catch (error) {this.update({error: error instanceof Error ? error.message : 'Không thể cập nhật thông báo.'}); return false;}
    finally {this.update({mutating: false});}
  };
}
