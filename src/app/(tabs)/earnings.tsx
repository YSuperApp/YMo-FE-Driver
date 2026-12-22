import { Image, Pressable, Text, View } from '@/components/localized';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DriverIcon } from '@/components/driver/driver-icon';
import { EarningsBalanceCard } from '@/components/driver/earnings-balance-card';
import { EarningsTransactionRow } from '@/components/driver/earnings-transaction-row';
import { NotificationDialog } from '@/components/driver/notification-dialog';
import { TripDatePicker } from '@/components/driver/trip-date-picker';
import { demoWallet, demoWalletTransactions } from '@/constants/demo-earnings';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';

const filters = [{ value: 'all', label: 'Tất cả' }, { value: 'in', label: 'Tiền vào' }, { value: 'out', label: 'Tiền ra' }] as const;
type Filter = typeof filters[number]['value'];

export default function EarningsScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [message, setMessage] = useState('');
  const transactions = demoWalletTransactions.filter(item => (!selectedDate || item.date === selectedDate)
    && (filter === 'all' || (filter === 'in' ? item.amount > 0 : item.amount < 0)));
  const days = [...new Set(transactions.map(item => item.date))];

  function dayLabel(date: string) {
    const label = date === demoWallet.today ? 'Hôm nay, ' : date === '2026-12-21' ? 'Hôm qua, ' : '';
    return `${label}${date.split('-').reverse().join('/')}`;
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
    <View style={s.content}>
      <View style={s.header}>
        <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand} />
        <Text accessibilityRole="header" style={s.title}>Thu nhập</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <EarningsBalanceCard available={demoWallet.available} pendingWithdrawal={demoWallet.pendingWithdrawal} />
        <View style={s.actions}>
          <Pressable accessibilityRole="button" onPress={() => setMessage('Tính năng nạp tiền chưa được kết nối. Số dư hiện tại là dữ liệu minh họa.')} style={({ pressed }) => [s.action, s.deposit, pressed && s.pressed]}>
            <DriverIcon name="plusCircle" size={20} color={c.surface} /><Text style={[s.depositText, s.actionText]}>Nạp tiền</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setMessage('Tính năng rút tiền chưa được kết nối. Chưa có yêu cầu rút tiền nào được tạo.')} style={({ pressed }) => [s.action, s.withdraw, pressed && s.pressed]}>
            <DriverIcon name="withdraw" size={20} color={c.primary} /><Text style={[s.withdrawText, s.actionText]}>Rút tiền</Text>
          </Pressable>
        </View>
        <View style={s.historyHeader}>
          <Text accessibilityRole="header" style={s.heading}>Lịch sử giao dịch</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Chọn ngày xem giao dịch" accessibilityState={{ expanded: calendarOpen }} onPress={() => setCalendarOpen(true)} style={[s.calendar, selectedDate && s.calendarActive]}>
            <DriverIcon name="calendar" size={24} color={c.primary} />
          </Pressable>
        </View>
        <View accessibilityRole="tablist" style={s.tabs}>
          {filters.map(item => <Pressable key={item.value} accessibilityRole="tab" accessibilityState={{ selected: item.value === filter }} onPress={() => setFilter(item.value)} style={s.tab}>
            <Text style={[s.tabText, item.value === filter && s.selectedText]}>{item.label}</Text>
            {item.value === filter && <View style={s.indicator} />}
          </Pressable>)}
        </View>
        {selectedDate && <View style={s.dateFilter}>
          <Text style={s.dateText}>Ngày {selectedDate.split('-').reverse().join('/')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Bỏ lọc ngày giao dịch" onPress={() => setSelectedDate(null)} style={s.clearDate}><DriverIcon name="close" size={17} color={c.primary} /></Pressable>
        </View>}
        {days.map(date => <View key={date}>
          <View style={s.dayHeader}><Text accessibilityRole="header" style={s.dayText}>{dayLabel(date)}</Text></View>
          {transactions.filter(item => item.date === date).map(item => <EarningsTransactionRow key={item.id} transaction={item} />)}
        </View>)}
        {days.length === 0 && <View style={s.empty}>
          <DriverIcon name="wallet" size={36} color={c.primary} />
          <Text style={s.emptyTitle}>Chưa có giao dịch</Text>
          <Text style={s.emptyText}>Không có giao dịch phù hợp với bộ lọc đã chọn.</Text>
          <Pressable accessibilityRole="button" onPress={() => { setSelectedDate(null); setFilter('all'); }} style={s.reset}><Text style={s.withdrawText}>Xem tất cả giao dịch</Text></Pressable>
        </View>}
        <Text style={s.previewNote}>Số dư và giao dịch là dữ liệu minh họa.</Text>
      </ScrollView>
    </View>
    {calendarOpen && <TripDatePicker selectedDate={selectedDate} today={demoWallet.today} accessibilityLabel="Chọn ngày giao dịch"
      onSelect={date => { setSelectedDate(date); setCalendarOpen(false); }} onClose={() => setCalendarOpen(false)} />}
    <NotificationDialog visible={!!message} message={message} onClose={() => setMessage('')} />
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.surface },
  content: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: { minHeight: 64, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  brand: { width: 104, height: 52 },
  scroll: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 24 },
  title: { flexShrink: 1, textAlign: 'right', fontSize: 25, fontWeight: '800', color: '#101432', letterSpacing: -0.5 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  action: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, borderWidth: 1.3 },
  actionText: { fontSize: 14 },
  deposit: { backgroundColor: driverAuthColors.primary, borderColor: driverAuthColors.primary },
  withdraw: { backgroundColor: c.surface, borderColor: c.primary },
  depositText: { color: c.surface, fontSize: 16, fontWeight: '700' },
  withdrawText: { color: c.primary, fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.7 },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  heading: { color: '#101432', fontSize: 18, fontWeight: '800' },
  calendar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  calendarActive: { backgroundColor: c.primarySoft },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#D9E3FB', marginBottom: 4 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  tabText: { color: driverAuthColors.muted, fontSize: 13 },
  selectedText: { color: c.primary, fontWeight: '700' },
  indicator: { position: 'absolute', left: 8, right: 8, bottom: -1, height: 3, borderRadius: 2, backgroundColor: c.primary },
  dateFilter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 12, marginTop: 8, borderRadius: 8, backgroundColor: c.primarySoft },
  dateText: { color: c.primary, fontSize: 12, fontWeight: '600' },
  clearDate: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  dayHeader: { marginTop: 12, marginBottom: 2, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: '#EDF3FE' },
  dayText: { color: '#171D3B', fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 32, gap: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: c.ink },
  emptyText: { fontSize: 13, lineHeight: 20, textAlign: 'center', color: c.secondary },
  reset: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  previewNote: { color: c.secondary, textAlign: 'center', fontSize: 11, marginTop: 20 },
});
