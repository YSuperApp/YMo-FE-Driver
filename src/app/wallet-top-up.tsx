import {router, useFocusEffect} from 'expo-router';
import {useCallback, useRef, useState} from 'react';
import {Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import {DriverIcon} from '@/components/driver/driver-icon';
import {ActivityIndicator, Pressable, Text, TextInput, View} from '@/components/localized';
import {driverAuthColors, driverColors as c} from '@/constants/driver-theme';
import {useDriverTopUp} from '@/stores/driver-top-up';
import {formatTripMoney} from '@/utils/trips';
import {parseTopUpAmount} from '@/utils/wallet-top-up';

const quickAmounts = [50000, 100000, 200000, 500000, 1000000, 2000000];

export default function WalletTopUpScreen() {
  const [input, setInput] = useState('');
  const [openingQr, setOpeningQr] = useState(false);
  const payment = useDriverTopUp();
  const focused = useRef(false);
  const refresh = payment.refresh;
  useFocusEffect(useCallback(() => {focused.current = true; setOpeningQr(false); void refresh(); return () => {focused.current = false;};}, [refresh]));
  const amount = parseTopUpAmount(input);
  const invalid = input.length > 0 && amount === null;
  const pending = payment.data?.status === 'Pending';
  const canContinue = amount !== null && !openingQr && !payment.busy && !payment.checking && !payment.cancelling && !pending;
  async function continueToQr() {
    if (!canContinue || amount === null) return;
    setOpeningQr(true);
    Keyboard.dismiss();
    let opened = false;
    try {
      if (payment.data) payment.newPayment();
      const next = await payment.pay(amount);
      if (next && focused.current) {
        router.push({pathname: '/wallet-top-up-qr', params: {topUpId: next.id}});
        opened = true;
      } else if (next) void payment.cancel(next.id);
    } finally {if (!opened) setOpeningQr(false);}
  }

  return <SafeAreaView style={s.safe}>
    <KeyboardAvoidingView style={s.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={s.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/earnings')} style={s.iconButton}>
          <View style={s.backIcon}><DriverIcon name="arrow" size={22}/></View>
        </Pressable>
        <Text accessibilityRole="header" style={s.title}>Nạp tiền</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Hỗ trợ" onPress={() => router.push('/support')} style={s.iconButton}>
          <DriverIcon name="headset" color={c.primary} size={23}/>
        </Pressable>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <Text accessibilityRole="header" style={s.heading}>Bạn muốn nạp bao nhiêu?</Text>
        <Text style={s.description}>Chọn mệnh giá hoặc nhập số tiền bạn muốn nạp vào ví.</Text>
        <View style={s.amountCard}>
          <Text style={s.label}>Số tiền nạp</Text>
          <View style={[s.inputRow, invalid && s.inputInvalid]}>
            <TextInput accessibilityLabel="Số tiền nạp" accessibilityHint="Nhập số tiền nguyên bằng đồng Việt Nam" keyboardType="number-pad" inputMode="numeric"
              placeholder="0" placeholderTextColor={c.secondary} value={input} onChangeText={setInput} maxLength={9}
              selectTextOnFocus style={s.input}/>
            <Text style={s.currency}>VND</Text>
          </View>
          {invalid ? <Text accessibilityRole="alert" style={s.error}>Số tiền nạp tối thiểu là 2.000 đồng.</Text>
            : <Text style={s.amountHint} translate={amount === null}>{amount === null ? 'Đơn vị: đồng Việt Nam (VND)' : formatTripMoney(amount)}</Text>}
          <View style={s.quickGrid}>
            {quickAmounts.map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={formatTripMoney(value)} accessibilityState={{selected: amount === value}}
              onPress={() => {Keyboard.dismiss(); setInput(String(value));}} style={({pressed}) => [s.quick, amount === value && s.quickSelected, pressed && s.pressed]}>
              <Text translate={false} style={[s.quickText, amount === value && s.quickTextSelected]}>{formatTripMoney(value)}</Text>
            </Pressable>)}
          </View>
        </View>

        {payment.busy && <View style={s.feedback}><ActivityIndicator color={c.primary}/><Text style={s.description}>Đang mở thanh toán…</Text></View>}
        {payment.cancelling && <View style={s.feedback}><ActivityIndicator color={c.primary}/><Text style={s.description}>Đang hủy yêu cầu nạp tiền…</Text></View>}
        {!openingQr && payment.checking && <View style={s.feedback}><ActivityIndicator color={c.primary}/><Text style={s.description}>Đang kiểm tra thanh toán…</Text></View>}
        {!!payment.error && <View style={s.statusCard}>
          <Text accessibilityRole="alert" style={s.error}>{payment.error}</Text>
          <Pressable accessibilityRole="button" disabled={payment.busy || payment.checking || payment.cancelling} onPress={() => {void payment.refresh();}} style={s.secondaryButton}><Text style={s.linkText}>Kiểm tra lại</Text></Pressable>
        </View>}
        {!openingQr && pending && payment.data && <View style={s.statusCard}>
          <Text accessibilityRole="header" style={s.noteTitle}>Giao dịch đang chờ thanh toán</Text>
          <Text translate={false} style={s.total}>{formatTripMoney(payment.data.amount)}</Text>
          <Text style={s.description}>Nếu bạn đã chuyển tiền, hãy kiểm tra trạng thái trước khi tạo giao dịch khác.</Text>
            {payment.data.qrCode && <Pressable accessibilityRole="button" disabled={payment.busy || payment.checking || payment.cancelling} onPress={() => router.push({pathname: '/wallet-top-up-qr', params: {topUpId: payment.data!.id}})} style={s.button}><Text style={s.buttonText}>Mở lại mã QR</Text></Pressable>}
            <Pressable accessibilityRole="button" disabled={payment.busy || payment.checking || payment.cancelling} onPress={() => {void payment.refresh();}} style={s.secondaryButton}><Text style={s.linkText}>Kiểm tra thanh toán</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={payment.busy || payment.cancelling} onPress={() => {void payment.cancel(payment.data!.id);}} style={s.secondaryButton}><Text style={s.linkText}>Thử hủy giao dịch</Text></Pressable>
        </View>}
        <View style={s.note}>
          <DriverIcon name="shield" color={c.primary} size={22}/>
          <View style={s.flex}>
            <Text style={s.noteTitle}>Thanh toán bằng mã QR</Text>
            <Text style={s.noteText}>Quét mã QR hoặc chuyển khoản để nạp tiền. Ví chỉ được cộng tiền sau khi giao dịch được xác nhận.</Text>
          </View>
        </View>
      </ScrollView>

      <View style={s.footer}>
        <View style={s.totalRow}><Text style={s.description}>Số tiền đã chọn</Text><Text translate={false} style={s.total}>{amount === null ? '—' : formatTripMoney(amount)}</Text></View>
        <Pressable accessibilityRole="button" accessibilityState={{disabled: !canContinue}} disabled={!canContinue}
          onPress={() => {void continueToQr();}} style={({pressed}) => [s.button, !canContinue && s.disabled, pressed && s.pressed]}>
          <Text style={s.buttonText}>Tiếp tục</Text><DriverIcon name="arrow" size={20} color={c.surface}/>
        </Pressable>
      </View>
    </KeyboardAvoidingView>

  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: c.surface},
  page: {flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center'},
  header: {minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border},
  iconButton: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  backIcon: {transform: [{rotate: '180deg'}]},
  title: {fontSize: 20, fontWeight: '800', color: c.ink},
  scroll: {padding: 20, gap: 16},
  flex: {flex: 1, gap: 4},
  heading: {fontSize: 20, fontWeight: '700', color: c.ink, flexShrink: 1},
  description: {fontSize: 14, lineHeight: 21, color: c.secondary, flexShrink: 1},
  amountCard: {padding: 16, borderWidth: 1, borderColor: c.border, borderRadius: 18, gap: 12},
  label: {fontSize: 14, fontWeight: '600', color: c.ink},
  inputRow: {flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, borderBottomColor: c.primary, paddingBottom: 8},
  inputInvalid: {borderBottomColor: driverAuthColors.error},
  input: {flex: 1, minWidth: 0, minHeight: 56, fontSize: 32, color: c.ink, fontWeight: '700', paddingVertical: 8},
  currency: {fontSize: 16, fontWeight: '600', color: c.secondary, marginLeft: 8},
  amountHint: {color: c.secondary, fontSize: 12, lineHeight: 18},
  error: {color: driverAuthColors.error, fontSize: 12, lineHeight: 18},
  quickGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4},
  quick: {flexGrow: 1, flexBasis: '30%', minWidth: 88, minHeight: 48, padding: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: '#DDE4EF', backgroundColor: c.surface},
  quickSelected: {borderColor: c.primary, backgroundColor: c.primarySoft},
  quickText: {fontSize: 13, fontWeight: '600', color: c.ink},
  quickTextSelected: {color: c.primary},
  note: {flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: c.primarySoft, borderRadius: 12, padding: 14},
  noteTitle: {fontSize: 14, fontWeight: '700', color: driverAuthColors.ink},
  noteText: {fontSize: 13, lineHeight: 20, color: driverAuthColors.muted},
  footer: {padding: 20, gap: 16, borderTopWidth: 1, borderTopColor: c.border},
  totalRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap'},
  total: {fontSize: 22, fontWeight: '800', color: c.ink},
  button: {minHeight: 52, backgroundColor: driverAuthColors.primary, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 14},
  buttonText: {color: c.surface, fontSize: 16, fontWeight: '700'},
  disabled: {opacity: 0.4},
  pressed: {opacity: 0.75},
  statusCard: {padding: 16, borderRadius: 16, borderWidth: 1, borderColor: c.border, gap: 12},
  feedback: {flexDirection: 'row', alignItems: 'center', gap: 10},
  secondaryButton: {minHeight: 44, alignItems: 'center', justifyContent: 'center'},
  linkText: {color: c.primary, fontSize: 14, fontWeight: '700'},
});
