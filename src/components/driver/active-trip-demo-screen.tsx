import {useState} from 'react';
import {Modal, ScrollView, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import {Image, Pressable, Text, View} from '@/components/localized';
import {driverAuthColors, driverColors as c} from '@/constants/driver-theme';

import {DriverIcon} from './driver-icon';
import {NotificationDialog} from './notification-dialog';

const stages = [
  {title: 'Đang đến điểm đón', distance: '1,2 km · 4 phút', action: 'Đã đến điểm đón'},
  {title: 'Đã đến điểm đón', distance: 'Đang chờ khách', action: 'Bắt đầu chuyến'},
  {title: 'Đang trong chuyến', distance: '8,5 km · 22 phút', action: 'Hoàn tất chuyến'},
  {title: 'Đã hoàn tất chuyến', distance: 'Cảm ơn bạn đã đồng hành', action: 'Xem lại bản demo'},
] as const;

// Isolated sample screen: no dispatch store, customer data or trip API mutations.
export function ActiveTripDemoScreen() {
  const [stage, setStage] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [cancelPrompt, setCancelPrompt] = useState(false);
  const [notice, setNotice] = useState('');
  const [centered, setCentered] = useState(false);
  const current = stages[stage];
  const destination = stage === 2;
  function advance() {
    setStage(value => (value + 1) % stages.length);
    setExpanded(false);
  }
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.screen}>
      <View style={s.map}>
        <Image source={require('@/assets/images/driver-demo/pickup-map.svg')} contentFit="fill"
          accessibilityLabel="Bản đồ minh họa đường đến điểm đón, không phải chỉ đường thực tế"
          style={[StyleSheet.absoluteFill, s.mapInset, centered && s.centeredMap]}/>
        <View style={s.driverMarker}>
          <View style={s.driverHalo}><DriverIcon name="bike" size={23} color={c.primary}/></View>
        </View>
        <View style={s.banner}>
          <View style={s.bannerBody}>
            <View style={s.statusRow}><View style={s.statusDot}/><Text style={s.statusTitle}>{current.title}</Text></View>
            <Text style={s.distance}>{current.distance}</Text>
          </View>
          <View style={s.bannerDivider}/>
          <Pressable accessibilityRole="button" accessibilityLabel="Chỉ đường, bản demo" onPress={() => setNotice('Đây là bản demo giao diện. Chỉ đường thực tế sẽ được nối sau khi duyệt thiết kế.')} style={({pressed}) => [s.navigation, pressed && s.pressed]}>
            <DriverIcon name="locate" size={17} color="#FFFFFF"/><Text style={s.navigationText}>Chỉ đường</Text>
          </Pressable>
        </View>
        <View style={s.demoBadge}><Text style={s.demoText}>Bản demo · Bản đồ minh họa</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Đưa bản đồ về vị trí tài xế, bản demo"
          onPress={() => setCentered(value => !value)} style={({pressed}) => [s.recenter, pressed && s.pressed]}>
          <DriverIcon name="locate" size={23} color={c.primary}/>
        </Pressable>
      </View>

      <View style={s.sheet}>
        <View style={s.handle}/>
        <ScrollView style={s.details} contentContainerStyle={s.detailsContent} showsVerticalScrollIndicator={false}>
          <View style={s.pickupRow}>
            <View style={s.pickupIcon}><DriverIcon name="pin" size={24} color={driverAuthColors.primary}/></View>
            <View style={s.pickupBody}>
              <Text style={s.label}>{destination ? 'Điểm đến' : 'Điểm đón'}</Text>
              <Text translate={false} style={s.place}>{destination ? 'Landmark 81' : 'Vincom Center Đồng Khởi'}</Text>
              <Text translate={false} style={s.address}>{destination ? '720A Điện Biên Phủ, Bình Thạnh' : '72 Lê Thánh Tôn, Quận 1'}</Text>
              {!destination && <View style={s.note}><DriverIcon name="document" size={14} color="#7C8391"/><Text style={s.noteText}>Đón tại cổng chính</Text></View>}
            </View>
          </View>

          <View style={s.passenger}>
            <Image source={require('@/assets/images/driver-demo/passenger.svg')} style={s.avatar} accessibilityLabel="Ảnh khách mẫu"/>
            <View style={s.passengerInfo}><Text translate={false} style={s.passengerName}>Nguyễn Minh Anh</Text><Text style={s.passengerMeta}>YMo Bike · Tiền mặt</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Nhắn tin cho khách, bản demo" onPress={() => setNotice('Tin nhắn với Nguyễn Minh Anh sẽ hiển thị tại đây. Đây là dữ liệu mẫu, chưa gửi tin nhắn.')} style={({pressed}) => [s.contact, pressed && s.pressed]}><DriverIcon name="chat" size={21} color={c.primary}/></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Gọi cho khách, bản demo" onPress={() => setNotice('Đây là nút gọi khách trong bản demo. Chưa thực hiện cuộc gọi.')} style={({pressed}) => [s.contact, pressed && s.pressed]}><DriverIcon name="call" size={20} color={c.primary}/></Pressable>
          </View>

          <Pressable accessibilityRole="button" accessibilityLabel="Xem thông tin điểm đến" accessibilityState={{expanded}} onPress={() => setExpanded(value => !value)} style={({pressed}) => [s.destination, pressed && s.pressed]}>
            <DriverIcon name="pin" size={24} color={c.destination}/>
            <View style={s.destinationBody}>
              <Text style={s.label}>Điểm đến</Text><Text translate={false} style={s.destinationName}>Landmark 81</Text>
              {expanded && <><Text translate={false} style={s.address}>720A Điện Biên Phủ, Bình Thạnh, TP. Hồ Chí Minh</Text><Text style={s.routeInfo}>8,5 km · khoảng 22 phút</Text></>}
            </View>
            <View style={{transform: [{rotate: expanded ? '-90deg' : '90deg'}]}}><DriverIcon name="arrow" size={19} color="#737C8C"/></View>
          </Pressable>
        </ScrollView>

        <Pressable accessibilityRole="button" onPress={advance} style={({pressed}) => [s.primary, pressed && s.pressed]}><Text style={s.primaryText}>{current.action}</Text></Pressable>
        <View style={s.footer}>
          <Pressable accessibilityRole="button" onPress={() => setNotice('Trung tâm hỗ trợ YMo sẽ được mở tại đây. Bạn đang xem bản demo.')} style={({pressed}) => [s.footerButton, pressed && s.pressed]}><DriverIcon name="headset" size={18} color="#7D8593"/><Text style={s.supportText}>Hỗ trợ</Text></Pressable>
          <View style={s.footerDivider}/>
          <Pressable accessibilityRole="button" disabled={stage >= 2} onPress={() => setCancelPrompt(true)} style={({pressed}) => [s.footerButton, (pressed || stage >= 2) && s.pressed]}><Text style={s.cancelText}>Hủy chuyến</Text></Pressable>
        </View>
      </View>
    </View>

    <NotificationDialog visible={!!notice} message={notice} onClose={() => setNotice('')}/>
    <Modal visible={cancelPrompt} transparent animationType="fade" onRequestClose={() => setCancelPrompt(false)}>
      <View style={s.backdrop}><View accessibilityViewIsModal role="dialog" aria-modal accessibilityLabel="Hủy chuyến demo?" style={s.dialog}>
        <Text accessibilityRole="header" style={s.dialogTitle}>Hủy chuyến demo?</Text>
        <Text style={s.dialogDescription}>Thao tác này chỉ mô phỏng, không ảnh hưởng chuyến thật.</Text>
        <Pressable accessibilityRole="button" onPress={() => setCancelPrompt(false)} style={s.primary}><Text style={s.primaryText}>Tiếp tục chuyến</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => {setCancelPrompt(false); setStage(0); setNotice('Đã hủy chuyến mẫu. Bản demo đã được đặt lại để bạn xem tiếp.');}} style={s.footerButton}><Text style={s.cancelText}>Hủy chuyến demo</Text></Pressable>
      </View></View>
    </Modal>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#F0F3F8'}, screen: {flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: '#FFFFFF', overflow: 'hidden'},
  map: {flex: 1, minHeight: 190, backgroundColor: '#E9EEF0', overflow: 'hidden'}, mapInset: {top: 20}, centeredMap: {transform: [{scale: 1.12}]},
  banner: {position: 'absolute', top: 12, left: 12, right: 12, padding: 10, borderRadius: 14, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 9, boxShadow: '0 3px 14px #23385C1A'},
  bannerBody: {flex: 1, gap: 2}, statusRow: {flexDirection: 'row', alignItems: 'center', gap: 7}, statusDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: c.primary},
  statusTitle: {fontSize: 12, lineHeight: 17, fontWeight: '800', color: '#17294A', flexShrink: 1}, distance: {fontSize: 15, lineHeight: 20, fontWeight: '800', color: '#17294A', marginLeft: 15},
  bannerDivider: {width: 1, height: 28, backgroundColor: '#E4E7EE'}, navigation: {minHeight: 40, paddingHorizontal: 10, borderRadius: 9, backgroundColor: driverAuthColors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5}, navigationText: {fontSize: 11, color: '#FFFFFF', fontWeight: '700'},
  driverMarker: {position: 'absolute', left: '16%', bottom: '21%', width: 52, height: 52, borderRadius: 26, backgroundColor: '#0878FF18', alignItems: 'center', justifyContent: 'center'},
  driverHalo: {width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#E8F4FF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px #24427030'},
  recenter: {position: 'absolute', right: 14, bottom: 32, width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px #24427025'},
  demoBadge: {position: 'absolute', left: 12, bottom: 31, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#FFFFFFE6'}, demoText: {fontSize: 9, fontWeight: '600', color: '#788291'},
  sheet: {maxHeight: '64%', flexShrink: 0, marginTop: -18, paddingHorizontal: 14, paddingTop: 9, borderTopLeftRadius: 23, borderTopRightRadius: 23, backgroundColor: '#FFFFFF', boxShadow: '0 -3px 18px #243D5B0D'},
  handle: {width: 35, height: 4, borderRadius: 2, backgroundColor: '#B8BEC8', alignSelf: 'center', marginBottom: 12},
  details: {flexGrow: 0, flexShrink: 1}, detailsContent: {gap: 10},
  pickupRow: {flexDirection: 'row', gap: 9}, pickupIcon: {paddingTop: 5}, pickupBody: {flex: 1},
  label: {fontSize: 11, lineHeight: 15, fontWeight: '500', color: '#828A97'}, place: {fontSize: 16, lineHeight: 22, fontWeight: '800', color: '#142747'},
  address: {fontSize: 12, lineHeight: 18, color: '#7B8391'}, note: {marginTop: 7, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: '#F0F1F4', borderRadius: 7, flexDirection: 'row', alignItems: 'center', gap: 6}, noteText: {fontSize: 11, lineHeight: 15, color: '#7A818D'},
  passenger: {borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#EBEEF3', paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8}, avatar: {width: 43, height: 43, borderRadius: 22}, passengerInfo: {flex: 1, gap: 3}, passengerName: {fontSize: 14, lineHeight: 19, fontWeight: '800', color: '#142747'}, passengerMeta: {fontSize: 11, color: '#858D9A'},
  contact: {width: 44, height: 44, borderRadius: 22, backgroundColor: '#E5F2FF', alignItems: 'center', justifyContent: 'center'},
  destination: {minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 9}, destinationBody: {flex: 1}, destinationName: {fontSize: 14, lineHeight: 20, fontWeight: '800', color: '#142747'}, routeInfo: {fontSize: 12, lineHeight: 20, color: c.primary, marginTop: 4},
  primary: {minHeight: 48, backgroundColor: driverAuthColors.primary, borderRadius: 10, alignItems: 'center', justifyContent: 'center', padding: 12, marginTop: 11}, primaryText: {fontSize: 16, lineHeight: 22, fontWeight: '800', color: '#FFFFFF', textAlign: 'center'},
  footer: {flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingTop: 2}, footerButton: {flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6}, footerDivider: {width: 1, height: 19, backgroundColor: '#E4E7EE'}, supportText: {fontSize: 13, fontWeight: '600', color: '#858D9A'}, cancelText: {fontSize: 13, fontWeight: '700', color: '#ED263A'}, pressed: {opacity: 0.55},
  backdrop: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#17233E66', padding: 24}, dialog: {width: '100%', maxWidth: 350, padding: 22, borderRadius: 22, backgroundColor: '#FFFFFF', gap: 8}, dialogTitle: {fontSize: 20, fontWeight: '800', color: '#142747'}, dialogDescription: {fontSize: 14, lineHeight: 21, color: '#7B8391'},
});
