import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActivityIndicator, Image, Pressable, Text, View } from '@/components/localized';
import { driverColors as c } from '@/constants/driver-theme';
import type { DriverBank } from '@/services/driver-bank';

import { DriverIcon } from './driver-icon';

type Props = {data: DriverBank | null; loading: boolean; error: string; onRefresh: () => void; onBack: () => void; onSupport: () => void};

export function BankAccountScreen({data, loading, error, onRefresh, onBack, onSupport}: Props) {
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.container}>
      <View style={s.header}>
        <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand}/>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại cài đặt" onPress={onBack} style={({pressed}) => [s.back, pressed && s.pressed]}>
          <View style={s.backArrow}><DriverIcon name="arrow" size={17} color={c.primary}/></View><Text style={s.backText}>Quay lại</Text>
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]}/> }>
        <Text accessibilityRole="header" style={s.title}>Tài khoản ngân hàng</Text>
        <Text style={s.subtitle}>Thông tin nhận tiền do YMo cập nhật từ hồ sơ đăng ký của bạn.</Text>

        {loading ? <View style={s.state}>
          <ActivityIndicator color={c.primary}/><Text style={s.stateText}>Đang tải thông tin ngân hàng…</Text>
        </View> : error ? <View style={s.state}>
          <DriverIcon name="bank" size={32} color={c.secondary}/>
          <Text accessibilityRole="alert" style={s.error}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={onRefresh} style={({pressed}) => [s.button, pressed && s.pressed]}>
            <Text style={s.buttonText}>Thử lại</Text>
          </Pressable>
        </View> : data ? <>
          <View style={s.card}>
            <View style={s.bankHeading}>
              <View style={s.bankIcon}><DriverIcon name="bank" size={30} color={c.primary}/></View>
              <View style={s.bankIdentity}>
                <Text style={s.label}>Ngân hàng</Text>
                <Text translate={false} selectable style={s.bankName}>{data.bankName}</Text>
              </View>
            </View>
            <BankRow label="Mã ngân hàng" value={data.bankCode}/>
            <BankRow label="Chủ tài khoản" value={data.accountHolderName}/>
            <BankRow label="Số tài khoản" value={data.accountNumber} prominent/>
          </View>
          <View style={s.note}>
            <DriverIcon name="lock" size={18} color={c.secondary}/>
            <Text style={s.noteText}>Thông tin này chỉ được xem. Nếu cần thay đổi, vui lòng liên hệ hỗ trợ YMo.</Text>
          </View>
        </> : <View style={s.state}>
          <View style={s.emptyIcon}><DriverIcon name="bank" size={36} color={c.primary}/></View>
          <Text style={s.emptyTitle}>Chưa có thông tin ngân hàng</Text>
          <Text style={s.stateText}>Vui lòng liên hệ hỗ trợ để kiểm tra thông tin ngân hàng đã cung cấp khi đăng ký.</Text>
        </View>}

        {!loading && !error && <Pressable accessibilityRole="button" onPress={onSupport} style={({pressed}) => [s.support, pressed && s.pressed]}>
          <DriverIcon name="headset" size={21} color={c.primary}/><Text style={s.supportText}>Liên hệ hỗ trợ</Text>
          <DriverIcon name="arrow" size={15} color={c.primary}/>
        </Pressable>}
      </ScrollView>
    </View>
  </SafeAreaView>;
}

function BankRow({label, value, prominent = false}: {label: string; value: string; prominent?: boolean}) {
  return <View style={s.row}><Text style={s.label}>{label}</Text>
    <Text translate={false} selectable style={[s.value, prominent && s.accountNumber]}>{value}</Text>
  </View>;
}

const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: c.background},
  container: {flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center'},
  header: {minHeight: 64, paddingHorizontal: 24, backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  brand: {width: 104, height: 52},
  back: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4},
  backArrow: {transform: [{rotate: '180deg'}]},
  backText: {color: c.primary, fontSize: 14, fontWeight: '600'},
  content: {padding: 20, paddingBottom: 28},
  title: {color: '#101432', fontSize: 26, fontWeight: '800', letterSpacing: -0.5},
  subtitle: {color: c.secondary, fontSize: 13, lineHeight: 21, marginTop: 8},
  card: {marginTop: 24, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 4, backgroundColor: c.surface,
    borderRadius: 18, borderWidth: 1, borderColor: c.border},
  bankHeading: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 20},
  bankIcon: {width: 52, height: 52, borderRadius: 14, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center'},
  bankIdentity: {flex: 1, gap: 4},
  bankName: {color: c.ink, fontSize: 17, fontWeight: '700', lineHeight: 24},
  row: {paddingVertical: 16, gap: 7, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border},
  label: {fontSize: 12, lineHeight: 18, color: c.secondary},
  value: {fontSize: 16, lineHeight: 24, fontWeight: '600', color: c.ink},
  accountNumber: {fontSize: 22, lineHeight: 30, letterSpacing: 1, color: c.primary},
  note: {flexDirection: 'row', gap: 8, marginTop: 16, alignItems: 'flex-start'},
  noteText: {flex: 1, fontSize: 12, lineHeight: 19, color: c.secondary},
  state: {marginTop: 24, paddingVertical: 32, paddingHorizontal: 16, alignItems: 'center', gap: 14},
  stateText: {color: c.secondary, fontSize: 14, lineHeight: 22, textAlign: 'center'},
  emptyIcon: {width: 76, height: 76, borderRadius: 22, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center'},
  emptyTitle: {fontSize: 18, fontWeight: '700', color: c.ink, textAlign: 'center'},
  error: {fontSize: 14, color: '#B42318', lineHeight: 22, textAlign: 'center'},
  button: {minHeight: 44, paddingHorizontal: 24, justifyContent: 'center', borderRadius: 10, backgroundColor: c.primary},
  buttonText: {color: c.surface, fontSize: 14, fontWeight: '600'},
  support: {marginTop: 24, minHeight: 48, paddingVertical: 10, gap: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center'},
  supportText: {color: c.primary, fontSize: 14, fontWeight: '600'},
  pressed: {opacity: 0.65},
});
