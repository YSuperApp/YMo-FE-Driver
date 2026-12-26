import { dispatchRequest } from './dispatch.ts';
import { walletDate, walletTime } from './driver-wallet.ts';
import type { DriverTrip, TripFilter } from '../types/trip.ts';

export type TripHistoryFilter = {status: TripFilter; date: string | null};
export type TripHistoryPage = {items: DriverTrip[]; page: number; pageSize: number; totalCount: number; hasMore: boolean};
type HistoryItem = {id: string; tripId: string; tripCode: string; status: 'completed' | 'cancelled'; endedAt: string;
  pickupLabel: string; destinationLabel: string; vehicleType: number; seatCount: number | null; distanceMeters: number | null;
  fareAmount: string | null; payment: number | null; cancellationReason: string | null};
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
function invalid(): never {throw new Error('Dữ liệu lịch sử chuyến đi không hợp lệ.');}

export function parseTripHistory(value: unknown): TripHistoryPage {
  if (!value || typeof value !== 'object') return invalid();
  const page = value as Omit<TripHistoryPage, 'items'> & {items: HistoryItem[]};
  if (!Number.isInteger(page.page) || page.page < 1 || page.page > 10000 || !Number.isInteger(page.pageSize) || page.pageSize < 1 || page.pageSize > 50 ||
      !Number.isSafeInteger(page.totalCount) || page.totalCount < 0 || !Array.isArray(page.items) || page.items.length > page.pageSize ||
      page.items.length > page.totalCount || typeof page.hasMore !== 'boolean' || page.hasMore !== (page.page * page.pageSize < page.totalCount)) return invalid();
  const ids = new Set<string>();
  const items = page.items.map(item => {
    if (!item || !uuid(item.id) || !uuid(item.tripId) || ids.has(item.id) || typeof item.tripCode !== 'string' || !item.tripCode.trim() ||
        !['completed', 'cancelled'].includes(item.status) || typeof item.endedAt !== 'string' || !Number.isFinite(Date.parse(item.endedAt)) ||
        !/(Z|[+-]\d{2}:\d{2})$/i.test(item.endedAt) ||
        typeof item.pickupLabel !== 'string' || !item.pickupLabel.trim() || typeof item.destinationLabel !== 'string' || !item.destinationLabel.trim() ||
        ![1, 2].includes(item.vehicleType) || !(item.seatCount === null || [0, 2, 4, 7].includes(item.seatCount)) ||
        !(item.distanceMeters === null || (Number.isSafeInteger(item.distanceMeters) && item.distanceMeters >= 0)) ||
        !(item.fareAmount === null || (typeof item.fareAmount === 'string' && /^(0|[1-9]\d{0,17})$/.test(item.fareAmount))) ||
        ![null, 0, 1].includes(item.payment) || !(item.cancellationReason === null || typeof item.cancellationReason === 'string')) return invalid();
    ids.add(item.id);
    return {id: item.id, date: walletDate(item.endedAt), time: walletTime(item.endedAt),
      service: item.vehicleType === 1 ? 'YMo Bike' : item.seatCount ? `YMo Car ${item.seatCount}` : 'YMo Car',
      pickup: item.pickupLabel, destination: item.destinationLabel, status: item.status,
      distanceKm: item.distanceMeters === null ? null : item.distanceMeters / 1000, fareAmount: item.fareAmount,
      paymentMethod: item.payment === null ? null : item.payment === 0 ? 'cash' as const : 'online' as const,
      ...(item.cancellationReason ? {cancellationReason: item.cancellationReason} : {})};
  });
  return {items, page: page.page, pageSize: page.pageSize, totalCount: page.totalCount, hasMore: page.hasMore};
}

export async function readTripHistory(base: string, token: string, filter: TripHistoryFilter, page: number, signal?: AbortSignal): Promise<TripHistoryPage> {
  const query = new URLSearchParams({page: String(page), pageSize: '20', status: filter.status});
  if (filter.date) query.set('date', filter.date);
  const result = parseTripHistory(await dispatchRequest(base, token, `trips/history?${query}`, 'GET', undefined, signal));
  if (result.page !== page || result.pageSize !== 20) return invalid();
  return result;
}

type HistoryState = {items: DriverTrip[]; page: number; totalCount: number; hasMore: boolean;
  loading: boolean; loadingMore: boolean; error: string; loadMoreError: string};

export class DriverTripHistoryFeed {
  private state: HistoryState = {items: [], page: 0, totalCount: 0, hasMore: false, loading: true, loadingMore: false, error: '', loadMoreError: ''};
  private listeners = new Set<() => void>();
  private generation = 0;
  private controller: AbortController | null = null;
  private read: (page: number, signal: AbortSignal) => Promise<TripHistoryPage>;
  constructor(read: (page: number, signal: AbortSignal) => Promise<TripHistoryPage>) {this.read = read;}
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private publish(update: Partial<HistoryState>) {this.state = {...this.state, ...update}; this.listeners.forEach(listener => listener());}
  cancel = () => {this.generation++; this.controller?.abort(); this.controller = null; this.publish({loading: false, loadingMore: false});};
  refresh = () => {this.cancel(); return this.load(1);};
  loadMore = () => {
    if (!this.state.hasMore || this.state.loading || this.state.loadingMore || this.state.loadMoreError || this.state.error) return Promise.resolve();
    return this.load(this.state.page + 1);
  };
  retryLoadMore = () => {
    if (this.state.loading || this.state.loadingMore || !this.state.loadMoreError) return Promise.resolve();
    return this.load(this.state.page + 1);
  };
  private async load(page: number) {
    const generation = this.generation, controller = new AbortController(); this.controller = controller;
    this.publish({loading: page === 1, loadingMore: page > 1, error: '', loadMoreError: ''});
    try {
      const result = await this.read(page, controller.signal);
      if (generation !== this.generation || controller.signal.aborted) return;
      const previous = page === 1 ? [] : this.state.items;
      const ids = new Set(previous.map(item => item.id));
      this.publish({items: [...previous, ...result.items.filter(item => !ids.has(item.id))], page,
        totalCount: result.totalCount, hasMore: result.hasMore, loading: false, loadingMore: false});
    } catch (cause) {
      if (generation !== this.generation || controller.signal.aborted) return;
      const message = cause instanceof Error ? cause.message : 'Không thể tải lịch sử chuyến đi. Vui lòng thử lại.';
      this.publish({loading: false, loadingMore: false, ...(page === 1 ? {error: message} : {loadMoreError: message})});
    }
  }
}
