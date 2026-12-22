import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DriverIcon, type DriverIconName } from '@/components/driver/driver-icon';
import { driverColors } from '@/constants/driver-theme';
import { DriverNotificationsProvider } from '@/stores/driver-notifications';
import { useLanguage } from '@/stores/language';

const tabs: { name: string; title: string; icon: DriverIconName }[] = [
  { name: 'index', title: 'Trang chủ', icon: 'home' },
  { name: 'trips', title: 'Chuyến đi', icon: 'car' },
  { name: 'earnings', title: 'Thu nhập', icon: 'wallet' },
  { name: 'profile', title: 'Cài đặt', icon: 'settings' },
];

export default function DriverTabs() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  return (
    <DriverNotificationsProvider><Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: driverColors.primary,
      tabBarInactiveTintColor: driverColors.secondary,
      tabBarStyle: { height: 68 + insets.bottom, paddingBottom: Math.max(8, insets.bottom), backgroundColor: driverColors.surface, borderTopColor: driverColors.border, elevation: 0 },
      tabBarItemStyle: { minHeight: 48 },
      tabBarLabelPosition: 'below-icon',
      tabBarIconStyle: { width: 24, height: 24 },
      tabBarLabelStyle: { fontSize: 11, lineHeight: 16, flexShrink: 0, fontWeight: '600', marginTop: 2 },
      sceneStyle: { backgroundColor: driverColors.surface },
    }}>
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen key={name} name={name} options={{
          title: t(title),
          tabBarIcon: ({ color, focused }) => <DriverIcon name={icon} size={22} color={typeof color === 'string' ? color : driverColors.secondary} filled={icon === 'home' && focused} />,
        }} />
      ))}
      <Tabs.Screen name="notifications" options={{ title: t('Thông báo'), href: null }} />
    </Tabs></DriverNotificationsProvider>
  );
}
