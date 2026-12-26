import { Pressable, Text, View } from '@/components/localized';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';
import { useDriverIncome } from '@/hooks/use-driver-income';
import { useDriverSessionStats } from '@/hooks/use-driver-session-stats';
import { formatWalletMoney } from '@/services/driver-wallet';
import { useDriverDispatch } from '@/stores/driver-dispatch';
import { activeTripId } from '@/utils/active-trip-navigation';

import { DriverIcon } from './driver-icon';
import { ActiveTripShortcut } from './active-trip-shortcut';
import { TripSearchDots } from './trip-search-dots';

export function IncomeSheet({ online }: { online: boolean }) {
  const { onlineTime, completedTrips } = useDriverSessionStats();
  const income = useDriverIncome();
  const { trip } = useDriverDispatch();
  const hasActiveTrip = activeTripId(trip) !== null;
  return (
    <View style={styles.sheet}>
      <View style={styles.handle} />
      {hasActiveTrip ? <ActiveTripShortcut /> : <View accessibilityLiveRegion="polite" style={styles.search}>
        {online ? <TripSearchDots /> : <DriverIcon name="power" size={26} color={c.secondary} />}
        <Text style={styles.searchText}>{online ? 'Đang tìm chuyến phù hợp' : 'Bạn đang ngoại tuyến'}</Text>
      </View>}
      <View style={styles.earningsRow}>
        <View style={styles.incomeCopy}>
          <Text style={styles.label}>Thu nhập hôm nay</Text>
          <Text translate={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.amount}>{formatWalletMoney(income.amount ?? '0')}</Text>
          {income.error && <Pressable accessibilityRole="button" onPress={income.refresh}><Text style={styles.label}>Thử lại</Text></Pressable>}
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/earnings')} style={({ pressed }) => [styles.details, pressed && styles.pressed]}>
          <Text style={styles.detailsText}>Xem chi tiết</Text><DriverIcon name="arrow" size={16} color={c.primary} />
        </Pressable>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}><DriverIcon name="car" size={24} /><View style={styles.statCopy}><Text style={styles.statValue}>{completedTrips} chuyến</Text><Text style={styles.statLabel}>Hoàn thành</Text></View></View>
        <View style={styles.divider} />
        <View style={styles.stat}><DriverIcon name="clock" size={24} /><View style={styles.statCopy}><Text style={styles.statValue}>{onlineTime}</Text><Text style={styles.statLabel}>Trực tuyến</Text></View></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { marginTop: -20, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: c.surface, paddingHorizontal: 24, paddingBottom: 16, boxShadow: '0 -4px 20px #26374A08' },
  handle: { width: 42, height: 4, borderRadius: 2, backgroundColor: '#E2E5EA', alignSelf: 'center', marginTop: 10, marginBottom: 6 },
  search: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomColor: c.border, borderBottomWidth: 1, paddingBottom: 4 },
  searchText: { color: c.ink, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  earningsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, gap: 8 },
  incomeCopy: { flexShrink: 1, gap: 2 },
  label: { fontSize: 13, color: c.secondary },
  amount: { fontSize: 28, lineHeight: 34, color: c.primary, fontWeight: '800', letterSpacing: -0.6 },
  details: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  detailsText: { fontSize: 12, color: c.primary, fontWeight: '600' },
  stats: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12, flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'center' },
  statCopy: { flexShrink: 1, gap: 3 },
  statValue: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'], color: c.ink },
  statLabel: { fontSize: 12, color: c.secondary },
  divider: { height: 32, width: 1, backgroundColor: c.border, marginHorizontal: 12 },
  pressed: { opacity: 0.65 },
});
