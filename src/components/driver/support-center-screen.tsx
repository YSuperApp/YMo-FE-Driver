import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Image, Pressable, Text, TextInput, View } from '@/components/localized';
import { driverSupportMessages, searchSupportTopics } from '@/constants/driver-support';
import { driverColors as c } from '@/constants/driver-theme';
import { useLanguage } from '@/stores/language';

import { DriverIcon } from './driver-icon';
import { NotificationDialog } from './notification-dialog';
import { SettingsMenuRow } from './settings-menu-row';

export function SupportCenterScreen({onBack}: {onBack: () => void}) {
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const {t} = useLanguage();
  const topics = searchSupportTopics(query, t);
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.header}>
      <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand}/>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại cài đặt" onPress={onBack}
        style={({pressed}) => [s.back, pressed && s.pressed]}>
        <View style={s.backArrow}><DriverIcon name="arrow" size={17} color={c.primary}/></View>
        <Text style={s.backText}>Quay lại</Text>
      </Pressable>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
      <Text accessibilityRole="header" style={s.heading}>Bạn cần hỗ trợ gì?</Text>
      <View style={s.search}>
        <DriverIcon name="search" size={20} color={c.secondary}/>
        <TextInput value={query} onChangeText={setQuery} placeholder="Tìm kiếm vấn đề hỗ trợ" placeholderTextColor="#727782"
          accessibilityLabel="Tìm kiếm vấn đề hỗ trợ" autoCorrect={false} returnKeyType="search" style={s.searchInput}/>
        {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Xóa tìm kiếm" onPress={() => setQuery('')} style={s.clear}>
          <DriverIcon name="close" size={16} color={c.secondary}/>
        </Pressable>}
      </View>

      <View style={s.contact}>
        <View style={s.contactIntro}>
          <View style={s.contactText}>
            <Text style={s.contactTitle}>Liên hệ hỗ trợ</Text>
            <Text style={s.contactSubtitle}>Kết nối với đội ngũ YMo</Text>
          </View>
          <Image source={require('@/assets/images/driver-support/headset.svg')} contentFit="contain" accessible={false} style={s.illustration}/>
        </View>
        <View style={s.contactActions}>
          <Pressable accessibilityRole="button" onPress={() => setMessage(driverSupportMessages.chat)}
            style={({pressed}) => [s.contactButton, s.chatButton, pressed && s.pressed]}>
            <DriverIcon name="chat" size={21} color={c.surface}/><Text style={s.chatLabel}>Nhắn tin</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setMessage(driverSupportMessages.call)}
            style={({pressed}) => [s.contactButton, s.callButton, pressed && s.pressed]}>
            <DriverIcon name="call" size={21} color={blue}/><Text style={s.callLabel}>Gọi hỗ trợ</Text>
          </Pressable>
        </View>
      </View>

      <Pressable accessibilityRole="button" onPress={() => setMessage(driverSupportMessages.emergency)}
        style={({pressed}) => [s.emergency, pressed && s.pressed]}>
        <View style={s.emergencyIcon}><Image source={require('@/assets/images/driver-support/emergency-shield.svg')}
          contentFit="contain" accessible={false} style={s.shieldImage}/></View>
        <View style={s.rowText}>
          <Text style={s.rowTitle}>Hỗ trợ khẩn cấp</Text>
          <Text style={s.rowSubtitle}>Sự cố an toàn trong chuyến đi</Text>
        </View>
        <DriverIcon name="arrow" size={17} color={c.secondary}/>
      </Pressable>

      <View style={s.topics}>
        <Text accessibilityRole="header" style={s.heading}>Chủ đề hỗ trợ</Text>
        <View style={s.topicList}>
          {topics.map(topic => <SettingsMenuRow key={topic.id} label={topic.label} icon={topic.icon}
            onPress={() => setMessage(`${t(topic.label)}\n\n${t(driverSupportMessages.topic)}`)}/>)}
          {topics.length === 0 && <View style={s.empty}>
            <DriverIcon name="search" size={25} color={c.secondary}/>
            <Text style={s.emptyTitle}>Không tìm thấy chủ đề phù hợp</Text>
            <Text style={s.emptyText}>Thử từ khóa khác hoặc liên hệ đội ngũ YMo.</Text>
          </View>}
        </View>
      </View>

      <Pressable accessibilityRole="button" onPress={() => setMessage(driverSupportMessages.requests)}
        style={({pressed}) => [s.requests, pressed && s.pressed]}>
        <View style={s.ticketIcon}><DriverIcon name="history" size={26} color={blue}/></View>
        <View style={s.rowText}>
          <Text style={s.rowTitle}>Yêu cầu hỗ trợ của tôi</Text>
          <Text style={s.rowSubtitle}>Theo dõi tiến độ xử lý</Text>
        </View>
        <DriverIcon name="arrow" size={17} color={c.secondary}/>
      </Pressable>
    </ScrollView>
    <NotificationDialog visible={!!message} message={message} onClose={() => setMessage('')}/>
  </SafeAreaView>;
}

