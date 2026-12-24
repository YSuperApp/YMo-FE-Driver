type RingtonePlayer = {volume: number; loop: boolean; play: () => void; pause: () => void; remove: () => void};
type RingtoneClock = {now: () => number; setTimeout: (callback: () => void, ms: number) => unknown; clearTimeout: (timer: unknown) => void};
type RingtoneDependencies = {
  createPlayer: () => RingtonePlayer;
  prepare: () => Promise<void>;
  onError?: (error: unknown) => void;
  clock?: RingtoneClock;
};
const systemClock: RingtoneClock = {
  now: () => Date.now(),
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: timer => clearTimeout(timer as ReturnType<typeof setTimeout>),
};

export function ringtoneDownloadUri(uri: string, androidDevelopment: boolean): string {
  return androidDevelopment ? uri.replace(/^http:\/\/localhost(?=[:/])/, 'http://127.0.0.1') : uri;
}

export function startIncomingTripRingtone(expiresAt: string, {createPlayer, prepare, onError, clock = systemClock}: RingtoneDependencies): () => void {
  const now = clock.now();
  const deadline = Math.min(Date.parse(expiresAt), now + 20000);
  if (!Number.isFinite(deadline) || deadline <= now) return () => {};
  let player: RingtonePlayer | undefined;
  let stopped = false;
  let timer: unknown;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clock.clearTimeout(timer);
    // Cleanup must not interrupt accepting or declining a trip.
    try {player?.pause();} catch {}
    try {player?.remove();} catch {}
    player = undefined;
  };
  timer = clock.setTimeout(stop, deadline - now);
  void (async () => {
    try {
      await prepare();
      if (stopped) return;
      if (clock.now() >= deadline) {stop(); return;}
      player = createPlayer();
      player.volume = 1;
      player.loop = false;
      player.play();
    } catch (error) {stop(); onError?.(error);}
  })();
  return stop;
}
