import {requireOptionalNativeModule} from 'expo';
import {Asset} from 'expo-asset';
import {useCallback, useEffect, useRef} from 'react';
import {AppState, Platform} from 'react-native';
import type {DispatchOffer} from '@/types/dispatch';
import {ringtoneDownloadUri, startIncomingTripRingtone} from '@/utils/incoming-trip-ringtone';

type PreparedRingtone = {audio: typeof import('expo-audio'); source: string};
let preparedRingtone: Promise<PreparedRingtone> | undefined;
function loadRingtone(): Promise<PreparedRingtone> {
  preparedRingtone ??= (async () => {
    // Keep this optional for older native builds without a network-loaded JS chunk.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const audio = require('expo-audio') as typeof import('expo-audio');
    const source = Asset.fromModule(require('@/assets/audio/incoming-trip.mp3'));
    const uri = ringtoneDownloadUri(source.uri, __DEV__ && Platform.OS === 'android');
    const asset = uri === source.uri ? source : new Asset({name: source.name, type: source.type, hash: source.hash, uri});
    await asset.downloadAsync();
    return {audio, source: asset.localUri ?? asset.uri};
  })().catch(error => {preparedRingtone = undefined; throw error;});
  return preparedRingtone;
}
function audioAvailable() {
  return Platform.OS === 'web' || !!requireOptionalNativeModule('ExpoAudio');
}

export function useIncomingTripRingtone(offer: Pick<DispatchOffer, 'id' | 'expiresAt'> | null, busy: boolean) {
  const stopRef = useRef<() => void>(() => {});
  const id = offer?.id;
  const expiresAt = offer?.expiresAt;
  useEffect(() => {
    if (audioAvailable()) void loadRingtone().catch(() => {});
  }, []);
  useEffect(() => {
    if (!id || !expiresAt || busy || AppState.currentState !== 'active') return;
    // Older development builds remain usable until their audio module is rebuilt.
    if (!audioAvailable()) return;
    let prepared: PreparedRingtone | undefined;
    const stop = startIncomingTripRingtone(expiresAt, {
      prepare: async () => {
        prepared = await loadRingtone();
        await prepared.audio.setAudioModeAsync({playsInSilentMode: true, allowsRecording: false,
          shouldPlayInBackground: false, shouldRouteThroughEarpiece: false, interruptionMode: 'doNotMix'});
      },
      createPlayer: () => {
        if (!prepared) throw new Error('Audio is not initialized.');
        return prepared.audio.createAudioPlayer(prepared.source, {keepAudioSessionActive: false});
      },
      onError: () => {if (__DEV__) console.warn('Không thể phát âm thanh chuyến mới.');},
    });
    stopRef.current = stop;
    return () => {stop(); if (stopRef.current === stop) stopRef.current = () => {};};
  }, [id, expiresAt, busy]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {if (state !== 'active') stopRef.current();});
    return () => listener.remove();
  }, []);
  return useCallback(() => stopRef.current(), []);
}