const blue = '#0047FF';
const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: c.surface},
  header: {minHeight: 64, width: '100%', maxWidth: 560, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    paddingHorizontal: 24, backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border},
  brand: {width: 104, height: 52},
  back: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4},
  backArrow: {transform: [{rotate: '180deg'}]},
  backText: {color: c.primary, fontSize: 14, fontWeight: '600'},
  content: {width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24},
  heading: {fontSize: 20, lineHeight: 27, fontWeight: '800', color: '#151924'},
  search: {minHeight: 44, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 13, paddingRight: 4,
    borderWidth: 1, borderColor: '#E3E4E8', borderRadius: 9, backgroundColor: '#FAFAFB'},
  searchInput: {flex: 1, minWidth: 0, minHeight: 44, paddingVertical: 8, paddingHorizontal: 0, fontSize: 14, color: c.ink},
  clear: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  contact: {marginTop: 16, padding: 12, borderRadius: 12, backgroundColor: '#E5F1FF', overflow: 'hidden'},
  contactIntro: {minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12},
  contactText: {flex: 1, paddingLeft: 3, gap: 4},
  contactTitle: {fontSize: 20, lineHeight: 27, fontWeight: '800', color: '#151924'},
  contactSubtitle: {fontSize: 13, lineHeight: 19, color: '#59616C'},
  illustration: {width: 96, height: 80},
  contactActions: {flexDirection: 'row', gap: 8},
  contactButton: {flex: 1, minHeight: 44, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7},
  chatButton: {backgroundColor: blue},
  callButton: {backgroundColor: c.surface, borderColor: blue, borderWidth: 1},
  chatLabel: {fontSize: 14, fontWeight: '700', color: c.surface, flexShrink: 1},
  callLabel: {fontSize: 14, fontWeight: '700', color: blue, flexShrink: 1},
  emergency: {minHeight: 66, marginTop: 16, borderRadius: 10, backgroundColor: '#FFF0E2', paddingVertical: 10, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 12},
  emergencyIcon: {width: 36, alignItems: 'center'},
  shieldImage: {width: 30, height: 34},
  rowText: {flex: 1, gap: 3},
  rowTitle: {fontSize: 15, lineHeight: 21, fontWeight: '700', color: '#151924'},
  rowSubtitle: {fontSize: 12, lineHeight: 18, color: '#727782'},
  topics: {marginTop: 20},
  topicList: {marginTop: 8},
  requests: {minHeight: 74, marginTop: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14},
  ticketIcon: {width: 42, height: 42, borderRadius: 9, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center'},
  empty: {paddingVertical: 24, alignItems: 'center', gap: 8},
  emptyTitle: {fontSize: 14, fontWeight: '600', color: c.ink, textAlign: 'center'},
  emptyText: {fontSize: 13, lineHeight: 20, color: c.secondary, textAlign: 'center'},
  pressed: {opacity: 0.65},
});
