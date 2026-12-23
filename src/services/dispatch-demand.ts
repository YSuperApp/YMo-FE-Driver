import { cellToBoundary, getResolution, gridDisk, isValidCell } from 'h3-js';

import type { DispatchHexagon } from '../types/dispatch.ts';

export type DispatchDemand = {
  generatedAt: string; windowMinutes: 30; h3Resolution: number; centerCell: string;
  cells: {id: string; tripCount: number; waitingCount: number}[];
};

export function parseDispatchDemand(value: unknown, centerCell: string, resolution: number): DispatchDemand {
  const invalid = (): never => { throw new Error('Dữ liệu nhu cầu đặt chuyến không hợp lệ.'); };
  if (!value || typeof value !== 'object') return invalid();
  const d = value as DispatchDemand;
  if (d.windowMinutes !== 30 || d.h3Resolution !== resolution || resolution < 7 || resolution > 10 ||
      d.centerCell !== centerCell || !isValidCell(centerCell) || getResolution(centerCell) !== resolution ||
      typeof d.generatedAt !== 'string' || !Number.isFinite(Date.parse(d.generatedAt)) ||
      !Array.isArray(d.cells) || d.cells.length > 91) return invalid();
  const allowed = new Set(gridDisk(centerCell, 5));
  const seen = new Set<string>();
  for (const cell of d.cells) {
    if (!cell || typeof cell.id !== 'string' || !allowed.has(cell.id) || seen.has(cell.id) ||
        !Number.isSafeInteger(cell.tripCount) || cell.tripCount <= 0 ||
        !Number.isSafeInteger(cell.waitingCount) || cell.waitingCount < 0 || cell.waitingCount > cell.tripCount) return invalid();
    seen.add(cell.id);
  }
  return d;
}

export function demandFresh(data: Pick<DispatchDemand, 'generatedAt'>, now = Date.now()) {
  const age = now - Date.parse(data.generatedAt);
  return Number.isFinite(age) && age >= -5000 && age <= 60000;
}

export function demandLevel(tripCount: number, waitingCount: number): 0 | 1 | 2 | 3 {
  const score = tripCount + 2 * waitingCount;
  return score >= 6 ? 3 : score >= 3 ? 2 : score > 0 ? 1 : 0;
}

export function demandHexagons(data: DispatchDemand): DispatchHexagon[] {
  return data.cells.map(cell => ({id: cell.id, current: false, demand: demandLevel(cell.tripCount, cell.waitingCount),
    coordinates: cellToBoundary(cell.id).map(([latitude, longitude]) => ({latitude, longitude}))}));
}
