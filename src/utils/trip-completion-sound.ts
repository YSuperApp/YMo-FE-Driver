type CompletionPlayer = {
  isLoaded: boolean; volume: number; loop: boolean;
  setPlaybackRate: (rate: number) => void; play: () => void; pause: () => void; remove: () => void;
  addListener: (event: 'playbackStatusUpdate', listener: (status: {isLoaded: boolean; didJustFinish: boolean; error?: string | null}) => void) => {remove: () => void};
};

export function startTripCompletionSound({prepare, createPlayer, onStarted, onError}: {
  prepare: () => Promise<void>; createPlayer: () => CompletionPlayer; onStarted?: () => void; onError?: () => void;
}): () => void {
  let stopped = false, played = false;
  let player: CompletionPlayer | undefined;
  let subscription: {remove: () => void} | undefined;
  const stop = () => {
    if (stopped) return;
    stopped = true; clearTimeout(timer);
    try {subscription?.remove();} catch {}
    try {player?.pause();} catch {}
    try {player?.remove();} catch {}
  };
  // The supplied clip lasts 3.42 s; do not play a stale notification after a long load.
  const timer = setTimeout(stop, 15_000);
  const play = () => {
    if (stopped || played || !player) return;
    played = true; player.loop = false; player.volume = 1;
    player.setPlaybackRate(1.5); player.play(); onStarted?.();
  };
  void (async () => {
    try {
      await prepare(); if (stopped) return;
      player = createPlayer();
      subscription = player.addListener('playbackStatusUpdate', status => {
        try {
          if (status.error) {stop(); onError?.(); return;}
          if (status.didJustFinish) {stop(); return;}
          if (status.isLoaded) play();
        } catch {stop(); onError?.();}
      });
      if (player.isLoaded) play();
    } catch {stop(); onError?.();}
  })();
  return stop;
}
