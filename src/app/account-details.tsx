import { router, useLocalSearchParams } from 'expo-router';

import { AccountInformationScreen } from '@/components/driver/account-information-screen';
import { DriverDocumentsScreen } from '@/components/driver/driver-documents-screen';
import { VehicleInformationScreen } from '@/components/driver/vehicle-information-screen';
import { useDriverProfile } from '@/hooks/use-driver-profile';

export default function AccountDetailsScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const { data, error, loading, refresh } = useDriverProfile();
  const onBack = () => router.back();
  if (section === 'documents') return <DriverDocumentsScreen data={data} loading={loading} error={error} onRefresh={refresh} onBack={onBack} />;
  if (section === 'vehicle') return <VehicleInformationScreen data={data} loading={loading} error={error} onRefresh={refresh} onBack={onBack} />;
  return <AccountInformationScreen profile={data?.profile} loading={loading} error={error} onRefresh={refresh} onBack={onBack} />;
}
