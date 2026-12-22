import { Image, Pressable, Text, View } from '@/components/localized';
import type { ReactNode } from 'react';

import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { driverColors } from '@/constants/driver-theme';
import { DriverIcon } from './driver-icon';

export function DetailScreen({ title, subtitle, children, note = 'Dữ liệu minh họa', onBack }: { title: string; subtitle: string; children: ReactNode; note?: string; onBack?: () => void }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={styles.brand} />
          {onBack && <Pressable accessibilityRole="button" accessibilityLabel="Quay lại cài đặt" onPress={onBack} style={styles.back}>
            <View style={styles.backArrow}><DriverIcon name="arrow" size={18} color={driverColors.primary} /></View><Text style={styles.backText}>Quay lại</Text>
          </Pressable>}
        </View>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.body}>{children}</View>
        {!!note && <Text style={styles.note}>{note}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

export const detailStyles = StyleSheet.create({
  card: { padding: 24, backgroundColor: driverColors.surface, borderRadius: 20, borderWidth: 1, borderColor: driverColors.border, gap: 16 },
  label: { fontSize: 14, color: driverColors.secondary, lineHeight: 22 },
  value: { fontSize: 32, fontWeight: '800', color: driverColors.primary },
  heading: { fontSize: 18, fontWeight: '700', color: driverColors.ink },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: driverColors.background },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 24, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  brand: { width: 104, height: 52 },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
  backArrow: { transform: [{ rotate: '180deg' }] },
  backText: { color: driverColors.primary, fontSize: 14, fontWeight: '600' },
  title: { fontSize: 28, fontWeight: '800', color: driverColors.ink },
  subtitle: { color: driverColors.secondary, fontSize: 14, lineHeight: 22 },
  body: { gap: 16, marginTop: 16 },
  note: { color: driverColors.secondary, fontSize: 12, textAlign: 'center', marginTop: 16 },
});
