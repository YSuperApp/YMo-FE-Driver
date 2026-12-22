import { router } from 'expo-router';

import { TripPreferencesScreen } from '@/components/driver/trip-preferences-screen';
import { useTripPreferences } from '@/hooks/use-trip-preferences';

export default function TripPreferencesPage() {
  const preferences = useTripPreferences();
  return <TripPreferencesScreen {...preferences} onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}
    onRefresh={preferences.refresh} onCloseMessage={preferences.closeMessage} onChange={preferences.change} />;
}
