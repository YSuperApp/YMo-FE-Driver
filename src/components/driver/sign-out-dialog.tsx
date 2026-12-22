import { type ComponentRef, useEffect, useRef } from 'react';
import { Modal, Platform, StyleSheet } from 'react-native';

import { Pressable, Text, View } from '@/components/localized';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';

import { DriverIcon } from './driver-icon';

export function SignOutDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const cancelRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return <Modal transparent animationType="fade" onRequestClose={onCancel} onShow={() => cancelRef.current?.focus()}>
    <View style={s.backdrop}>
      <Pressable accessible={false} focusable={false} style={StyleSheet.absoluteFill} onPress={onCancel} />
      <View role="dialog" aria-modal accessibilityLabel="Xác nhận đăng xuất" accessibilityViewIsModal style={s.dialog}>
        <View style={s.icon}><DriverIcon name="logOut" size={28} color={driverAuthColors.error} /></View>
        <Text accessibilityRole="header" style={s.title}>Đăng xuất tài khoản?</Text>
        <Text style={s.description}>Bạn có chắc chắn muốn đăng xuất khỏi YMo Driver?</Text>
        <View style={s.actions}>
          <Pressable ref={cancelRef} accessibilityRole="button" onPress={onCancel} style={({ pressed }) => [s.button, s.cancel, pressed && s.pressed]}>
            <Text style={s.cancelText}>Hủy</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onConfirm} style={({ pressed }) => [s.button, s.confirm, pressed && s.pressed]}>
            <Text style={s.confirmText}>Đăng xuất</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#17233E66' },
  dialog: { width: '100%', maxWidth: 360, padding: 24, borderRadius: 24, backgroundColor: c.surface, alignItems: 'center' },
  icon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF0EE', marginBottom: 16 },
  title: { color: '#101432', fontSize: 21, fontWeight: '800', textAlign: 'center' },
  description: { color: driverAuthColors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24, width: '100%' },
  button: { flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 12 },
  cancel: { backgroundColor: c.offline }, cancelText: { color: c.ink, fontSize: 15, fontWeight: '700' },
  confirm: { backgroundColor: driverAuthColors.error }, confirmText: { color: c.surface, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.65 },
});
