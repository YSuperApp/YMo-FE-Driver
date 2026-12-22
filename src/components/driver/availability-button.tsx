import { Pressable } from '@/components/localized';
import { StyleSheet } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';

import { DriverIcon } from './driver-icon';

export function AvailabilityButton({ online, onToggle, disabled = false }: { online: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="switch"
      aria-checked={online}
      accessibilityState={{ checked: online, disabled }}
      accessibilityLabel={online ? 'Ngừng hoạt động' : 'Bắt đầu hoạt động'}
      onPress={onToggle}
      disabled={disabled}
      style={({ pressed }) => [styles.button, !online && styles.offlineButton, pressed && styles.pressed]}>
      <DriverIcon name="power" size={22} color={c.surface} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { position: 'absolute', left: 16, bottom: 36, width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: c.surface, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 12px #27384A24' },
  offlineButton: { backgroundColor: c.secondary },
  pressed: { opacity: 0.7 },
});
