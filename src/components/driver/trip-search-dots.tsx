import { View } from '@/components/localized';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet } from 'react-native';

import { driverColors } from '@/constants/driver-theme';

const dotColors = [driverColors.primary, '#4DCAFF', '#A1E7FF'];

export function TripSearchDots() {
  const [offsets] = useState(() => dotColors.map(() => new Animated.Value(0)));
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      enabled => { if (mounted) setReduceMotion(enabled); },
      () => { if (mounted) setReduceMotion(false); },
    );
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useFocusEffect(useCallback(() => {
    if (reduceMotion !== false) return;

    const waves = offsets.map((offset, index) => {
      const timing = {
        duration: 240,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      };
      return Animated.loop(Animated.sequence([
        Animated.delay(index * 120),
        Animated.timing(offset, { ...timing, toValue: -5 }),
        Animated.timing(offset, { ...timing, toValue: 0 }),
        Animated.delay((2 - index) * 120 + 280),
      ]));
    });

    waves.forEach(wave => wave.start());
    return () => {
      waves.forEach(wave => wave.stop());
      offsets.forEach(offset => offset.setValue(0));
    };
  }, [offsets, reduceMotion]));

  return (
    <View testID="trip-search-dots" pointerEvents="none" aria-hidden accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.dots}>
      {dotColors.map((color, index) => (
        <Animated.View key={color} testID={`trip-search-dot-${index}`} style={[styles.dot, { backgroundColor: color, transform: [{ translateY: offsets[index] }] }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 4, alignItems: 'center', width: 30, height: 18 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
