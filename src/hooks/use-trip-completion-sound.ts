import {requireOptionalNativeModule} from 'expo';
import {Asset} from 'expo-asset';
import {useEffect, useRef, useState} from 'react';
import {AppState, Platform} from 'react-native';

import {ringtoneDownloadUri} from '@/utils/incoming-trip-ringtone';
import {startTripCompletionSound} from '@/utils/trip-completion-sound';

type Prepared = {audio: typeof import('expo-audio'); source: string};
let prepared: Promise<Prepared> | undefined;
function load(): Promise<Prepared> {
  prepared ??= (async () => {
    // Keep builds without ExpoAudio usable; audio failure never blocks completion.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const audio = require('expo-audio') as typeof import('expo-audio');
    const source = Asset.fromModule(require('@/assets/audio/trip-completed.mp3'));
    const uri = ringtoneDownloadUri(source.uri, __DEV__ && Platform.OS === 'android');
    const asset = uri === source.uri ? source : new Asset({name: source.name, type: source.type, hash: source.hash, uri});
    await asset.downloadAsync();
    return {audio, source: asset.localUri ?? asset.uri};
  })().catch(error => {prepared = undefined; throw error;});
  return prepared;
}

export function useTripCompletionSound(id: string | null) {
  const [appState, setAppState] = useState(AppState.currentState);
  const played = useRef<string | null>(null);
  useEffect(() => {
    const listener = AppState.addEventListener('change', setAppState);
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!id || appState !== 'active' || played.current === id) return;
    if (Platform.OS !== 'web' && !requireOptionalNativeModule('ExpoAudio')) return;
    let ready: Prepared;
    return startTripCompletionSound({
      prepare: async () => {
        ready = await load();
        await ready.audio.setAudioModeAsync({playsInSilentMode: true, allowsRecording: false,
          shouldPlayInBackground: false, shouldRouteThroughEarpiece: false, interruptionMode: 'doNotMix'});
      },
      createPlayer: () => ready.audio.createAudioPlayer(ready.source, {keepAudioSessionActive: false, updateInterval: 100}),
      onStarted: () => {played.current = id;},
      onError: () => {if (__DEV__) console.warn('Không thể phát âm thanh hoàn tất chuyến.');},
    });
  }, [id, appState]);
}
