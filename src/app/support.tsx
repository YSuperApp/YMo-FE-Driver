import { router } from 'expo-router';

import { SupportCenterScreen } from '@/components/driver/support-center-screen';

export default function SupportPage() {
  return <SupportCenterScreen onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}/>;
}
