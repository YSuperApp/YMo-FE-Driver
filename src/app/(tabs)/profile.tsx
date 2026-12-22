import { Image, ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NotificationDialog } from '@/components/driver/notification-dialog';
import { SettingsMenuRow } from '@/components/driver/settings-menu-row';
import { SignOutDialog } from '@/components/driver/sign-out-dialog';
import { LanguagePicker } from '@/components/driver/language-picker';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import { useDriverProfile } from '@/hooks/use-driver-profile';
import { driverImageSource } from '@/services/driver-profile';
import { useDriverAuth } from '@/stores/driver-auth';
import { useLanguage } from '@/stores/language';

export default function SettingsScreen() {
  const { session, signOut } = useDriverAuth();
  const { language } = useLanguage();
  const { data, error, loading, refresh } = useDriverProfile();
  const [message, setMessage] = useState('');
  const [languageOpen, setLanguageOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const avatar = useMemo(() => driverImageSource(process.env.EXPO_PUBLIC_API_URL ?? '', session?.accessToken ?? '', data?.profile.avatarUrl), [session?.accessToken, data?.profile.avatarUrl]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const approved = data?.profile.status === 3;
  const status = data ? ['Hồ sơ nháp', 'Hồ sơ đang chờ duyệt', 'Hồ sơ cần bổ sung', 'Tài xế YMo', 'Hồ sơ bị từ chối', 'Tài khoản tạm khóa'][data.profile.status] ?? 'Tài xế YMo' : 'Tài xế YMo';
  function openDetails(section: 'account' | 'documents' | 'vehicle') {
    router.push({ pathname: '/account-details', params: { section } });
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
    <View style={s.content}>
      <View style={s.header}>
        <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand} />
        <Text accessibilityRole="header" style={s.title}>Cài đặt</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <Pressable accessibilityRole="button" accessibilityLabel="Xem thông tin tài khoản" onPress={() => openDetails('account')} style={({ pressed }) => [s.identity, pressed && s.pressed]}>
          <Image source={avatar ?? require('@/assets/images/driver-avatar.svg')} cachePolicy="memory" contentFit="cover" accessibilityLabel="Ảnh đại diện tài xế" style={s.avatar} />
          <View style={s.identityText}>
            <Text translate={!data?.profile.fullName} style={s.name}>{data?.profile.fullName || (loading ? 'Đang tải hồ sơ…' : 'Tài xế YMo')}</Text>
            <View style={s.status}>
              {approved && <Image source={require('@/assets/images/driver-icons/verified.svg')} style={s.verified} accessibilityLabel="Hồ sơ đã duyệt" />}
              <Text style={s.statusText}>{status}</Text>
            </View>
          </View>
        </Pressable>
        {!!error && <View style={s.errorBox}>
          <Text accessibilityRole="alert" style={s.error}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={refresh} disabled={loading} style={s.retry}>
            {loading ? <ActivityIndicator color={c.primary} /> : <Text style={s.retryText}>Thử lại</Text>}
          </Pressable>
        </View>}
        <View style={s.section}>
          <Text accessibilityRole="header" style={s.sectionTitle}>Tài khoản</Text>
          <SettingsMenuRow label="Thông tin tài khoản" icon="user" onPress={() => openDetails('account')} />
          <SettingsMenuRow label="Hồ sơ tài xế" icon="idCard" onPress={() => openDetails('documents')} />
          <SettingsMenuRow label="Phương tiện của tôi" icon="car" onPress={() => openDetails('vehicle')} />
          <SettingsMenuRow label="Tài khoản ngân hàng" icon="bank" onPress={() => setMessage('Tính năng quản lý tài khoản ngân hàng chưa được kết nối.')} />
        </View>
        <View style={s.section}>
          <Text accessibilityRole="header" style={s.sectionTitle}>Cài đặt ứng dụng</Text>
          <SettingsMenuRow label="Ngôn ngữ" icon="language" value={language === 'vi' ? 'Tiếng Việt' : 'English'} onPress={() => { setMessage(''); setLanguageOpen(true); }} />
          <SettingsMenuRow label="Tùy chọn nhận chuyến" icon="sliders" onPress={() => router.push('/trip-preferences')} />
          <SettingsMenuRow label="Bảo mật tài khoản" icon="lock" onPress={() => setMessage('Các tùy chọn quản lý bảo mật tài khoản chưa được kết nối.')} />
        </View>
        <View style={s.section}>
          <Text accessibilityRole="header" style={s.sectionTitle}>Hỗ trợ</Text>
          <SettingsMenuRow label="Trung tâm hỗ trợ" icon="headset" onPress={() => setMessage('Bạn cần hỗ trợ về tài khoản, hồ sơ hoặc chuyến đi? Hãy liên hệ bộ phận hỗ trợ tài xế YMo.')} />
          <SettingsMenuRow label="Chính sách và điều khoản" icon="document" onPress={() => setMessage('Nội dung chính sách và điều khoản chưa được cập nhật. Bạn có thể xem hợp đồng hợp tác đã đăng ký trong mục Hồ sơ tài xế.')} />
        </View>
        <View style={s.signOut}><SettingsMenuRow label="Đăng xuất" icon="logOut" danger onPress={() => setSignOutOpen(true)} /></View>
      </ScrollView>
    </View>
    <NotificationDialog visible={!!message} message={message || undefined} onClose={() => setMessage('')} />
    {languageOpen && <LanguagePicker onClose={() => setLanguageOpen(false)} />}
    {signOutOpen && <SignOutDialog onCancel={() => setSignOutOpen(false)} onConfirm={() => { setSignOutOpen(false); signOut(); }} />}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.surface },
  content: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: { minHeight: 64, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  brand: { width: 104, height: 52 },
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 20 },
  title: { flexShrink: 1, textAlign: 'right', color: '#101432', fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 14 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.offline },
  identityText: { flex: 1, gap: 6 },
  name: { color: '#101432', fontSize: 17, lineHeight: 23, fontWeight: '800' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  verified: { width: 17, height: 17 },
  statusText: { flexShrink: 1, fontSize: 13, lineHeight: 19, color: driverAuthColors.muted },
  section: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 10, marginBottom: 10 },
  sectionTitle: { color: '#101432', fontSize: 17, lineHeight: 24, fontWeight: '800', marginBottom: 2 },
  signOut: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 },
  errorBox: { padding: 12, borderRadius: 10, backgroundColor: '#FFF3F3', marginBottom: 12 },
  error: { color: driverAuthColors.error, fontSize: 13, lineHeight: 20 },
  retry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  retryText: { color: c.primary, fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.65 },
});
