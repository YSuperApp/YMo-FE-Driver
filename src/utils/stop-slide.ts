export function stopSlideOffset(offset: number, travel: number): number {
  if (!Number.isFinite(offset) || !Number.isFinite(travel) || travel <= 0) return 0;
  return Math.min(travel, Math.max(0, offset));
}

export function isStopSlideComplete(gesture: { dx: number; dy: number }, travel: number, origin = 0): boolean {
  return [gesture.dx, gesture.dy, travel, origin].every(Number.isFinite) && travel > 0 && origin >= 0 && origin <= travel
    && gesture.dx > 0 && Math.abs(gesture.dx) > Math.abs(gesture.dy) && origin + gesture.dx >= travel;
}
