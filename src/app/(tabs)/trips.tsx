import { Pressable, Text, View } from '@/components/localized';
import { useMemo, useState } from 'react';
import { ActivityIndicator, SectionList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DriverIcon } from '@/components/driver/driver-icon';
import { TripDatePicker } from '@/components/driver/trip-date-picker';
import { TripListItem } from '@/components/driver/trip-list-item';
import { TripStatusFilter } from '@/components/driver/trip-status-filter';
import { driverColors as c } from '@/constants/driver-theme';
import { useDriverTripHistory } from '@/hooks/use-driver-trip-history';
import type { DriverTrip, TripFilter, TripSection } from '@/types/trip';
import { getTripDayLabel, getTripSections } from '@/utils/trips';

export default function TripsScreen() {
  const [filter, setFilter] = useState<TripFilter>('all');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [collapsedDays, setCollapsedDays] = useState<Set<string>>(() => new Set());
  const history = useDriverTripHistory(filter, selectedDate);
  const groups = useMemo(() => getTripSections(history.items, 'all'), [history.items]);
  const sections = groups.map(group => ({ ...group, count: group.data.length, data: collapsedDays.has(group.date) ? [] : group.data }));

  function changeFilter(value: TripFilter) {
    setFilter(value);
    setCollapsedDays(new Set());
  }

  function selectDate(date: string | null) {
    setSelectedDate(date);
    setCollapsedDays(new Set());
    setCalendarOpen(false);
  }

  function toggleDay(date: string) {
    setCollapsedDays(current => {
      const next = new Set(current);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  }

  function clearFilters() {
    changeFilter('all');
    selectDate(null);
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headingRow}>
            <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>Chuyến đi</Text>
            <View style={styles.headerActions}>
              <TripStatusFilter value={filter} onChange={changeFilter} />
              <Pressable accessibilityRole="button" accessibilityLabel="Chọn ngày xem chuyến đi" aria-expanded={calendarOpen} accessibilityState={{ expanded: calendarOpen }} onPress={() => setCalendarOpen(true)} hitSlop={4} style={({ pressed }) => [styles.calendarButton, selectedDate && styles.calendarActive, pressed && styles.pressed]}>
                <DriverIcon name="calendar" size={24} color={c.primary} />
              </Pressable>
            </View>
          </View>
        </View>
        {selectedDate && <View style={styles.dateFilter}>
          <DriverIcon name="calendar" size={15} color={c.primary} />
          <Text style={styles.dateText}>Ngày {selectedDate.split('-').reverse().join('/')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Bỏ lọc ngày" onPress={() => selectDate(null)} style={styles.clearDate}><DriverIcon name="close" size={16} color={c.primary} /></Pressable>
        </View>}
        <SectionList<DriverTrip, TripSection & { count: number }>
          key={`${filter}:${selectedDate ?? 'all'}`}
          sections={sections}
          keyExtractor={item => item.id}
          style={styles.list}
          contentContainerStyle={[styles.listContent, groups.length === 0 && styles.emptyList]}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled
          onEndReached={history.loadMore}
          onEndReachedThreshold={0.3}
          onRefresh={history.refresh}
          refreshing={history.loading}
          ListHeaderComponent={history.error && groups.length > 0 ? <View style={styles.feedback}>
            <Text style={styles.emptyDescription}>{history.error}</Text>
            <Pressable accessibilityRole="button" onPress={history.refresh} style={styles.resetButton}><Text style={styles.resetText}>Thử lại</Text></Pressable>
          </View> : undefined}
          renderSectionHeader={({ section }) => (
            <Pressable accessibilityRole="button" accessibilityLabel={`${getTripDayLabel(section.date, history.today)}, ${section.count} chuyến`} aria-expanded={!collapsedDays.has(section.date)} accessibilityState={{ expanded: !collapsedDays.has(section.date) }} onPress={() => toggleDay(section.date)} style={styles.dayHeader}>
              <View style={styles.dayTitleRow}>
                <Text style={styles.dayTitle}>{getTripDayLabel(section.date, history.today)}</Text>
                <View style={{ transform: [{ rotate: collapsedDays.has(section.date) ? '0deg' : '90deg' }] }}><DriverIcon name="arrow" size={13} /></View>
              </View>
              <Text style={styles.dayCount}>{section.count} chuyến</Text>
            </Pressable>
          )}
          renderItem={({ item }) => <TripListItem trip={item} />}
          ListEmptyComponent={history.loading ? <View style={styles.feedback}><ActivityIndicator color={c.primary} /><Text style={styles.emptyDescription}>Đang tải chuyến đi...</Text></View>
            : history.error ? <View style={styles.empty}>
              <Text style={styles.emptyDescription}>{history.error}</Text>
              <Pressable accessibilityRole="button" onPress={history.refresh} style={styles.resetButton}><Text style={styles.resetText}>Thử lại</Text></Pressable>
            </View> : groups.length === 0 ? <View style={styles.empty}>
            <View style={styles.emptyIcon}><DriverIcon name="car" size={36} color={c.primary} /></View>
            <Text style={styles.emptyTitle}>Chưa có chuyến đi</Text>
            <Text style={styles.emptyDescription}>Không có chuyến đi phù hợp với bộ lọc đã chọn.</Text>
            <Pressable accessibilityRole="button" onPress={clearFilters} style={styles.resetButton}><Text style={styles.resetText}>Xem tất cả chuyến đi</Text></Pressable>
          </View> : undefined}
          ListFooterComponent={history.loadingMore ? <View style={styles.feedback}><ActivityIndicator color={c.primary} /><Text style={styles.emptyDescription}>Đang tải thêm chuyến đi...</Text></View>
            : history.loadMoreError ? <View style={styles.feedback}>
              <Text style={styles.emptyDescription}>{history.loadMoreError}</Text>
              <Pressable accessibilityRole="button" onPress={history.retryLoadMore} style={styles.resetButton}><Text style={styles.resetText}>Thử lại</Text></Pressable>
            </View> : undefined}
        />
      </View>
      {calendarOpen && <TripDatePicker selectedDate={selectedDate} today={history.today} onSelect={selectDate} onClose={() => setCalendarOpen(false)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#EEF5FF' },
  content: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', backgroundColor: c.surface },
  header: { backgroundColor: '#EEF5FF', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14 },
  headingRow: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flexShrink: 1, color: '#12172F', fontSize: 28, lineHeight: 36, fontWeight: '800', letterSpacing: -0.6 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  calendarButton: { width: 40, height: 36, borderWidth: 1.3, borderColor: c.primary, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  calendarActive: { backgroundColor: '#D9EAFF' },
  pressed: { opacity: 0.65 },
  dateFilter: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, gap: 7, minHeight: 40, borderBottomWidth: 1, borderBottomColor: c.border },
  dateText: { flex: 1, fontSize: 12, color: c.primary, fontWeight: '600' },
  clearDate: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  list: { flex: 1 },
  listContent: { paddingBottom: 20 },
  feedback: { alignItems: 'center', paddingHorizontal: 24, paddingVertical: 20, gap: 10 },
  dayHeader: { minHeight: 34, paddingHorizontal: 16, paddingVertical: 7, backgroundColor: c.section, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  dayTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dayTitle: { color: '#171C32', fontSize: 14, fontWeight: '700' },
  dayCount: { fontSize: 12, color: '#687184' },
  emptyList: { flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 56, gap: 12 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyTitle: { fontSize: 19, fontWeight: '700', color: c.ink },
  emptyDescription: { fontSize: 14, lineHeight: 22, textAlign: 'center', color: '#687184', maxWidth: 260 },
  resetButton: { minHeight: 44, paddingHorizontal: 20, marginTop: 6, backgroundColor: c.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  resetText: { color: c.surface, fontSize: 14, fontWeight: '600' },
});
