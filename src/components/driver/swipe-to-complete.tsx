import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, PanResponder, Platform, StyleSheet, type ViewProps} from 'react-native';

import {Text, View} from '@/components/localized';
import {driverColors as c} from '@/constants/driver-theme';
import {clampSwipe, swipeCompleted} from '@/utils/completion-swipe';
import {isStopSlideComplete} from '@/utils/stop-slide';

import {DriverIcon} from './driver-icon';

const thumbSize = 52;
const inset = 4;
const AnimatedText = Animated.createAnimatedComponent(Text);

export function SwipeToComplete({disabled, onConfirm}: {disabled: boolean; onConfirm: () => void}) {
  const [width, setWidth] = useState(0);
  const [percent, setPercent] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const distance = useRef(0);
  const origin = useRef(0);
  const interrupted = useRef(false);
  const submitted = useRef(false);
  const options = useRef({disabled, onConfirm});
  const travel = Math.max(0, width - thumbSize - inset * 2);
  const move = useCallback((value: number) => {
    const next = clampSwipe(value, travel);
    distance.current = next; offset.setValue(next);
    setPercent(travel > 0 ? Math.round(next / travel * 100) : 0);
  }, [offset, travel]);
  const reset = useCallback(() => {
    if (submitted.current) return;
    distance.current = 0; origin.current = 0; setPercent(0);
    Animated.timing(offset, {toValue: 0, duration: 180, useNativeDriver: false}).start();
  }, [offset]);
  useEffect(() => {options.current = {disabled, onConfirm};}, [disabled, onConfirm]);
  useEffect(() => () => offset.stopAnimation(), [offset]);
  const release = useCallback(() => {
    if (options.current.disabled || submitted.current) {reset(); return;}
    if (!swipeCompleted(distance.current, travel)) {reset(); return;}
    submitted.current = true; move(travel); options.current.onConfirm();
  }, [travel, reset, move]);
  // Recreate handlers when layout or disabled state changes; the ref guards duplicate release events.
  // eslint-disable-next-line react-hooks/refs -- PanResponder stores callbacks; refs are read only when gesture events fire.
  const gesture = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !disabled && !submitted.current && travel > 0,
    onPanResponderGrant: () => {
      interrupted.current = false;
      offset.stopAnimation(value => {origin.current = value;});
    },
    onPanResponderMove: (_event, state) => {
      if (options.current.disabled || submitted.current || interrupted.current) return;
      if (state.numberActiveTouches !== 1) {interrupted.current = true; reset(); return;}
      if (Math.abs(state.dx) < Math.abs(state.dy)) return;
      move(origin.current + state.dx);
    },
    onPanResponderRelease: (_event, state) => {
      if (!interrupted.current && isStopSlideComplete(state, travel, origin.current)) {move(travel); release();}
      else reset();
    },
    onPanResponderTerminate: reset,
    onPanResponderTerminationRequest: () => !submitted.current,
  }), [disabled, travel, move, release, reset, offset]);
  function adjust(forward: boolean) {
    if (options.current.disabled || submitted.current) return;
    offset.stopAnimation();
    move(distance.current + (forward ? 1 : -1) * travel / 4);
    if (swipeCompleted(distance.current, travel)) release();
  }
  const keyboard: Pick<ViewProps, 'onKeyDown'> = Platform.OS === 'web' ? {onKeyDown: event => {
    const key = event.nativeEvent.key;
    if (key === 'ArrowRight' || key === 'ArrowLeft') {event.preventDefault(); adjust(key === 'ArrowRight');}
  }} : {};

  return <View style={[s.track, disabled && s.disabled]} onLayout={event => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth === width) return;
    interrupted.current = true; origin.current = 0; distance.current = 0;
    offset.stopAnimation(); offset.setValue(0); setPercent(0); setWidth(nextWidth);
  }}>
    <Animated.View pointerEvents="none" style={[s.fill, {width: offset.interpolate({
      inputRange: [0, Math.max(1, travel)], outputRange: [thumbSize + inset * 2, Math.max(thumbSize + inset * 2, width)], extrapolate: 'clamp',
    })}]}/>
    <View pointerEvents="none" style={s.hintContainer}>
      <AnimatedText style={[s.label, {opacity: offset.interpolate({
        inputRange: [0, Math.max(1, travel * 0.5)], outputRange: [1, 0], extrapolate: 'clamp',
      })}]}>Kéo để hoàn tất</AnimatedText>
    </View>
    <Animated.View {...gesture.panHandlers} {...keyboard} accessible focusable={!disabled} accessibilityRole="adjustable" accessibilityLabel="Kéo sang phải để hoàn tất chuyến"
      accessibilityHint="Kéo nút từ trái sang phải đến cuối thanh để xác nhận."
      accessibilityState={{disabled}} accessibilityValue={{min: 0, max: 100, now: percent}}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
      accessibilityActions={[{name: 'increment', label: 'Tiến sang phải'}, {name: 'decrement', label: 'Lùi sang trái'}]}
      onAccessibilityAction={event => {
        adjust(event.nativeEvent.actionName === 'increment');
      }} style={[s.thumb, {transform: [{translateX: offset}]}]}>
      <DriverIcon name="arrow" size={26} color={c.surface}/>
    </Animated.View>
  </View>;
}
const s = StyleSheet.create({
  track: {width: '100%', height: 60, borderRadius: 30, backgroundColor: c.primarySoft, overflow: 'hidden'},
  fill: {position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 30, backgroundColor: c.primary},
  hintContainer: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, paddingLeft: 36, alignItems: 'center', justifyContent: 'center'},
  label: {textAlign: 'center', fontSize: 14, lineHeight: 20, fontWeight: '600', color: c.primary},
  thumb: {position: 'absolute', left: inset, top: inset, width: thumbSize, height: thumbSize, borderRadius: thumbSize / 2, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center'},
  disabled: {opacity: 0.5},
});
