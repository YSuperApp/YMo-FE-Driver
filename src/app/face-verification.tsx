import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, AppState, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { driverColors as c } from '@/constants/driver-theme';
import { startDriverSession, verifyDriverVideo } from '@/services/driver-sessions';
import { useDriverAuth } from '@/stores/driver-auth';

type Phase = 'intro' | 'ready' | 'recording' | 'uploading' | 'starting';

export default function FaceVerificationScreen() {
  const { requestId, expiresAt, motion } = useLocalSearchParams<{ requestId?: string; expiresAt?: string; motion?: string }>();
  const { session } = useDriverAuth();
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>('intro');
  const [elapsed, setElapsed] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const camera = useRef<ComponentRef<typeof CameraView>>(null);
  const disposed = useRef(false); const cancelled = useRef(false); const capturing = useRef(false); const starting = useRef(false);
  const upload = useRef<AbortController | null>(null);
  const valid = !!requestId && /^[0-9a-f-]{36}$/i.test(requestId) && !!expiresAt && Number.isFinite(Date.parse(expiresAt)) && (motion === 'closer' || motion === 'farther');
  const native = Platform.OS !== 'web';
  const busy = phase === 'recording' || phase === 'uploading' || phase === 'starting';
  const stopRecorder = useCallback(() => {
    try { camera.current?.stopRecording(); } catch { /* Recorder may already be stopped. */ }
  }, []);

  function leave() {
    if (starting.current) return;
    cancelled.current = true; upload.current?.abort();
    stopRecorder();
    if (router.canGoBack()) router.back(); else router.replace('/');
  }

  useEffect(() => {
    disposed.current = false;
    const device = AppState.addEventListener('change', state => {
      if (state !== 'active' && !starting.current) {
        cancelled.current = true; upload.current?.abort();
        stopRecorder();
      }
    });
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (starting.current) return true;
      cancelled.current = true; upload.current?.abort();
      stopRecorder();
      return false;
    });
    return () => {
      disposed.current = true; cancelled.current = true; upload.current?.abort();
      stopRecorder();
      device.remove(); back.remove();
    };
  }, [stopRecorder]);

  async function enableCamera() {
    setError('');
    const current = await getPermission();
    if (!current.canAskAgain && !current.granted) { await Linking.openSettings(); return; }
    const result = current.granted ? current : await requestPermission();
    if (result.granted) setPhase('ready'); else setError('Bạn cần cho phép camera để quét khuôn mặt.');
  }

  async function capture() {
    if (capturing.current || !ready || !camera.current || !session || !valid) return;
    if (Date.parse(expiresAt!) <= Date.now()) { setError('Yêu cầu đã hết hạn. Hãy quay lại và bật nhận chuyến để bắt đầu lại.'); return; }
    capturing.current = true; cancelled.current = false; setError(''); setElapsed(0); setPhase('recording');
    let uri: string | undefined;
    try {
      const recording = await camera.current.recordAsync({ maxDuration: 6, maxFileSize: 10 * 1024 * 1024,
        progressUpdateInterval: 200, ...(Platform.OS === 'ios' ? { codec: 'avc1' as const } : {}) });
      uri = recording?.uri;
      if (disposed.current || cancelled.current) return;
      if (!uri) throw new Error('Chưa ghi được video. Vui lòng thử lại.');
      setPhase('uploading');
      const controller = new AbortController(); upload.current = controller;
      const base = process.env.EXPO_PUBLIC_API_URL ?? '';
      const proof = await verifyDriverVideo(base, session.accessToken, requestId!, uri, controller.signal);
      if (disposed.current || cancelled.current) return;
      starting.current = true; setPhase('starting');
      const active = await startDriverSession(base, session.accessToken, proof);
      if (!active.isOnline) throw new Error('Chưa thể bật nhận chuyến. Vui lòng kiểm tra lại ở trang chủ.');
      router.replace('/');
    } catch (cause) {
      if (!disposed.current && !cancelled.current) setError(cause instanceof Error ? cause.message : 'Xác minh chưa thành công. Vui lòng thử lại.');
    } finally {
      if (uri) { try { new File(uri).delete(); } catch { /* A removed cache file requires no further action. */ } }
      capturing.current = false; starting.current = false; upload.current = null;
      if (!disposed.current) {
        setPhase('ready');
        if (cancelled.current) setError('Quá trình quét đã bị gián đoạn. Hãy thử lại.');
      }
    }
  }

  const instruction = elapsed < 2 ? 'Nhìn thẳng và giữ yên' : elapsed < 4
    ? motion === 'closer' ? 'Đưa điện thoại lại gần hơn một chút' : 'Đưa điện thoại ra xa hơn một chút'
    : 'Trở về vị trí ban đầu, nhìn thẳng';

  return <SafeAreaView style={s.screen}>
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" disabled={phase === 'starting'} onPress={leave} style={s.back}><Text style={s.arrow}>‹</Text></Pressable>
      <Text accessibilityRole="header" style={s.title}>Xác minh khuôn mặt</Text><View style={s.back} />
    </View>
    <Text style={s.description}>Đảm bảo chính bạn đang nhận chuyến. Hãy đứng ở nơi đủ sáng và bỏ vật che mặt.</Text>
    {(!native || !valid) ? <View style={s.notice}>
      <Text style={s.instruction}>{!native ? 'Quét trên ứng dụng điện thoại' : 'Yêu cầu xác minh không còn hợp lệ'}</Text>
      <Text style={s.description}>{!native ? 'Mở YMo Driver trên điện thoại để dùng camera trước.' : 'Quay lại trang chủ và bật nhận chuyến để bắt đầu lại.'}</Text>
    </View> : phase === 'intro' ? <View style={s.notice}>
      <Text style={s.faceSymbol}>◎</Text>
      <Text style={s.instruction}>Quét trực tiếp trong 6 giây</Text>
      <Text style={s.description}>Nhìn thẳng, di chuyển theo hướng dẫn rồi trở về vị trí ban đầu. Chỉ để một khuôn mặt trong khung hình.</Text>
      <Text style={s.privacy}>Video được xử lý trên máy chủ YMo để đối chiếu với ảnh chân dung đã duyệt và kiểm tra người thật, sau đó được xóa. Video không gửi đến dịch vụ nhận diện bên ngoài.</Text>
    </View> : <View style={s.preview}>
      {permission?.granted && <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="front" mode="video" mute videoQuality="720p" videoBitrate={2000000}
        onCameraReady={() => setReady(true)} onMountError={() => { setReady(false); setPhase('intro'); setError('Không thể mở camera. Hãy đóng ứng dụng khác đang sử dụng camera rồi thử lại.'); }}
        onRecordingProgress={progress => setElapsed(Math.min(6, progress.duration))} />}
      <View pointerEvents="none" style={s.oval} />
      <View style={s.cameraHint}><Text style={s.cameraHintText}>{phase === 'recording' ? instruction : 'Đặt khuôn mặt vào giữa khung'}</Text>
        {phase === 'recording' && <Text style={s.countdown}>{Math.max(0, 6 - Math.floor(elapsed))}</Text>}
      </View>
      {(phase === 'uploading' || phase === 'starting') && <View style={s.processing}>
        <ActivityIndicator color="#FFFFFF" size="large" /><Text style={s.cameraHintText}>{phase === 'uploading' ? 'Đang xác minh, vui lòng chờ…' : 'Đang bật nhận chuyến…'}</Text>
      </View>}
    </View>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {native && valid && <>
      {phase !== 'intro' && <Text style={s.privacy}>Video tạm sẽ được xóa sau khi xử lý. Chỉ kết quả do máy chủ xác minh mới cho phép bật nhận chuyến.</Text>}
      <Pressable accessibilityRole="button" disabled={busy || (phase !== 'intro' && !ready)} onPress={phase === 'intro' ? enableCamera : capture}
        style={[s.primary, (busy || (phase !== 'intro' && !ready)) && s.disabled]}>
        <Text style={s.primaryText}>{phase === 'intro' ? permission?.canAskAgain === false && !permission.granted ? 'Mở cài đặt camera' : 'Đồng ý và mở camera'
          : phase === 'recording' ? 'Đang quét…' : phase === 'uploading' || phase === 'starting' ? 'Đang xử lý…' : error ? 'Quét lại' : 'Bắt đầu quét'}</Text>
      </Pressable>
    </>}
    <Pressable accessibilityRole="button" onPress={leave} disabled={phase === 'starting'} style={s.cancel}><Text style={s.cancelText}>Để sau</Text></Pressable>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, paddingBottom: 12, gap: 14, backgroundColor: c.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 48, justifyContent: 'center', alignItems: 'center' }, arrow: { fontSize: 38, color: c.ink },
  title: { fontSize: 20, fontWeight: '800', color: c.ink },
  description: { fontSize: 14, lineHeight: 21, color: c.secondary, textAlign: 'center' },
  notice: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 22, padding: 18 },
  faceSymbol: { fontSize: 100, color: c.primary }, instruction: { fontSize: 21, lineHeight: 28, fontWeight: '700', color: c.ink, textAlign: 'center' },
  privacy: { fontSize: 12, lineHeight: 19, color: c.secondary, textAlign: 'center' },
  preview: { flex: 1, minHeight: 240, maxHeight: 440, overflow: 'hidden', borderRadius: 24, backgroundColor: '#132443' },
  oval: { position: 'absolute', left: '16%', top: '10%', width: '68%', height: '68%', borderWidth: 3, borderRadius: 180, borderColor: '#FFFFFFCC' },
  cameraHint: { position: 'absolute', bottom: 0, padding: 15, backgroundColor: '#10213FCC', width: '100%', gap: 8 },
  cameraHintText: { color: '#FFFFFF', fontSize: 16, lineHeight: 22, fontWeight: '600', textAlign: 'center' },
  countdown: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', textAlign: 'center' },
  processing: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#10213FE6', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 20 },
  primary: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary, padding: 12 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' }, disabled: { opacity: 0.55 },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' }, cancelText: { color: c.primary, fontSize: 15 },
  error: { fontSize: 14, lineHeight: 21, color: '#B83232', textAlign: 'center' },
});
