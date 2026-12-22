import { useState } from 'react';
import { Linking, Modal, StyleSheet } from 'react-native';

import { ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import { useDriverDispatch } from '@/stores/driver-dispatch';

import { DriverIcon } from './driver-icon';
import { NotificationDialog } from './notification-dialog';
import { TripRouteDetails } from './trip-route-details';

export function ActiveTripCard() {
  const {trip, busy, perform, connectionError} = useDriverDispatch();
  const [cancelPrompt, setCancelPrompt] = useState(false);
  const [navigationError, setNavigationError] = useState('');
  if (!trip) return null;
  const inProgress = trip.status === 3;
  const title = inProgress ? 'Đang trong chuyến' : trip.status === 2 ? 'Đã đến điểm đón' : 'Đang đến điểm đón';
  const label = inProgress ? 'Hoàn tất chuyến' : trip.status === 2 ? 'Bắt đầu chuyến' : 'Đã đến điểm đón';
  const action = inProgress ? 'complete' : trip.status === 2 ? 'start' : 'arrive';
  function navigate() {
    const lat = inProgress ? trip!.destinationLatitude : trip!.pickupLatitude;
    const lng = inProgress ? trip!.destinationLongitude : trip!.pickupLongitude;
    void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&dir_action=navigate`)
      .catch(() => setNavigationError('Không thể mở ứng dụng chỉ đường. Vui lòng thử lại.'));
  }
  return <View style={s.card}>
    <View style={s.header}><View style={s.heading}><DriverIcon name="car" size={21} color={c.primary}/><Text accessibilityRole="header" style={s.title}>{title}</Text></View>
      {!inProgress && <Pressable accessibilityRole="button" disabled={busy} onPress={() => setCancelPrompt(true)} style={s.cancelLink}><Text style={s.cancelText}>Hủy chuyến</Text></Pressable>}
    </View>
    <TripRouteDetails trip={trip}/>
    {!!connectionError && <Text accessibilityRole="alert" style={s.error}>{connectionError}</Text>}
    <View style={s.actions}>
      <Pressable accessibilityRole="button" onPress={navigate} style={[s.button, s.navigate]}><DriverIcon name="locate" size={18} color={c.primary}/><Text style={s.navigateText}>Chỉ đường</Text></Pressable>
      <Pressable accessibilityRole="button" disabled={busy || !!connectionError} onPress={() => {void perform(action);}} style={[s.button, s.primary, (busy || !!connectionError) && s.disabled]}>
        {busy ? <ActivityIndicator color={c.surface}/> : <Text style={s.primaryText}>{label}</Text>}
      </Pressable>
    </View>
    {cancelPrompt && <Modal transparent animationType="fade" onRequestClose={() => setCancelPrompt(false)}>
      <View style={s.backdrop}><View role="dialog" aria-modal accessibilityLabel="Hủy chuyến?" accessibilityViewIsModal style={s.dialog}>
        <Text accessibilityRole="header" style={s.title}>Hủy chuyến?</Text><Text style={s.description}>Bạn có chắc chắn muốn hủy chuyến đang nhận?</Text>
        <View style={s.actions}>
          <Pressable accessibilityRole="button" onPress={() => setCancelPrompt(false)} style={[s.button, s.navigate]}><Text style={s.navigateText}>Giữ chuyến</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => {setCancelPrompt(false); void perform('cancel');}} style={[s.button, s.danger]}><Text style={s.primaryText}>Hủy chuyến</Text></Pressable>
        </View>
      </View></View>
    </Modal>}
    <NotificationDialog visible={!!navigationError} message={navigationError} onClose={() => setNavigationError('')}/>
  </View>;
}
const s = StyleSheet.create({
  card: {backgroundColor: c.surface, padding: 16, gap: 16, borderTopWidth: 1, borderTopColor: c.border},
  header: {flexDirection: 'row', alignItems: 'center', gap: 6}, heading: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7},
  title: {fontSize: 17, lineHeight: 23, fontWeight: '800', color: '#101432', flexShrink: 1}, cancelLink: {minHeight: 44, justifyContent: 'center', paddingLeft: 8},
  cancelText: {fontSize: 12, fontWeight: '600', color: driverAuthColors.error}, actions: {flexDirection: 'row', gap: 10},
  button: {flex: 1, minHeight: 48, padding: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6},
  navigate: {backgroundColor: c.primarySoft}, navigateText: {color: c.primary, fontSize: 13, fontWeight: '700'},
  primary: {backgroundColor: c.primary}, primaryText: {color: c.surface, fontSize: 13, fontWeight: '700', textAlign: 'center'},
  disabled: {opacity: 0.65}, error: {fontSize: 12, color: driverAuthColors.error},
  backdrop: {flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#17233E66'},
  dialog: {width: '100%', maxWidth: 360, padding: 24, borderRadius: 24, backgroundColor: c.surface, gap: 18},
  description: {fontSize: 14, lineHeight: 21, color: c.secondary}, danger: {backgroundColor: driverAuthColors.error},
});
