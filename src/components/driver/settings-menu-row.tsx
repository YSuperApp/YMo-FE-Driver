import { Pressable, Text, View } from '@/components/localized';
import { StyleSheet } from 'react-native';

import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';

import { DriverIcon, type DriverIconName } from './driver-icon';

export function SettingsMenuRow({ label, icon, onPress, danger = false, value }: {
  label: string; icon: DriverIconName; onPress: () => void; danger?: boolean; value?: string;
}) {
  const color = danger ? driverAuthColors.error : c.primary;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, pressed && s.pressed]}>
    <View style={[s.icon, danger && s.dangerIcon]}><DriverIcon name={icon} size={23} color={color} /></View>
    <Text style={[s.label, danger && s.dangerText]}>{label}</Text>
    {!!value && <Text translate={false} style={s.value}>{value}</Text>}
    <DriverIcon name="arrow" size={15} color={c.secondary} />
  </Pressable>;
}

const s = StyleSheet.create({
  row: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  icon: { width: 36, height: 36, borderRadius: 9, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, color: '#12172F', fontSize: 14, lineHeight: 20, fontWeight: '700' },
  value: { color: c.secondary, fontSize: 12, maxWidth: '35%' },
  dangerIcon: { backgroundColor: '#FDEBEC' },
  dangerText: { color: driverAuthColors.error },
  pressed: { opacity: 0.6 },
});
