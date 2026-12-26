import type { DriverTrip, TripFilter, TripSection } from '@/types/trip';

const moneyFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const distanceFormatter = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pad = (value: number) => String(value).padStart(2, '0');

export function formatTripMoney(amount: number | string | null): string {
  if (amount === null) return '—';
  // Format exact API money strings without relying on Android Intl BigInt support.
  return `${typeof amount === 'string' ? amount.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : moneyFormatter.format(amount)} đ`;
}

export function formatTripDistance(distanceKm: number | null): string {
  return distanceKm === null ? '—' : `${distanceFormatter.format(distanceKm)} km`;
}

export function getTripSections(trips: readonly DriverTrip[], filter: TripFilter, selectedDate: string | null = null): TripSection[] {
  const groups = new Map<string, DriverTrip[]>();
  for (const trip of trips) {
    if (filter !== 'all' && trip.status !== filter) continue;
    if (selectedDate && trip.date !== selectedDate) continue;
    const group = groups.get(trip.date) ?? [];
    group.push(trip);
    groups.set(trip.date, group);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, data]) => ({ date, data: data.sort((a, b) => b.time.localeCompare(a.time)) }));
}

export function getTripDayLabel(date: string, today: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const [todayYear, todayMonth, todayDay] = today.split('-').map(Number);
  const daysAgo = (Date.UTC(todayYear, todayMonth - 1, todayDay) - Date.UTC(year, month - 1, day)) / 86400000;
  const shortDate = `${pad(day)}/${pad(month)}`;
  if (daysAgo === 0) return `Hôm nay, ${shortDate}`;
  if (daysAgo === 1) return `Hôm qua, ${shortDate}`;
  return `${shortDate}/${year}`;
}

export function buildCalendarDays(month: string): (string | null)[] {
  const [year, monthNumber] = month.split('-').map(Number);
  const leadingDays = (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7;
  const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const cellCount = Math.ceil((leadingDays + dayCount) / 7) * 7;
  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - leadingDays + 1;
    return day >= 1 && day <= dayCount ? `${month}-${pad(day)}` : null;
  });
}

export function shiftCalendarMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const next = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}`;
}
