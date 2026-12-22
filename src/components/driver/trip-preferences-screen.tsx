import { ScrollView, StyleSheet, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActivityIndicator, Image, Pressable, Text, View } from '@/components/localized';
import { driverColors as c } from '@/constants/driver-theme';
import type { TripPreferences } from '@/services/trip-preferences';
import { useLanguage } from '@/stores/language';

import { DriverIcon, type DriverIconName } from './driver-icon';
import { NotificationDialog } from './notification-dialog';

type Props = {
  data: TripPreferences | null; loading: boolean; saving: boolean; error: string; message: string;
  onBack: () => void; onRefresh: () => void; onCloseMessage: () => void;
  onChange: (key: keyof TripPreferences, value: boolean) => void;
};

export function TripPreferencesScreen({data, loading, saving, error, message, onBack, onRefresh, onCloseMessage, onChange}: Props) {
  const { t } = useLanguage();
  const row = (key: keyof TripPreferences, label: string, icon: DriverIconName, subtitle?: string) => <View style={[s.row, !subtitle && s.compactRow]} key={key}>
    <View style={s.icon}><DriverIcon name={icon} size={27} color={c.primary} /></View>
    <View style={s.copy}><Text style={s.label}>{label}</Text>{!!subtitle && <Text style={s.subtitle}>{subtitle}</Text>}</View>
    <Switch value={data?.[key] ?? false} disabled={!data || loading || saving || !!error} onValueChange={value => onChange(key, value)}
      accessibilityLabel={t(label)} accessibilityHint={subtitle ? t(subtitle) : undefined}
      trackColor={{false: '#C5C5C5', true: '#005BFF'}} thumbColor="#FFFFFF" ios_backgroundColor="#C5C5C5" />
  </View>;
  return <SafeAreaView style={s.safe} edges={['top', 'bottom', 'left', 'right']}>
    <View style={s.container}>
    <View style={s.header}>
      <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand} />
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Quay lại cài đặt" style={({ pressed }) => [s.back, pressed && s.pressed]}>
        <View style={s.arrow}><DriverIcon name="arrow" size={17} color={c.primary} /></View><Text style={s.backText}>Quay lại</Text>
      </Pressable>
    </View>
    <ScrollView contentContainerStyle={s.content}>
      {loading ? <View style={s.status}><ActivityIndicator color={c.primary}/><Text style={s.subtitle}>Đang tải tùy chọn…</Text></View> : <>
        <Text accessibilityRole="header" style={s.section}>Tùy chọn chuyến đi</Text>
        {row('acceptScheduledTrips', 'Nhận chuyến đặt trước', 'calendar', 'Nhận các chuyến được đặt theo lịch.')}
        {row('autoAcceptTrips', 'Tự động nhận chuyến', 'bolt', 'Tự động chấp nhận chuyến phù hợp khi online.')}
        <Text accessibilityRole="header" style={s.section}>Thanh toán</Text>
        {row('acceptCash', 'Tiền mặt', 'wallet')}
        {row('acceptOnlinePayment', 'Thanh toán trực tuyến', 'creditCard')}
        {saving && <View style={s.status} accessibilityLiveRegion="polite"><ActivityIndicator size="small" color={c.primary}/><Text style={s.subtitle}>Đang lưu…</Text></View>}
        {!!error && <View style={s.status}>
          <Text style={s.subtitle}>Chưa thể đồng bộ tùy chọn. Vui lòng thử lại.</Text>
          <Pressable onPress={onRefresh} accessibilityRole="button" style={s.retry}><Text style={s.retryText}>Thử lại</Text></Pressable>
        </View>}
      </>}
    </ScrollView>
    </View>
    <NotificationDialog visible={!!message} message={message} onClose={onCloseMessage}/>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#FFFFFF'},
  container: {flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center'},
  header: {minHeight: 64, paddingHorizontal: 24, backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  brand: {width: 104, height: 52},
  back: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4}, arrow: {transform: [{rotate: '180deg'}]},
  backText: {color: c.primary, fontSize: 14, fontWeight: '600'}, pressed: {opacity: 0.65},
  content: {padding: 16, paddingBottom: 24}, section: {color: '#101033', fontSize: 19, fontWeight: '800', marginTop: 8, marginBottom: 4},
  row: {minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#DDE8FA'},
  compactRow: {minHeight: 55, paddingVertical: 6},
  icon: {height: 43, width: 43, borderRadius: 11, backgroundColor: '#E4F5FE', alignItems: 'center', justifyContent: 'center'},
  copy: {flex: 1}, label: {fontSize: 15, lineHeight: 21, fontWeight: '700', color: '#11112D'}, subtitle: {fontSize: 12, lineHeight: 17, color: '#596282', marginTop: 2},
  status: {paddingVertical: 24, alignItems: 'center', gap: 10}, retry: {paddingHorizontal: 24, paddingVertical: 12, backgroundColor: c.primarySoft, borderRadius: 10}, retryText: {color: c.primary, fontWeight: '700'},
});
