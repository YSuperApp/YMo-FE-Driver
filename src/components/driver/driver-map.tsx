import { Image } from 'expo-image';
import { type ReactNode, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';

import { DriverIcon } from './driver-icon';

export function DriverMap({ children }: { children?: ReactNode }) {
  const [position] = useState(() => new Animated.ValueXY());
  const [centered, setCentered] = useState(true);
  const [{ pan, recenter }] = useState(() => {
    let offset = { x: 0, y: 0 };
    const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) + Math.abs(gesture.dy) > 8,
    onPanResponderGrant: () => { setCentered(false); },
    onPanResponderMove: (_, gesture) => {
      position.setValue({ x: Math.max(-48, Math.min(48, offset.x + gesture.dx)), y: Math.max(-64, Math.min(64, offset.y + gesture.dy)) });
    },
    onPanResponderRelease: (_, gesture) => {
      offset = { x: Math.max(-48, Math.min(48, offset.x + gesture.dx)), y: Math.max(-64, Math.min(64, offset.y + gesture.dy)) };
    },
    onPanResponderTerminate: () => {
      offset = { x: 0, y: 0 };
      position.setValue(offset);
      setCentered(true);
    },
    });
    return {
      pan,
      recenter() {
        offset = { x: 0, y: 0 };
        Animated.spring(position, { toValue: offset, useNativeDriver: false }).start();
        setCentered(true);
      },
    };
  });

  return (
    <View style={styles.map}>
      <Animated.View {...pan.panHandlers} style={[styles.canvas, { transform: position.getTranslateTransform() }]}>
        <Image source={require('@/assets/images/driver-map.svg')} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityLabel="Bản đồ minh họa Quận 1, Thành phố Hồ Chí Minh" />
        <View style={styles.locationHalo}>
          <View style={styles.locationRing}><View style={styles.locationDot}><View style={styles.direction} /></View></View>
        </View>
      </Animated.View>
      {children}
      <Pressable accessibilityRole="button" accessibilityLabel="Đưa bản đồ về vị trí minh họa" onPress={recenter} style={({ pressed }) => [styles.recenter, pressed && styles.pressed]}>
        <DriverIcon name="locate" size={22} color={centered ? c.primary : c.secondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1, minHeight: 200, overflow: 'hidden', backgroundColor: '#F1F2F1' },
  canvas: { position: 'absolute', top: -64, bottom: -64, left: -48, right: -48 },
  locationHalo: { position: 'absolute', top: '58%', left: '50%', marginLeft: -30, marginTop: -30, width: 60, height: 60, borderRadius: 30, backgroundColor: '#0AAAF824', alignItems: 'center', justifyContent: 'center' },
  locationRing: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF99', alignItems: 'center', justifyContent: 'center' },
  locationDot: { width: 21, height: 21, borderRadius: 12, backgroundColor: c.cyan, borderColor: c.surface, borderWidth: 3, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px #0785CA40' },
  direction: { width: 0, height: 0, borderLeftWidth: 4, borderRightWidth: 4, borderBottomWidth: 9, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: c.surface, transform: [{ rotate: '20deg' }] },
  recenter: { position: 'absolute', right: 16, bottom: 36, width: 48, height: 48, borderRadius: 24, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 12px #27384A14' },
  pressed: { opacity: 0.65 },
});
