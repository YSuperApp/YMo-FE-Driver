import { Image, ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import type { DriverOnboarding } from '@/services/driver-profile';

import { DriverIcon, type DriverIconName } from './driver-icon';

type Props = { data: DriverOnboarding | null; loading: boolean; error: string; onRefresh: () => void; onBack: () => void };
type StatusTone = 'muted' | 'pending' | 'success' | 'error';
const statuses: readonly { label: string; tone: StatusTone }[] = [
  { label: 'Hồ sơ nháp', tone: 'muted' }, { label: 'Chờ duyệt', tone: 'pending' },
  { label: 'Đã duyệt', tone: 'success' }, { label: 'Cần bổ sung', tone: 'pending' },
  { label: 'Bị từ chối', tone: 'error' }, { label: 'Tạm khóa', tone: 'error' },
];

function VehicleInfoRow({ label, value, icon, last = false, translateValue = false }: { label: string; value?: string | null; icon: DriverIconName; last?: boolean; translateValue?: boolean }) {
  return <View style={[s.infoRow, last && s.lastRow]}>
    <View style={s.infoIcon}><DriverIcon name={icon} size={21} color={c.primary} /></View>
    <View style={s.field}><Text style={s.label}>{label}</Text><Text translate={translateValue || !value} selectable style={s.value}>{value || 'Chưa cập nhật'}</Text></View>
  </View>;
}

export function VehicleInformationScreen({ data, loading, error, onRefresh, onBack }: Props) {
  const vehicle = data?.vehicle;
  const type = vehicle?.vehicleType === 1 ? 'Xe máy' : vehicle?.vehicleType === 2 ? 'Ô tô' : 'Chưa cập nhật';
  const icon: DriverIconName = vehicle?.vehicleType === 1 ? 'bike' : 'car';
  const status = statuses[vehicle?.status ?? -1] ?? { label: 'Chưa xác định', tone: 'muted' };

  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.container}>
      <View style={s.header}>
        <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand} />
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại cài đặt" onPress={onBack} style={({ pressed }) => [s.back, pressed && s.pressed]}>
          <View style={s.backArrow}><DriverIcon name="arrow" size={17} color={c.primary} /></View><Text style={s.backText}>Quay lại</Text>
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} />}>
        <Text accessibilityRole="header" style={s.title}>Phương tiện của tôi</Text>
        <Text style={s.subtitle}>Thông tin xe bạn đã đăng ký với YMo.</Text>
        {!!error && <View style={s.errorBox}><DriverIcon name="shield" size={20} color={driverAuthColors.error} /><Text accessibilityRole="alert" style={s.errorText}>{error}</Text></View>}
        {loading && !data && <View style={s.empty}><ActivityIndicator color={c.primary} /><Text style={s.subtitle}>Đang tải thông tin phương tiện…</Text></View>}
        {vehicle && <>
          <View style={s.vehicleCard}>
            <View style={s.vehicleHeading}>
              <View style={s.vehicleIcon}><DriverIcon name={icon} size={31} color={c.primary} /></View>
              <View style={s.vehicleName}><Text translate={!vehicle.brand} style={s.name}>{vehicle.brand || type}</Text><Text style={s.type}>{type} · Phương tiện đăng ký</Text></View>
              <View style={[s.badge, s[`${status.tone}Background`]]}><Text style={[s.badgeText, s[status.tone]]}>{status.label}</Text></View>
            </View>
            <View style={s.plateFrame}>
              <View style={s.plateRivetLeft} /><View style={s.plateRivetRight} />
              <Text style={s.plateLabel}>BIỂN SỐ XE</Text>
              <Text translate={!vehicle.licensePlate} selectable style={s.plate}>{vehicle.licensePlate || 'Chưa cập nhật'}</Text>
            </View>
            <View style={s.registered}><DriverIcon name="shield" size={16} color={c.secondary} /><Text style={s.registeredText}>Phương tiện trong hồ sơ tài xế của bạn</Text></View>
          </View>
          <Text accessibilityRole="header" style={s.sectionTitle}>Thông tin phương tiện</Text>
          <View style={s.infoCard}>
            <VehicleInfoRow label="Loại phương tiện" value={type} icon={icon} translateValue />
            <VehicleInfoRow label="Hãng xe" value={vehicle.brand} icon="car" />
            <VehicleInfoRow label="Màu sơn" value={vehicle.color} icon="palette" translateValue />
            <VehicleInfoRow label="Số chỗ ngồi" value={vehicle.seatCount ? `${vehicle.seatCount} chỗ` : null} icon="user" last translateValue />
          </View>
          <View style={s.note}><DriverIcon name="document" size={18} color={c.secondary} /><Text style={s.noteText}>Thông tin được hiển thị theo hồ sơ phương tiện đã đăng ký.</Text></View>
          {data.profile.avatarUrl?.includes('/demo/') && <Text style={s.demoNote}>Phương tiện minh họa của tài khoản kiểm thử.</Text>}
        </>}
        {!vehicle && !loading && !error && <View style={s.empty}>
          <View style={s.emptyIcon}><DriverIcon name="car" size={40} color={c.primary} /></View>
          <Text style={s.emptyTitle}>Chưa có phương tiện</Text>
          <Text style={s.emptyText}>Thông tin xe sẽ hiển thị sau khi bạn đăng ký phương tiện.</Text>
        </View>}
      </ScrollView>
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  container: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: { minHeight: 64, paddingHorizontal: 24, backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brand: { width: 104, height: 52 },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
  backArrow: { transform: [{ rotate: '180deg' }] },
  backText: { color: c.primary, fontSize: 14, fontWeight: '600' },
  content: { padding: 20, paddingBottom: 28 },
  title: { color: '#101432', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: driverAuthColors.muted, fontSize: 13, lineHeight: 21, marginTop: 6 },
  vehicleCard: { marginTop: 20, padding: 18, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  vehicleHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  vehicleIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
  vehicleName: { flex: 1, gap: 4 },
  name: { color: '#101432', fontSize: 19, lineHeight: 26, fontWeight: '800' },
  type: { color: c.secondary, fontSize: 11, lineHeight: 17 },
  badge: { maxWidth: '30%', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7 },
  badgeText: { fontSize: 11, lineHeight: 16, fontWeight: '600', textAlign: 'center' },
  success: { color: c.success },
  successBackground: { backgroundColor: '#E8F5EE' },
  pending: { color: c.cancelled },
  pendingBackground: { backgroundColor: '#FFF3E6' },
  error: { color: driverAuthColors.error },
  errorBackground: { backgroundColor: '#FDEDEC' },
  muted: { color: driverAuthColors.muted },
  mutedBackground: { backgroundColor: c.offline },
  plateFrame: { marginTop: 20, paddingHorizontal: 16, paddingVertical: 15, borderWidth: 1.5, borderColor: '#D4DDEB', borderRadius: 10, alignItems: 'center', backgroundColor: '#FBFDFF', gap: 8 },
  plateLabel: { color: c.secondary, fontSize: 10, fontWeight: '600', letterSpacing: 1.8 },
  plate: { color: '#17233E', fontSize: 27, lineHeight: 37, fontWeight: '800', letterSpacing: 1.5, textAlign: 'center' },
  plateRivetLeft: { position: 'absolute', top: 12, left: 12, width: 4, height: 4, borderRadius: 2, backgroundColor: '#BCC9DD' },
  plateRivetRight: { position: 'absolute', top: 12, right: 12, width: 4, height: 4, borderRadius: 2, backgroundColor: '#BCC9DD' },
  registered: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14 },
  registeredText: { flexShrink: 1, color: c.secondary, fontSize: 10, lineHeight: 16 },
  sectionTitle: { color: '#101432', fontSize: 16, fontWeight: '700', marginTop: 24, marginBottom: 12 },
  infoCard: { borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, paddingHorizontal: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  lastRow: { borderBottomWidth: 0 },
  infoIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F6FF' },
  field: { flex: 1, gap: 4 },
  label: { color: c.secondary, fontSize: 12, lineHeight: 18 },
  value: { color: c.ink, fontSize: 14, lineHeight: 21, fontWeight: '600' },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 4, marginTop: 14 },
  noteText: { flex: 1, color: c.secondary, fontSize: 11, lineHeight: 17 },
  demoNote: { color: c.secondary, fontSize: 11, lineHeight: 17, marginTop: 10, textAlign: 'center' },
  errorBox: { marginTop: 16, padding: 14, flexDirection: 'row', gap: 10, borderRadius: 12, backgroundColor: '#FFF0F0' },
  errorText: { flex: 1, color: driverAuthColors.error, fontSize: 13, lineHeight: 20 },
  empty: { paddingVertical: 48, alignItems: 'center', gap: 12 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: c.ink, fontSize: 18, fontWeight: '700' },
  emptyText: { color: c.secondary, fontSize: 13, lineHeight: 21, textAlign: 'center', maxWidth: 260 },
  pressed: { opacity: 0.65 },
});
