import { Image, ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { useMemo } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import { driverImageSource, type DriverOnboarding } from '@/services/driver-profile';
import { useDriverAuth } from '@/stores/driver-auth';
import { useDriverSession } from '@/stores/driver-session';

import { DriverIcon, type DriverIconName } from './driver-icon';

type Props = {
  profile?: DriverOnboarding['profile'];
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onBack: () => void;
};

const statuses = ['Hồ sơ nháp', 'Đang chờ duyệt', 'Cần bổ sung hồ sơ', 'Đang hoạt động', 'Hồ sơ bị từ chối', 'Tài khoản tạm khóa'];

function InfoRow({ label, value, icon, last = false, translateValue = false }: { label: string; value?: string | null; icon: DriverIconName; last?: boolean; translateValue?: boolean }) {
  return <View style={[s.infoRow, last && s.lastRow]}>
    <View style={s.infoIcon}><DriverIcon name={icon} size={21} color={c.primary} /></View>
    <View style={s.infoText}><Text style={s.label}>{label}</Text><Text translate={translateValue || !value} selectable style={s.value}>{value || 'Chưa cập nhật'}</Text></View>
  </View>;
}

export function AccountInformationScreen({ profile, loading, error, onRefresh, onBack }: Props) {
  const { session } = useDriverAuth();
  const { current } = useDriverSession();
  const avatar = useMemo(() => driverImageSource(process.env.EXPO_PUBLIC_API_URL ?? '', session?.accessToken ?? '', profile?.avatarUrl), [session?.accessToken, profile?.avatarUrl]);
  const online = current === undefined ? profile?.isOnline ?? false : current?.isOnline ?? false;
  const approved = profile?.status === 3;
  const birthday = profile?.dateOfBirth ? new Date(profile.dateOfBirth) : null;
  const formattedBirthday = birthday && Number.isFinite(birthday.getTime()) ? birthday.toLocaleDateString('vi-VN') : null;
  const rated = !!profile && profile.ratingCount > 0 && Number.isFinite(profile.averageRating);

  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.container}>
      <View style={s.header}>
        <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand} />
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại cài đặt" onPress={onBack} style={({ pressed }) => [s.back, pressed && s.pressed]}>
          <View style={s.backArrow}><DriverIcon name="arrow" size={17} color={c.primary} /></View><Text style={s.backText}>Quay lại</Text>
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={loading && !!profile} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} />}>
        <Text accessibilityRole="header" style={s.title}>Thông tin tài khoản</Text>
        <Text style={s.subtitle}>Hồ sơ cá nhân của bạn tại YMo.</Text>
        {!!error && <View style={s.errorBox}><DriverIcon name="shield" color={driverAuthColors.error} size={20} /><Text accessibilityRole="alert" style={s.error}>{error}</Text></View>}
        {loading && !profile && <View style={s.loading}><ActivityIndicator color={c.primary} /><Text style={s.subtitle}>Đang tải thông tin tài khoản…</Text></View>}
        {profile && <>
          <View style={s.identity}>
            <View style={s.avatarRing}>
              <Image source={avatar ?? require('@/assets/images/driver-avatar.svg')} cachePolicy="memory" contentFit="cover" accessibilityLabel="Ảnh đại diện tài xế" style={s.avatar} />
              {approved && <View style={s.verified}><Image source={require('@/assets/images/driver-icons/verified.svg')} style={s.verifiedImage} accessibilityLabel="Hồ sơ đã duyệt" /></View>}
            </View>
            <Text translate={!profile.fullName} style={s.name}>{profile.fullName || 'Chưa cập nhật tên'}</Text>
            <Text style={s.role}>Tài xế YMo</Text>
            <View style={[s.badge, !approved && s.pendingBadge]}><Text style={[s.badgeText, !approved && s.pendingBadgeText]}>{statuses[profile.status] ?? 'Chưa xác định trạng thái'}</Text></View>
            <View style={s.summary}>
              <View style={s.summaryItem}>
                <Text style={s.summaryLabel}>Nhận chuyến</Text>
                <View style={s.summaryValue}><View style={[s.dot, online && s.onlineDot]} /><Text style={s.summaryText}>{online ? 'Đang bật' : 'Đang tắt'}</Text></View>
              </View>
              <View style={s.summaryDivider} />
              <View style={s.summaryItem}>
                <Text style={s.summaryLabel}>Đánh giá</Text>
                <View style={s.summaryValue}><DriverIcon name="star" size={17} color="#F2A51A" /><Text style={s.summaryText}>{rated ? `${profile.averageRating.toFixed(1).replace('.', ',')} / 5` : '5 / 5'}</Text></View>
                <Text style={s.ratingCount}>{rated ? `${profile.ratingCount} lượt đánh giá` : 'Chưa có lượt đánh giá'}</Text>
              </View>
            </View>
          </View>
          <Text accessibilityRole="header" style={s.sectionTitle}>Thông tin cá nhân</Text>
          <View style={s.infoCard}>
            <InfoRow label="Họ và tên" value={profile.fullName} icon="user" />
            <InfoRow label="Ngày sinh" value={formattedBirthday} icon="calendar" />
            <InfoRow label="Giới tính" value={['Chưa cập nhật', 'Nam', 'Nữ', 'Khác'][profile.gender]} icon="idCard" translateValue />
            <InfoRow label="Khu vực hoạt động" value={profile.operatingArea} icon="pin" last />
          </View>
          <View style={s.note}><DriverIcon name="shield" size={18} color={c.secondary} /><Text style={s.noteText}>Thông tin được hiển thị theo hồ sơ bạn đã đăng ký.</Text></View>
          {profile.avatarUrl?.includes('/demo/') && <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://unsplash.com/license')} style={s.attribution}><Text style={s.attributionText}>Giấy phép ảnh minh họa · Unsplash</Text></Pressable>}
        </>}
        {!profile && !loading && !error && <View style={s.loading}><DriverIcon name="user" size={40} color={c.primary} /><Text style={s.subtitle}>Chưa có thông tin tài khoản.</Text></View>}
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
  identity: { marginTop: 20, backgroundColor: c.surface, borderRadius: 20, paddingTop: 24, paddingHorizontal: 20, alignItems: 'center', borderWidth: 1, borderColor: c.border },
  avatarRing: { padding: 4, borderWidth: 1.5, borderColor: '#C8DFFF', borderRadius: 56 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: c.offline },
  verified: { position: 'absolute', bottom: 0, right: 0, padding: 3, borderRadius: 18, backgroundColor: c.surface },
  verifiedImage: { width: 24, height: 24 },
  name: { color: '#101432', fontSize: 21, lineHeight: 29, fontWeight: '800', textAlign: 'center', marginTop: 12 },
  role: { color: driverAuthColors.muted, fontSize: 13, marginTop: 4 },
  badge: { borderRadius: 20, backgroundColor: '#E8F5EE', paddingHorizontal: 12, paddingVertical: 6, marginTop: 12 },
  badgeText: { color: c.success, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  pendingBadge: { backgroundColor: c.primarySoft },
  pendingBadgeText: { color: c.primary },
  summary: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', marginTop: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: c.border },
  summaryItem: { flex: 1, alignItems: 'center', gap: 6 },
  summaryLabel: { color: c.secondary, fontSize: 12 },
  summaryValue: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' },
  summaryText: { color: c.ink, fontSize: 14, fontWeight: '700' },
  summaryDivider: { height: 32, width: 1, backgroundColor: c.border },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.secondary },
  onlineDot: { backgroundColor: c.success },
  ratingCount: { color: c.secondary, fontSize: 10 },
  sectionTitle: { color: '#101432', fontSize: 16, fontWeight: '700', marginTop: 24, marginBottom: 12 },
  infoCard: { borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, paddingHorizontal: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  lastRow: { borderBottomWidth: 0 },
  infoIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F6FF' },
  infoText: { flex: 1, gap: 4 },
  label: { fontSize: 12, lineHeight: 18, color: c.secondary },
  value: { fontSize: 14, lineHeight: 21, fontWeight: '600', color: c.ink },
  note: { flexDirection: 'row', gap: 8, marginTop: 14, paddingHorizontal: 4, alignItems: 'flex-start' },
  noteText: { flex: 1, color: c.secondary, fontSize: 11, lineHeight: 17 },
  loading: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  errorBox: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 12, backgroundColor: '#FFF0F0', marginTop: 16 },
  error: { flex: 1, color: driverAuthColors.error, fontSize: 13, lineHeight: 20 },
  attribution: { minHeight: 44, justifyContent: 'center' },
  attributionText: { color: c.secondary, fontSize: 11, textAlign: 'center' },
  pressed: { opacity: 0.65 },
});
