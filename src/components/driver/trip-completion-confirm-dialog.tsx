import {Modal, StyleSheet} from 'react-native';

import {Pressable, Text, View} from '@/components/localized';
import {driverColors as c} from '@/constants/driver-theme';

import {SwipeToComplete} from './swipe-to-complete';

export function TripCompletionConfirmDialog({disabled, onConfirm, onClose}: {disabled: boolean; onConfirm: () => void; onClose: () => void}) {
  return <Modal transparent animationType="fade" onRequestClose={onClose}>
    <View style={s.backdrop}><View role="dialog" aria-modal accessibilityViewIsModal accessibilityLabel="Xác nhận hoàn tất chuyến" style={s.dialog}>
      <Text accessibilityRole="header" style={s.title}>Hoàn tất chuyến đi?</Text>
      <Text style={s.description}>Hãy chắc chắn khách đã đến nơi. Kéo sang phải để xác nhận hoàn tất chuyến.</Text>
      <SwipeToComplete disabled={disabled} onConfirm={onConfirm}/>
      <Pressable accessibilityRole="button" onPress={onClose} style={s.close}><Text style={s.closeText}>Tiếp tục chuyến</Text></Pressable>
    </View></View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#17233E80'},
  dialog: {width: '100%', maxWidth: 360, borderRadius: 24, backgroundColor: c.surface, padding: 20, gap: 16},
  title: {fontSize: 21, lineHeight: 28, fontWeight: '800', color: c.ink, textAlign: 'center'},
  description: {fontSize: 14, lineHeight: 21, color: c.secondary, textAlign: 'center'},
  close: {minHeight: 44, justifyContent: 'center', alignItems: 'center'}, closeText: {fontSize: 14, fontWeight: '700', color: c.secondary},
});
