import { Pressable, Text, View } from '@/components/localized';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Modal, Platform, ScrollView, StyleSheet } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';

import { DriverIcon } from './driver-icon';

export function NotificationDialog({ visible, onClose, message, onMarkUnread, onDelete, onRelated, busy = false, error }: {
  visible: boolean; onClose: () => void; message?: string; onMarkUnread?: () => void; onDelete?: () => void; onRelated?: () => void; busy?: boolean; error?: string | null;
}) {
  const closeRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible, onClose]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} onShow={() => closeRef.current?.focus()}>
      <View style={styles.backdrop}>
        <View role="dialog" aria-modal accessibilityLabel="Thông báo" accessibilityViewIsModal style={styles.dialog}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>Thông báo</Text>
            <Pressable ref={closeRef} accessibilityRole="button" accessibilityLabel="Đóng thông báo" onPress={onClose} style={styles.close}><DriverIcon name="close" /></Pressable>
          </View>
          <ScrollView bounces={false} style={styles.body} contentContainerStyle={styles.bodyContent}>
            <View style={styles.bell}><DriverIcon name="bell" size={32} color={c.primary} /></View>
            {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : <>
              <Text style={styles.emptyTitle}>Bạn đã xem hết thông báo</Text>
              <Text style={styles.description}>Thông báo về chuyến đi và cập nhật từ YMo sẽ xuất hiện tại đây.</Text>
            </>}
          </ScrollView>
          {error && <Text accessibilityRole="alert" style={styles.description}>{error}</Text>}
          {onRelated && <Pressable accessibilityRole="button" onPress={onRelated} style={styles.button}><Text style={styles.buttonText}>Xem chi tiết liên quan</Text></Pressable>}
          {onMarkUnread && <Pressable accessibilityRole="button" disabled={busy} onPress={onMarkUnread} style={styles.secondaryButton}><Text style={styles.secondaryText}>Đánh dấu chưa đọc</Text></Pressable>}
          {onDelete && <Pressable accessibilityRole="button" disabled={busy} onPress={onDelete} style={styles.secondaryButton}><Text style={styles.secondaryText}>Xóa thông báo</Text></Pressable>}
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.button}><Text style={styles.buttonText}>{onMarkUnread || onDelete ? 'Đóng' : 'Đã hiểu'}</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#17233E66', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 360, maxHeight: '85%', backgroundColor: c.surface, borderRadius: 24, padding: 24, alignItems: 'center' },
  body: { width: '100%', flexShrink: 1 },
  bodyContent: { alignItems: 'center' },
  message: { fontSize: 16, lineHeight: 24, textAlign: 'center', color: c.ink },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' },
  title: { fontSize: 20, fontWeight: '700', color: c.ink },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bell: { width: 72, height: 72, borderRadius: 36, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center', marginVertical: 20 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: c.ink, textAlign: 'center' },
  description: { fontSize: 14, lineHeight: 22, textAlign: 'center', color: c.secondary, marginTop: 12 },
  button: { marginTop: 24, minHeight: 48, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', width: '100%' },
  buttonText: { color: c.surface, fontSize: 15, fontWeight: '700' },
  secondaryButton: {minHeight: 44, width: '100%', alignItems: 'center', justifyContent: 'center'},
  secondaryText: {color: c.primary, fontSize: 14, fontWeight: '600'},
});
