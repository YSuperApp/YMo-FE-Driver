import { Image, Pressable, Text, View } from '@/components/localized';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Modal, Platform, StyleSheet } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';
import type { driverImageSource } from '@/services/driver-profile';

import { DriverIcon } from './driver-icon';

export function DocumentImagePreview({ title, source, onClose }: { title: string; source: ReturnType<typeof driverImageSource>; onClose: () => void }) {
  const closeRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <Modal transparent animationType="fade" onRequestClose={onClose} onShow={() => closeRef.current?.focus()}>
    <View style={s.backdrop}>
      <Pressable accessible={false} focusable={false} onPress={onClose} style={StyleSheet.absoluteFill} />
      <View role="dialog" aria-modal accessibilityViewIsModal accessibilityLabel={title} style={s.dialog}>
        <View style={s.heading}><Text accessibilityRole="header" style={s.title}>{title}</Text><Pressable ref={closeRef} accessibilityRole="button" accessibilityLabel="Đóng ảnh giấy tờ" onPress={onClose} style={s.close}><DriverIcon name="close" size={22} /></Pressable></View>
        <Image source={source} cachePolicy="none" contentFit="contain" accessibilityLabel={title} style={s.image} />
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#17233ECC' },
  dialog: { height: '72%', width: '100%', maxWidth: 700, alignSelf: 'center', backgroundColor: c.surface, borderRadius: 18, padding: 14, gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, color: c.ink, fontSize: 16, lineHeight: 23, fontWeight: '700' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', flex: 1, minHeight: 0 },
});
