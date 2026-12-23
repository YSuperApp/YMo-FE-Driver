import { router } from 'expo-router';

import { BankAccountScreen } from '@/components/driver/bank-account-screen';
import { useDriverBank } from '@/hooks/use-driver-bank';

export default function BankAccountPage() {
  const bank = useDriverBank();
  return <BankAccountScreen {...bank} onRefresh={bank.refresh}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}
    onSupport={() => router.push('/support')}/>;
}
