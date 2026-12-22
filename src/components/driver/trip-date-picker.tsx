import { Pressable, Text, View } from '@/components/localized';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';
import { buildCalendarDays, shiftCalendarMonth } from '@/utils/trips';

import { DriverIcon } from './driver-icon';

type Props = {
  accessibilityLabel?: string;
  selectedDate: string | null;
  today: string;
  onSelect: (date: string | null) => void;
  onClose: () => void;
};

const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function TripDatePicker({ selectedDate, today, onSelect, onClose, accessibilityLabel = 'Chọn ngày chuyến đi' }: Props) {
  const [month, setMonth] = useState((selectedDate ?? today).slice(0, 7));
  const closeRef = useRef<ComponentRef<typeof View>>(null);
  const [year, monthNumber] = month.split('-').map(Number);
  const days = buildCalendarDays(month);
  const weeks = Array.from({ length: days.length / 7 }, (_, index) => days.slice(index * 7, index * 7 + 7));

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} onShow={() => closeRef.current?.focus()}>
      <View style={styles.backdrop}>
        <Pressable accessible={false} focusable={false} onPress={onClose} style={StyleSheet.absoluteFill} />
        <View role="dialog" aria-modal accessibilityLabel={accessibilityLabel} accessibilityViewIsModal style={styles.dialog}>
          <ScrollView bounces={false} style={styles.scroll} contentContainerStyle={styles.content}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.title}>Chọn ngày</Text>
              <Pressable ref={closeRef} accessibilityRole="button" accessibilityLabel="Đóng lịch" onPress={onClose} style={styles.iconButton}><DriverIcon name="close" size={21} /></Pressable>
            </View>
            <View style={styles.monthRow}>
              <Pressable accessibilityRole="button" accessibilityLabel="Tháng trước" onPress={() => setMonth(value => shiftCalendarMonth(value, -1))} style={styles.iconButton}><View style={styles.previous}><DriverIcon name="arrow" size={18} color={c.primary} /></View></Pressable>
              <Text accessibilityLiveRegion="polite" style={styles.month}>Tháng {monthNumber}, {year}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Tháng sau" onPress={() => setMonth(value => shiftCalendarMonth(value, 1))} style={styles.iconButton}><DriverIcon name="arrow" size={18} color={c.primary} /></Pressable>
            </View>
            <View style={styles.grid}>
              <View style={styles.week}>{weekdays.map(day => <Text key={day} style={styles.weekday}>{day}</Text>)}</View>
              {weeks.map((week, weekIndex) => <View key={weekIndex} style={styles.week}>{week.map((date, index) => (
                <View key={date ?? `blank-${index}`} style={styles.cell}>
                  {date && <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Ngày ${date.split('-').reverse().join('/')}`}
                    accessibilityState={{ selected: date === selectedDate }}
                    onPress={() => onSelect(date)}
                    style={({ pressed }) => [styles.day, date === today && styles.today, date === selectedDate && styles.selectedDay, pressed && styles.pressed]}>
                    <Text style={[styles.dayText, date === today && styles.todayText, date === selectedDate && styles.selectedText]}>{Number(date.slice(-2))}</Text>
                  </Pressable>}
                </View>
              ))}</View>)}
            </View>
            <Pressable accessibilityRole="button" onPress={() => onSelect(null)} style={styles.clear}><Text style={styles.clearText}>Xem tất cả ngày</Text></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#101C3D66', alignItems: 'center', justifyContent: 'center', padding: 16 },
  dialog: { width: '100%', maxWidth: 380, maxHeight: '90%', borderRadius: 24, backgroundColor: c.surface, overflow: 'hidden' },
  scroll: { flexGrow: 0 },
  content: { padding: 20 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 21, fontWeight: '700', color: c.ink },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 8 },
  month: { fontSize: 16, fontWeight: '700', color: c.ink },
  previous: { transform: [{ rotate: '180deg' }] },
  grid: { width: '100%' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', color: c.secondary, fontSize: 12, fontWeight: '600', paddingVertical: 8 },
  cell: { flex: 1, minWidth: 0, height: 42, alignItems: 'center', justifyContent: 'center' },
  day: { width: '100%', maxWidth: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: 'transparent' },
  today: { borderColor: c.primary },
  selectedDay: { backgroundColor: c.primary, borderColor: c.primary },
  dayText: { color: c.ink, fontSize: 14 },
  todayText: { color: c.primary, fontWeight: '700' },
  selectedText: { color: c.surface },
  pressed: { opacity: 0.6 },
  clear: { minHeight: 46, marginTop: 16, borderTopWidth: 1, borderTopColor: c.border, alignItems: 'center', justifyContent: 'center', paddingTop: 8 },
  clearText: { color: c.primary, fontSize: 14, fontWeight: '600' },
});
