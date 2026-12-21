import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { driverColors } from '@/constants/driver-theme';

export function DetailScreen({ title, subtitle, children, note = 'Dữ liệu minh họa' }: { title: string; subtitle: string; children: ReactNode; note?: string }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>YMo <Text style={styles.driver}>Driver</Text></Text>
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
  brand: { color: driverColors.primary, fontWeight: '800', fontSize: 24, marginBottom: 24 },
  driver: { fontSize: 13, fontWeight: '500', color: driverColors.ink },
  title: { fontSize: 28, fontWeight: '800', color: driverColors.ink },
  subtitle: { color: driverColors.secondary, fontSize: 14, lineHeight: 22 },
  body: { gap: 16, marginTop: 16 },
  note: { color: driverColors.secondary, fontSize: 12, textAlign: 'center', marginTop: 16 },
});
