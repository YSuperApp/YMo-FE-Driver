import { Image, Pressable, Text, View } from '@/components/localized';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import { formatWalletMoney } from '@/services/driver-wallet';

import { DriverIcon } from './driver-icon';

export function EarningsBalanceCard({ available, pendingWithdrawal }: { available: string | null; pendingWithdrawal: string | null }) {
  const [hidden, setHidden] = useState(false);
  return <View style={s.card}>
    <View style={s.balanceRow}>
      <View style={s.balanceInfo}>
        <View style={s.labelRow}>
          <Text style={s.label}>Số dư khả dụng</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'Hiện số dư' : 'Ẩn số dư'} onPress={() => setHidden(value => !value)} style={s.visibility}>
            <DriverIcon name={hidden ? 'eyeOff' : 'eye'} size={20} color={c.surface} />
          </Pressable>
        </View>
        <Text translate={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={s.balance}>{hidden ? '••••••••' : formatWalletMoney(available)}</Text>
      </View>
      <Image source={require('@/assets/images/ymo-driver-logo.png')} tintColor={c.cyan} contentFit="contain" style={s.watermark} accessible={false} />
    </View>
    <View style={s.pending}>
      <DriverIcon name="withdraw" size={20} color={c.surface} />
      <Text style={s.pendingLabel}>Đang yêu cầu rút</Text>
      <View style={s.divider} />
      <Text translate={false} numberOfLines={1} adjustsFontSizeToFit style={s.pendingAmount}>{hidden ? '••••••' : formatWalletMoney(pendingWithdrawal)}</Text>
    </View>
  </View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: driverAuthColors.primary, borderRadius: 12, paddingHorizontal: 18, paddingTop: 12, overflow: 'hidden' },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 12 },
  balanceInfo: { flex: 1, minWidth: 0 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  label: { color: c.surface, fontSize: 14, fontWeight: '600' },
  visibility: { width: 40, height: 32, alignItems: 'center', justifyContent: 'center' },
  balance: { color: c.surface, fontSize: 38, lineHeight: 48, fontWeight: '800', letterSpacing: -1 },
  watermark: { width: 64, height: 64, opacity: 0.9 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#FFFFFF45' },
  pendingLabel: { flex: 1, color: c.surface, fontSize: 12, fontWeight: '600' },
  divider: { width: 1, height: 20, backgroundColor: '#FFFFFF60' },
  pendingAmount: { maxWidth: '40%', color: c.surface, fontSize: 18, fontWeight: '700' },
});
