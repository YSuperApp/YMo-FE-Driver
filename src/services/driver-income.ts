import { dispatchRequest } from './dispatch.ts';

export type DailyDriverIncome = {date: string; timeZone: 'Asia/Ho_Chi_Minh'; driverIncomeAmount: string | null};

export function parseDailyIncome(value: unknown): DailyDriverIncome {
  const data = value as DailyDriverIncome | null;
  if (!data || typeof data.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
      !Number.isFinite(Date.parse(`${data.date}T00:00:00Z`)) ||
      new Date(`${data.date}T00:00:00Z`).toISOString().slice(0, 10) !== data.date || data.timeZone !== 'Asia/Ho_Chi_Minh' ||
      !(data.driverIncomeAmount === null || (typeof data.driverIncomeAmount === 'string' && /^(0|[1-9]\d{0,28})$/.test(data.driverIncomeAmount))))
    throw new Error('Dữ liệu thu nhập không hợp lệ.');
  return {date: data.date, timeZone: data.timeZone, driverIncomeAmount: data.driverIncomeAmount};
}

export function millisecondsUntilVietnamMidnight(now: number): number {
  const day = 86400000;
  return day - ((now + 7 * 3600000) % day);
}

export async function readDailyIncome(base: string, token: string, signal?: AbortSignal): Promise<DailyDriverIncome> {
  return parseDailyIncome(await dispatchRequest(base, token, 'income/today', 'GET', undefined, signal));
}
