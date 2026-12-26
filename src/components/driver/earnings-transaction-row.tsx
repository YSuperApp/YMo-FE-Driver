import { Text, View } from '@/components/localized';
import { StyleSheet } from 'react-native';

import { formatWalletMoney, walletTime, type WalletTransaction } from '@/services/driver-wallet';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';

import { DriverIcon, type DriverIconName } from './driver-icon';

const kinds: Record<WalletTransaction['type'], { title: string; icon: DriverIconName; color: string; background: string }> = {
  1: { title: 'Thu nhập chuyến xe', icon: 'car', color: c.primary, background: c.primarySoft },
  2: { title: 'Phí nền tảng', icon: 'layers', color: c.primary, background: '#FFF0F2' },
  3: { title: 'Giữ tiền cho yêu cầu rút', icon: 'withdraw', color: c.destination, background: '#FFF3E4' },
  4: { title: 'Hoàn tiền đang giữ', icon: 'wallet', color: c.success, background: '#E8F5E9' },
  5: { title: 'Rút tiền thành công', icon: 'checkDouble', color: c.success, background: '#E8F5E9' },
  6: { title: 'Nạp tiền vào ví', icon: 'plusCircle', color: c.success, background: '#E8F5E9' },
};

export function EarningsTransactionRow({ transaction }: { transaction: WalletTransaction }) {
  const kind = kinds[transaction.type];
  const incoming = transaction.type === 1 || transaction.type === 4 || transaction.type === 6;
  return <View style={s.row}>
    <View style={[s.icon, { backgroundColor: kind.background }]}><DriverIcon name={kind.icon} size={25} color={kind.color} /></View>
    <View style={s.details}>
      <Text style={s.title}>{kind.title}</Text>
      <Text translate={false} style={s.subtitle}>{walletTime(transaction.createdAt)} · {transaction.type === 6 ? transaction.description.replace(/\bpayos\b\s*/gi, '') : transaction.description}</Text>
      {transaction.type === 5 && <Text style={s.subtitle}>Thanh toán từ tiền đang giữ</Text>}
    </View>
    <Text translate={false} style={[s.amount, incoming ? s.credit : s.debit, transaction.type === 5 && s.paidAmount]}>
      {transaction.type === 5 ? '' : incoming ? '+' : '−'}{formatWalletMoney(transaction.amount)}
    </Text>
  </View>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingVertical: 10, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  icon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, gap: 3 },
  title: { color: c.ink, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  subtitle: { color: driverAuthColors.muted, fontSize: 11, lineHeight: 16 },
  amount: { flexShrink: 1, textAlign: 'right', fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  credit: { color: c.success },
  debit: { color: '#D70015' },
  paidAmount: { color: c.secondary },
});
