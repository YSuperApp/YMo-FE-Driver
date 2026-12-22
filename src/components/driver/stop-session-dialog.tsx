import { ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, PanResponder, Platform, StyleSheet } from 'react-native';

import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import { isStopSlideComplete, stopSlideOffset } from '@/utils/stop-slide';

import { DriverIcon } from './driver-icon';

const thumbSize = 52;
const inset = 4;
const AnimatedText = Animated.createAnimatedComponent(Text);

export function StopSessionDialog({ busy, error, result, onCancel, onConfirm }: {
  busy: boolean; error: string; result: string; onCancel: () => void; onConfirm: () => void;
}) {
  const closeRef = useRef<ComponentRef<typeof View>>(null);
  const [position] = useState(() => new Animated.Value(0));
  const origin = useRef(0);
  const offset = useRef(0);
  const confirmed = useRef(false);
  const interrupted = useRef(false);
  const [width, setWidth] = useState(0);
  const [percent, setPercent] = useState(0);
  const travel = Math.max(0, width - thumbSize - inset * 2);
  const dismiss = useCallback(() => { if (!busy) onCancel(); }, [busy, onCancel]);
  const reset = useCallback(() => {
    if (confirmed.current) return;
    offset.current = 0; origin.current = 0; setPercent(0);
    Animated.timing(position, { toValue: 0, duration: 180, useNativeDriver: false }).start();
  }, [position]);
  const complete = useCallback(() => {
    if (busy || confirmed.current || travel <= 0) return;
    confirmed.current = true; offset.current = travel;
    position.setValue(travel); setPercent(100);
    onConfirm();
  }, [busy, onConfirm, position, travel]);

  useEffect(() => {
    if (error && !busy) { confirmed.current = false; reset(); }
  }, [busy, error, reset]);
  useEffect(() => () => position.stopAnimation(), [position]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') dismiss(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dismiss]);

  // PanResponder stores these callbacks; it only reads gesture refs during touch events.
  // eslint-disable-next-line react-hooks/refs
  const gesture = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !busy && !confirmed.current && travel > 0,
    onPanResponderGrant: () => {
      interrupted.current = false;
      position.stopAnimation(value => { origin.current = value; });
    },
    onPanResponderMove: (_, state) => {
      if (busy || confirmed.current || interrupted.current) return;
      if (state.numberActiveTouches !== 1) { interrupted.current = true; reset(); return; }
      if (Math.abs(state.dx) < Math.abs(state.dy)) return;
      offset.current = stopSlideOffset(origin.current + state.dx, travel);
      position.setValue(offset.current); setPercent(Math.round(offset.current / travel * 100));
    },
    onPanResponderRelease: (_, state) => {
      if (!interrupted.current && isStopSlideComplete(state, travel, origin.current)) complete();
      else reset();
    },
    onPanResponderTerminate: reset,
    onPanResponderTerminationRequest: () => !confirmed.current,
  }), [busy, complete, position, reset, travel]);

  return <Modal transparent animationType="fade" onRequestClose={dismiss} onShow={() => closeRef.current?.focus()}>
    <View style={s.backdrop}>
      <Pressable accessible={false} focusable={false} style={StyleSheet.absoluteFill} onPress={dismiss} />
      <View role="dialog" aria-modal accessibilityLabel={result ? 'Trạng thái phiên' : 'Ngừng nhận chuyến?'} accessibilityViewIsModal style={s.dialog}>
        <View style={s.heading}>
          <Text accessibilityRole="header" style={s.title}>{result ? 'Trạng thái phiên' : 'Ngừng nhận chuyến?'}</Text>
          <Pressable ref={closeRef} accessibilityRole="button" accessibilityLabel="Đóng xác nhận ngừng nhận chuyến" disabled={busy} onPress={dismiss} style={s.close}><DriverIcon name="close" /></Pressable>
        </View>
        <Text accessibilityLiveRegion="polite" style={s.description}>{result || 'Bạn muốn kết thúc phiên làm việc hiện tại?'}</Text>
        {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        {!result && <View testID="stop-slide-track" style={s.track} onLayout={event => {
          const nextWidth = event.nativeEvent.layout.width;
          if (nextWidth === width) return;
          interrupted.current = true; origin.current = 0; offset.current = 0;
          position.stopAnimation(); position.setValue(0); setPercent(0); setWidth(nextWidth);
        }}>
          <Animated.View pointerEvents="none" style={[s.fill, { width: position.interpolate({ inputRange: [0, Math.max(1, travel)], outputRange: [thumbSize + inset * 2, Math.max(thumbSize + inset * 2, width)], extrapolate: 'clamp' }) }]} />
          {busy ? <View pointerEvents="none" style={s.pending}><ActivityIndicator color={c.surface} /><Text style={s.pendingText}>Đang kết thúc phiên…</Text></View>
            : <AnimatedText pointerEvents="none" style={[s.hint, { opacity: position.interpolate({ inputRange: [0, Math.max(1, travel * 0.5)], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>Kéo sang phải để tắt</AnimatedText>}
          <Animated.View {...gesture.panHandlers} testID="stop-slide-thumb" accessible accessibilityRole="adjustable"
            accessibilityLabel="Kéo để xác nhận ngừng nhận chuyến" accessibilityHint="Tăng đến 100 phần trăm để xác nhận"
            accessibilityValue={{ min: 0, max: 100, now: percent }} accessibilityState={{ disabled: busy, busy }}
            accessibilityActions={[{ name: 'increment', label: 'Kéo sang phải' }, { name: 'decrement', label: 'Kéo sang trái' }]}
            onAccessibilityAction={event => {
              if (busy || confirmed.current || travel <= 0) return;
              position.stopAnimation();
              const direction = event.nativeEvent.actionName === 'increment' ? 1 : event.nativeEvent.actionName === 'decrement' ? -1 : 0;
              offset.current = stopSlideOffset(offset.current + direction * travel / 4, travel);
              position.setValue(offset.current); setPercent(Math.round(offset.current / travel * 100));
              if (direction > 0 && offset.current >= travel) complete();
            }} style={[s.thumb, { transform: [{ translateX: position }] }]}>
            <DriverIcon name="arrow" color={c.surface} size={26} />
          </Animated.View>
        </View>}
        <Pressable accessibilityRole="button" disabled={busy} onPress={dismiss} style={[s.cancel, busy && s.disabled]}>
          <Text style={s.cancelText}>{result ? 'Đã hiểu' : 'Tiếp tục nhận chuyến'}</Text>
        </Pressable>
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#17233E66', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 360, borderRadius: 24, padding: 24, backgroundColor: c.surface },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, fontSize: 20, fontWeight: '700', color: c.ink },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  description: { fontSize: 15, lineHeight: 23, color: c.secondary, textAlign: 'center', marginTop: 12 },
  error: { fontSize: 14, lineHeight: 21, color: driverAuthColors.error, textAlign: 'center', marginTop: 16 },
  track: { width: '100%', height: 60, borderRadius: 30, marginTop: 24, backgroundColor: c.primarySoft, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 30, backgroundColor: c.primary },
  hint: { flex: 1, textAlign: 'center', verticalAlign: 'middle', paddingLeft: 36, fontSize: 14, fontWeight: '600', color: c.primary },
  thumb: { position: 'absolute', top: inset, left: inset, width: thumbSize, height: thumbSize, borderRadius: thumbSize / 2, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  pending: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingRight: 24 },
  pendingText: { fontSize: 14, fontWeight: '600', color: c.surface },
  cancel: { minHeight: 48, marginTop: 12, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: c.secondary, fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.5 },
});
