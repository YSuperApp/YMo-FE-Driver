import {router, useFocusEffect, useLocalSearchParams} from 'expo-router';
import {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, ScrollView, StyleSheet, useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import {DriverIcon} from '@/components/driver/driver-icon';
import {PaymentQr} from '@/components/driver/payment-qr';
import {ActivityIndicator, Pressable, Text, View} from '@/components/localized';
import {driverAuthColors, driverColors as c} from '@/constants/driver-theme';
import {useDriverTopUp} from '@/stores/driver-top-up';
import {formatTripMoney} from '@/utils/trips';
import {formatPaymentCountdown, remainingPaymentSeconds, topUpBankName} from '@/utils/wallet-top-up';

export default function WalletTopUpQrScreen() {
  const {topUpId} = useLocalSearchParams<{topUpId?: string}>();
  const validId = typeof topUpId === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(topUpId) ? topUpId : null;
  const payment = useDriverTopUp(); const refresh = payment.refresh, cancel = payment.cancel;
  const focusedId = useRef<string | null>(null);
  useFocusEffect(useCallback(() => {
    focusedId.current = validId;
    if (validId) void refresh(validId);
    return () => {
      focusedId.current = null;
      // Ignore development StrictMode cleanup immediately followed by focus setup.
      void Promise.resolve().then(() => {if (validId && focusedId.current !== validId) return cancel(validId);});
    };
  }, [refresh, cancel, validId]));
  const data = validId && payment.data?.id === validId ? payment.data : null;
  const pending = data?.status === 'Pending', paid = data?.status === 'Paid';
  const details = data?.paymentDetails;
  const [now, setNow] = useState(() => Date.now());
  const remaining = remainingPaymentSeconds(details?.expiresAt, now);
  const expired = pending && remaining === 0;
  useEffect(() => {
    if (!pending || !details?.expiresAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const subscription = AppState.addEventListener('change', state => {if (state === 'active') setNow(Date.now());});
    return () => {clearInterval(timer); subscription.remove();};
  }, [pending, details?.expiresAt]);
  useEffect(() => {if (expired && validId) void refresh(validId);}, [expired, validId, refresh]);
  const {width} = useWindowDimensions(); const qrSize = Math.max(120, Math.min(290, width - 88));
  function anotherPayment() {payment.newPayment(); router.replace('/wallet-top-up');}

  return <SafeAreaView style={s.safe}>
    <View style={s.page}>
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.canGoBack() ? router.back() : router.replace('/wallet-top-up')} style={s.iconButton}>
          <View style={s.backIcon}><DriverIcon name="arrow" size={22}/></View>
        </Pressable>
        <Text accessibilityRole="header" style={s.title}>Thanh toán nạp tiền</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Hỗ trợ" onPress={() => router.push('/support')} style={s.iconButton}><DriverIcon name="headset" color={c.primary}/></Pressable>
      </View>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {!validId ? <View style={s.card}><Text accessibilityRole="alert" style={s.description}>Giao dịch nạp tiền không hợp lệ.</Text></View> : <>
          {!data && !payment.error && <View style={s.feedback}><ActivityIndicator color={c.primary}/><Text style={s.description}>Đang tải mã QR…</Text></View>}
          {!!payment.error && <View style={s.errorBox}><Text accessibilityRole="alert" style={s.error}>{payment.error}</Text></View>}
          {data && <>
            <View style={s.card}>
              <Text translate={false} style={s.amount}>{formatTripMoney(data.amount)}</Text>
              <Text accessibilityRole="header" style={[s.status, paid && s.paidText]}>{paid ? 'Nạp tiền thành công' : pending ? 'Chờ thanh toán' : data.status === 'Expired' ? 'Mã thanh toán đã hết hạn' : 'Giao dịch đã hủy'}</Text>
              {pending && !expired && (data.qrCode ? <>
                <View style={s.qrFrame}><PaymentQr payload={data.qrCode} size={qrSize}/></View>
                <Text style={s.qrCaption}>Quét mã QR để nạp tiền</Text>
              </> : <Text accessibilityRole="alert" style={s.description}>Chưa có mã QR cho giao dịch này. Vui lòng kiểm tra thanh toán hoặc liên hệ hỗ trợ.</Text>)}
              {pending && <View style={s.countdown}>
                <Text style={s.detailLabel}>Thời gian còn lại</Text>
                <Text translate={false} style={[s.countdownValue, expired && s.expired]}>{remaining === null ? '—' : formatPaymentCountdown(remaining)}</Text>
              </View>}
              {expired && <Text accessibilityRole="alert" style={s.description}>Đã hết thời gian thanh toán. Vui lòng kiểm tra trạng thái giao dịch.</Text>}
              {pending && !expired && <View style={s.details}>
                <PaymentDetail label="Ngân hàng" value={details ? topUpBankName(details.bankBin) : '—'}/>
                <PaymentDetail label="Số tài khoản" value={details?.accountNumber ?? '—'}/>
                <PaymentDetail label="Người nhận" value={details?.accountName ?? '—'}/>
                <PaymentDetail label="Số tiền" value={formatTripMoney(data.amount)}/>
                <PaymentDetail label="Nội dung chuyển khoản" value={details?.description ?? '—'}/>
              </View>}
              {paid && <Text style={s.description}>Tiền đã được cộng vào ví tài xế.</Text>}
              {!paid && !pending && <Text style={s.description}>Bạn có thể tạo một giao dịch nạp tiền mới.</Text>}
            </View>
            {pending && !expired && <View style={s.instructions}>
              <DriverIcon name="shield" color={c.primary} size={22}/>
              <View style={s.flex}><Text style={s.noteTitle}>Thanh toán bằng ứng dụng ngân hàng</Text>
                <Text style={s.noteText}>Quét mã bằng ứng dụng ngân hàng. Nếu dùng cùng điện thoại, chụp màn hình mã QR rồi chọn ảnh trong ứng dụng ngân hàng.</Text>
                <Text style={s.noteText}>Giữ nguyên số tiền và nội dung chuyển khoản. Trạng thái sẽ tự cập nhật sau khi thanh toán được xác nhận.</Text>
              </View>
            </View>}
          </>}
        </>}
      </ScrollView>
      <View style={s.footer}>
        {validId && (!data || pending) ? <>
          <Pressable accessibilityRole="button" accessibilityState={{disabled: payment.checking || payment.busy || payment.cancelling}} disabled={payment.checking || payment.busy || payment.cancelling}
            onPress={() => {void refresh(validId);}} style={[s.button, (payment.checking || payment.busy || payment.cancelling) && s.disabled]}>
            {payment.checking && <ActivityIndicator color={c.surface}/>}<Text style={s.buttonText}>{payment.checking ? 'Đang kiểm tra thanh toán…' : 'Kiểm tra thanh toán'}</Text>
          </Pressable>
          <Text style={s.footerNote}>Nếu đã chuyển tiền, vui lòng kiểm tra trạng thái trước khi tạo giao dịch khác.</Text>
        </> : paid ? <>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/(tabs)/earnings')} style={s.button}><Text style={s.buttonText}>Xem ví tài xế</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={anotherPayment} style={s.secondary}><Text style={s.linkText}>Nạp thêm tiền</Text></Pressable>
        </> : <Pressable accessibilityRole="button" onPress={anotherPayment} style={s.button}><Text style={s.buttonText}>Quay lại nạp tiền</Text></Pressable>}
      </View>
    </View>
  </SafeAreaView>;
}

function PaymentDetail({label, value}: {label: string; value: string}) {
  return <View style={s.detailRow}><Text style={s.detailLabel}>{label}</Text><Text translate={false} selectable style={s.detailValue}>{value}</Text></View>;
}

const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: c.surface},
  page: {flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center'},
  header: {minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border},
  iconButton: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  backIcon: {transform: [{rotate: '180deg'}]},
  title: {fontSize: 19, fontWeight: '800', color: c.ink, flexShrink: 1, textAlign: 'center'},
  scroll: {padding: 20, gap: 16},
  card: {borderWidth: 1, borderColor: c.border, borderRadius: 20, padding: 18, alignItems: 'center', gap: 12},
  amount: {fontSize: 30, fontWeight: '800', color: c.ink, textAlign: 'center'},
  status: {fontSize: 14, fontWeight: '700', color: c.primary, textAlign: 'center'},
  paidText: {color: c.success},
  qrFrame: {backgroundColor: '#FFFFFF', alignSelf: 'center', marginVertical: 4},
  qrCaption: {fontSize: 15, fontWeight: '600', color: c.ink, textAlign: 'center'},
  description: {fontSize: 14, lineHeight: 22, color: c.secondary, textAlign: 'center'},
  countdown: {width: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: 12, borderRadius: 10, backgroundColor: c.primarySoft},
  countdownValue: {fontSize: 22, fontWeight: '800', color: c.primary, fontVariant: ['tabular-nums']},
  expired: {color: driverAuthColors.error},
  details: {width: '100%', paddingTop: 8, gap: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border},
  detailRow: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8},
  detailLabel: {fontSize: 13, lineHeight: 20, color: c.secondary, flexShrink: 1},
  detailValue: {fontSize: 14, lineHeight: 21, fontWeight: '700', color: c.ink, textAlign: 'right', flexShrink: 1, flexBasis: '55%', flexGrow: 1},
  instructions: {padding: 14, borderRadius: 12, backgroundColor: c.primarySoft, flexDirection: 'row', gap: 10},
  flex: {flex: 1, gap: 8},
  noteTitle: {fontSize: 14, fontWeight: '700', color: driverAuthColors.ink},
  noteText: {fontSize: 13, lineHeight: 20, color: driverAuthColors.muted},
  feedback: {padding: 30, alignItems: 'center', gap: 14},
  errorBox: {padding: 14, borderRadius: 12, backgroundColor: '#FFF0F2'},
  error: {fontSize: 14, lineHeight: 21, color: driverAuthColors.error},
  footer: {padding: 20, gap: 12, borderTopWidth: 1, borderTopColor: c.border},
  button: {minHeight: 52, padding: 14, borderRadius: 12, backgroundColor: driverAuthColors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10},
  buttonText: {fontSize: 15, fontWeight: '700', color: c.surface, textAlign: 'center', flexShrink: 1},
  disabled: {opacity: 0.5},
  footerNote: {fontSize: 12, lineHeight: 18, color: c.secondary, textAlign: 'center'},
  secondary: {minHeight: 44, alignItems: 'center', justifyContent: 'center'},
  linkText: {fontSize: 15, fontWeight: '600', color: c.primary},
});
