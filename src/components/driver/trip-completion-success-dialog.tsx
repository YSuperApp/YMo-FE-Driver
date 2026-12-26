import {useState} from 'react';
import {Modal, ScrollView, StyleSheet} from 'react-native';

import {Pressable, Text, View} from '@/components/localized';
import {driverAuthColors, driverColors as c} from '@/constants/driver-theme';
import {useTripCompletionSound} from '@/hooks/use-trip-completion-sound';
import {formatWalletMoney} from '@/services/driver-wallet';
import type {DispatchTrip} from '@/types/dispatch';


export function TripCompletionSuccessDialog({trip, onClose}: {trip: DispatchTrip; onClose: () => void}) {
  const [shown, setShown] = useState(false);
  useTripCompletionSound(shown ? trip.id : null);
  return <Modal transparent animationType="fade" onShow={() => setShown(true)} onRequestClose={onClose}>
    <View style={s.backdrop}><View role="dialog" aria-modal accessibilityViewIsModal accessibilityLabel="Đã hoàn tất chuyến" style={s.dialog}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" style={s.title}>Đã hoàn tất chuyến!</Text>
        <Text style={s.description}>Cảm ơn bạn đã đồng hành cùng YMo.</Text>
        {trip.driverIncomeAmount != null ? <View style={s.net}>
          <Text style={s.netLabel}>Thu nhập thực nhận</Text>
          <Text translate={false} style={s.amount}>{formatWalletMoney(trip.driverIncomeAmount)}</Text>
          <Text style={s.description}>Sau khi trừ phí nền tảng</Text>
        </View> : <Text style={s.description}>Chưa có thông tin thu nhập của chuyến.</Text>}
        {(trip.fareAmount != null || trip.commissionAmount != null) && <View style={s.breakdown}>
          {trip.fareAmount != null && <View style={s.row}><Text style={s.description}>Tiền cước chuyến</Text><Text translate={false} style={s.value}>{formatWalletMoney(trip.fareAmount)}</Text></View>}
          {trip.commissionAmount != null && <View style={s.row}><Text style={s.description}>Phí nền tảng</Text><Text translate={false} style={s.value}>{formatWalletMoney(trip.commissionAmount)}</Text></View>}
        </View>}
      </ScrollView>
      <Pressable accessibilityRole="button" onPress={onClose} style={s.button}><Text style={s.buttonText}>Xác nhận</Text></Pressable>
    </View></View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#17233E80'},
  dialog: {width: '100%', maxWidth: 380, maxHeight: '90%', backgroundColor: c.surface, borderRadius: 24, padding: 20, gap: 20},
  content: {gap: 14},
  title: {fontSize: 22, lineHeight: 29, fontWeight: '800', color: c.ink, textAlign: 'center'},
  description: {fontSize: 13, lineHeight: 20, color: c.secondary, textAlign: 'center', flexShrink: 1},
  net: {backgroundColor: c.primarySoft, borderRadius: 16, padding: 16, gap: 6},
  netLabel: {fontSize: 14, lineHeight: 20, fontWeight: '700', color: driverAuthColors.ink, textAlign: 'center'},
  amount: {fontSize: 32, lineHeight: 40, fontWeight: '800', color: driverAuthColors.primary, textAlign: 'center'},
  breakdown: {gap: 10, paddingTop: 12, borderTopWidth: 1, borderColor: c.border},
  row: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  value: {fontSize: 14, lineHeight: 20, fontWeight: '700', color: c.ink},
  button: {minHeight: 48, borderRadius: 12, backgroundColor: driverAuthColors.primary, justifyContent: 'center', alignItems: 'center', padding: 12},
  buttonText: {fontSize: 15, fontWeight: '700', color: c.surface},
});
