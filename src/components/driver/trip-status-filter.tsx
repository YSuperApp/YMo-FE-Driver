import { Pressable, Text, View } from '@/components/localized';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { driverColors as c } from '@/constants/driver-theme';
import type { TripFilter } from '@/types/trip';

import { DriverIcon } from './driver-icon';

const options: { value: TripFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'completed', label: 'Hoàn thành' },
  { value: 'cancelled', label: 'Đã hủy' },
];

export function TripStatusFilter({ value, onChange }: { value: TripFilter; onChange: (value: TripFilter) => void }) {
  const [open, setOpen] = useState(false);
  const selectedRef = useRef<ComponentRef<typeof View>>(null);
  const currentLabel = options.find(option => option.value === value)?.label;

  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Lọc chuyến đi: ${currentLabel}`}
        aria-expanded={open}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        hitSlop={4}
        style={({ pressed }) => [styles.button, value !== 'all' && styles.active, pressed && styles.pressed]}>
        <DriverIcon name="sort" size={23} color={c.primary} />
      </Pressable>
      <Modal transparent visible={open} animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)} onShow={() => selectedRef.current?.focus()}>
        <View style={styles.backdrop}>
          <Pressable accessible={false} focusable={false} style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <SafeAreaView edges={['top', 'left', 'right']} pointerEvents="box-none" style={styles.overlay}>
            <View pointerEvents="box-none" style={styles.anchor}>
              <View role="dialog" aria-modal accessibilityLabel="Lọc chuyến đi" accessibilityViewIsModal style={styles.menu}>
                <Text accessibilityRole="header" style={styles.heading}>Trạng thái chuyến đi</Text>
                <View accessibilityRole="radiogroup" accessibilityLabel="Trạng thái chuyến đi">
                  {options.map(option => {
                    const selected = value === option.value;
                    return <Pressable
                      key={option.value}
                      ref={selected ? selectedRef : undefined}
                      accessibilityRole="radio"
                      aria-checked={selected}
                      accessibilityState={{ checked: selected }}
                      onPress={() => { onChange(option.value); setOpen(false); }}
                      style={({ pressed }) => [styles.option, selected && styles.selectedOption, pressed && styles.pressed]}>
                      <Text style={[styles.label, selected && styles.selectedLabel]}>{option.label}</Text>
                      <View style={[styles.radio, selected && styles.selectedRadio]}>{selected && <View style={styles.radioDot} />}</View>
                    </Pressable>;
                  })}
                </View>
              </View>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { width: 40, height: 36, borderWidth: 1.3, borderColor: c.primary, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: '#D9EAFF' },
  pressed: { opacity: 0.65 },
  backdrop: { flex: 1, backgroundColor: '#111D3412' },
  overlay: { flex: 1 },
  anchor: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingTop: 66, paddingRight: 64, alignItems: 'flex-end' },
  menu: { width: 196, padding: 6, borderRadius: 16, borderWidth: 1, borderColor: '#E4EAF3', backgroundColor: c.surface, boxShadow: '0 6px 24px #12284A24' },
  heading: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6, color: '#687184', fontSize: 12, fontWeight: '600' },
  option: { minHeight: 46, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderRadius: 10 },
  selectedOption: { backgroundColor: c.primarySoft },
  label: { color: c.ink, fontSize: 14 },
  selectedLabel: { color: c.primary, fontWeight: '700' },
  radio: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: '#A4ADBC', alignItems: 'center', justifyContent: 'center' },
  selectedRadio: { borderColor: c.primary },
  radioDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.primary },
});
