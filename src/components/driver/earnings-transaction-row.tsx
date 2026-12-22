import { Text, View } from '@/components/localized';
import { StyleSheet } from 'react-native';

import type { WalletTransaction } from '@/constants/demo-earnings';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import { formatTripMoney } from '@/utils/trips';

import { DriverIcon, type DriverIconName } from './driver-icon';

const kinds: Record<WalletTransaction['kind'], { title: string; icon: DriverIconName; color: string; background: string }> = {
  trip: { title: 'Thu nhập chuyến xe', icon: 'car', color: c.primary, background: c.primarySoft },
  promotionRefund: { title: 'Hoàn tiền khuyến mãi chuyến xe', icon: 'wallet', color: c.success, background: '#E8F5E9' },
  fee: { title: 'Phí nền tảng', icon: 'layers', color: c.primary, background: '#FFF0F2' },
  deposit: { title: 'Nạp tiền vào ví', icon: 'plusCircle', color: c.success, background: '#E8F5E9' },
  withdrawal: { title: 'Yêu cầu rút tiền', icon: 'withdraw', color: c.destination, background: '#FFF3E4' },
};

export function EarningsTransactionRow({ transaction }: { transaction: WalletTransaction }) {
  const kind = kinds[transaction.kind];
  return <View style={s.row}>
    <View style={[s.icon, { backgroundColor: kind.background }]}><DriverIcon name={kind.icon} size={25} color={kind.color} /></View>
    <View style={s.details}>
      <Text style={s.title}>{kind.title}</Text>
      <Text style={s.subtitle}>
        <Text translate={false}>{transaction.reference ? `${transaction.reference} · ${transaction.time}` : transaction.time}</Text>
        {transaction.kind === 'deposit' && ' · PayOS'}
        {transaction.pending && <Text style={s.pending}> · Đang xử lý</Text>}
      </Text>
    </View>
    <Text style={[s.amount, transaction.amount > 0 ? s.credit : s.debit, transaction.pending && s.pendingAmount]}>
      {transaction.amount > 0 ? '+' : '−'}{formatTripMoney(Math.abs(transaction.amount))}
    </Text>
  </View>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingVertical: 10, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  icon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, gap: 3 },
  title: { color: c.ink, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  subtitle: { color: driverAuthColors.muted, fontSize: 11, lineHeight: 16 },
  pending: { color: c.cancelled },
  amount: { flexShrink: 1, textAlign: 'right', fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  credit: { color: c.success },
  debit: { color: '#D70015' },
  pendingAmount: { color: c.secondary },
});
