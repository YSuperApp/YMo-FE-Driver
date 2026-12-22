import { ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AppState, BackHandler, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { driverColors as c } from '@/constants/driver-theme';
import { startDriverSession, verifyDriverVideo } from '@/services/driver-sessions';
import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverSession } from '@/stores/driver-session';
import { ensureCameraAccess } from '@/utils/camera-access';

type Phase = 'permission' | 'ready' | 'recording' | 'uploading' | 'starting';

export default function FaceVerificationScreen() {
  const { requestId, expiresAt, motion } = useLocalSearchParams<{ requestId?: string; expiresAt?: string; motion?: string }>();
  const { session } = useDriverAuth();
  const { update: updateDriverSession } = useDriverSession();
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>('permission');
  const [elapsed, setElapsed] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const camera = useRef<ComponentRef<typeof CameraView>>(null);
  const disposed = useRef(false); const cancelled = useRef(false); const capturing = useRef(false); const starting = useRef(false);
  const upload = useRef<AbortController | null>(null);
  const permissionTask = useRef<Promise<boolean> | null>(null);
  const requestingPermission = useRef(true);
  const legacyMotion = motion === 'closer' || motion === 'farther';
  const valid = !!requestId && /^[0-9a-f-]{36}$/i.test(requestId) && !!expiresAt && Number.isFinite(Date.parse(expiresAt)) && motion === 'steady';
  const native = Platform.OS !== 'web';
  const busy = phase === 'permission' || phase === 'recording' || phase === 'uploading' || phase === 'starting';
  const cameraFailed = phase === 'ready' && !ready && !!error;
  const stopRecorder = useCallback(() => {
    try { camera.current?.stopRecording(); } catch { /* Recorder may already be stopped. */ }
  }, []);

  const leave = useCallback(() => {
    if (starting.current) return;
    cancelled.current = true; upload.current?.abort();
    stopRecorder();
    router.replace('/');
  }, [stopRecorder]);

  useEffect(() => {
    disposed.current = false; cancelled.current = false;
    const device = AppState.addEventListener('change', state => {
      if (state !== 'active' && !requestingPermission.current && !starting.current) leave();
    });
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (starting.current) return true;
      leave();
      return true;
    });
    return () => {
      disposed.current = true; cancelled.current = true; upload.current?.abort();
      stopRecorder();
      device.remove(); back.remove();
    };
  }, [leave, stopRecorder]);

  useEffect(() => {
    if (!native || !valid || !session) return;
    let active = true;
    let foreground: ReturnType<typeof AppState.addEventListener> | undefined;
    const openPreview = () => {
      if (!active || disposed.current || cancelled.current) return;
      requestingPermission.current = false;
      setPhase('ready');
    };
    permissionTask.current ??= ensureCameraAccess(getPermission, requestPermission);
    void permissionTask.current.then(granted => {
      if (!active || disposed.current || cancelled.current) return;
      if (!granted) { leave(); return; }
      if (AppState.currentState === 'active') openPreview();
      else foreground = AppState.addEventListener('change', state => {
        if (state === 'active') { foreground?.remove(); openPreview(); }
      });
    }).catch(() => { if (active && !disposed.current && !cancelled.current) leave(); });
    return () => { active = false; foreground?.remove(); };
  }, [getPermission, leave, native, requestPermission, session, valid]);

  async function capture() {
    if (capturing.current || !ready || !camera.current || !session || !valid) return;
    if (Date.parse(expiresAt!) <= Date.now()) { setError('Yêu cầu đã hết hạn. Hãy quay lại và bật nhận chuyến để bắt đầu lại.'); return; }
    capturing.current = true; cancelled.current = false; setError(''); setElapsed(0); setPhase('recording');
    let uri: string | undefined;
    try {
      const recording = await camera.current.recordAsync({ maxDuration: 6, maxFileSize: 10 * 1024 * 1024,
        progressUpdateInterval: 0.2, ...(Platform.OS === 'ios' ? { codec: 'avc1' as const } : {}) });
      uri = recording?.uri;
      if (disposed.current || cancelled.current) return;
      if (!uri) throw new Error('Chưa ghi được video. Vui lòng thử lại.');
      setPhase('uploading');
      const controller = new AbortController(); upload.current = controller;
      const base = process.env.EXPO_PUBLIC_API_URL ?? '';
      const proof = await verifyDriverVideo(base, session.accessToken, requestId!, new File(uri), controller.signal);
      if (disposed.current || cancelled.current) return;
      starting.current = true; setPhase('starting');
      const active = await startDriverSession(base, session.accessToken, proof);
      if (!active.isOnline) throw new Error('Chưa thể bật nhận chuyến. Vui lòng kiểm tra lại ở trang chủ.');
      updateDriverSession(active);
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

  return <SafeAreaView style={s.screen}>
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" disabled={phase === 'starting'} onPress={leave} style={s.back}><Text style={s.arrow}>‹</Text></Pressable>
      <Text accessibilityRole="header" style={s.title}>Xác minh khuôn mặt</Text><View style={s.back} />
    </View>
    {(!native || !valid) ? <View style={s.notice}>
      <Text style={s.instruction}>{!native ? 'Quét trên ứng dụng điện thoại' : legacyMotion ? 'Chế độ quét giữ yên chưa sẵn sàng' : 'Yêu cầu xác minh không còn hợp lệ'}</Text>
      <Text style={s.description}>{!native ? 'Mở YMo Driver trên điện thoại để dùng camera trước.' : legacyMotion ? 'Hệ thống chưa hỗ trợ chế độ quét này. Vui lòng quay lại sau.' : 'Quay lại trang chủ và bật nhận chuyến để bắt đầu lại.'}</Text>
    </View> : <View style={s.preview}>
      {phase !== 'permission' && permission?.granted && <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="front" mode="video" mute videoQuality="720p" videoBitrate={2000000}
        onCameraReady={() => setReady(true)} onMountError={() => { setReady(false); setError('Không thể mở camera. Hãy đóng ứng dụng khác đang sử dụng camera rồi thử lại.'); }}
        onRecordingProgress={progress => setElapsed(Math.min(6, progress.duration))} />}
      <View pointerEvents="none" style={s.oval} />
      <View style={s.cameraHint}><Text style={s.cameraHintText}>Đặt trọn khuôn mặt trong khung</Text>
        {phase === 'recording' && <Text style={s.countdown}>{Math.max(0, 6 - Math.floor(elapsed))}</Text>}
      </View>
      {(phase === 'permission' || phase === 'uploading' || phase === 'starting') && <View style={s.processing}>
        <ActivityIndicator color="#FFFFFF" size="large" /><Text style={s.cameraHintText}>{phase === 'permission' ? 'Đang mở camera…' : phase === 'uploading' ? 'Đang xác minh, vui lòng chờ…' : 'Đang bật nhận chuyến…'}</Text>
      </View>}
    </View>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {native && valid && <>
      <Text style={s.privacy}>Video tạm sẽ được xóa sau khi xử lý. Chỉ kết quả do máy chủ xác minh mới cho phép bật nhận chuyến.</Text>
      <Pressable accessibilityRole="button" disabled={busy || (!ready && !cameraFailed)} onPress={cameraFailed ? leave : capture}
        style={[s.primary, (busy || (!ready && !cameraFailed)) && s.disabled]}>
        <Text style={s.primaryText}>{phase === 'permission' ? 'Đang mở camera…' : phase === 'recording' ? 'Đang quét…'
          : phase === 'uploading' || phase === 'starting' ? 'Đang xử lý…' : cameraFailed ? 'Về trang chủ' : error ? 'Quét lại' : 'Bắt đầu quét'}</Text>
      </Pressable>
    </>}
    <Pressable accessibilityRole="button" onPress={leave} disabled={phase === 'starting'} style={s.cancel}><Text style={s.cancelText}>Quay lại trang chủ</Text></Pressable>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, paddingBottom: 12, gap: 14, backgroundColor: c.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 48, justifyContent: 'center', alignItems: 'center' }, arrow: { fontSize: 38, color: c.ink },
  title: { fontSize: 20, fontWeight: '800', color: c.ink },
  description: { fontSize: 14, lineHeight: 21, color: c.secondary, textAlign: 'center' },
  notice: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 22, padding: 18 },
  instruction: { fontSize: 21, lineHeight: 28, fontWeight: '700', color: c.ink, textAlign: 'center' },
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
