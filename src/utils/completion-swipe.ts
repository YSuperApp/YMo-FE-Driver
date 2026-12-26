export function clampSwipe(distance: number, travel: number): number {
  return Number.isFinite(distance) && Number.isFinite(travel) && travel > 0 ? Math.max(0, Math.min(distance, travel)) : 0;
}
export function swipeCompleted(distance: number, travel: number): boolean {
  return Number.isFinite(distance) && Number.isFinite(travel) && travel > 0 && distance >= travel;
}
