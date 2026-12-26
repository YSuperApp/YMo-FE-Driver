import {useState} from 'react';
import {Linking, Modal, ScrollView, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import {ActivityIndicator, Pressable, Text, View} from '@/components/localized';
import {driverAuthColors, driverColors as c} from '@/constants/driver-theme';
import {formatRouteDistance, formatRouteMinutes, routeTarget, type ActiveTripRoute} from '@/services/active-trip-route';
import type {DispatchAction, DispatchTrip, DriverFix} from '@/types/dispatch';

import {DriverIcon} from './driver-icon';
import {MapSurface} from './map-surface';
import {NotificationDialog} from './notification-dialog';
import {TripCompletionConfirmDialog} from './trip-completion-confirm-dialog';

export type ActiveTripScreenProps = {
  trip: DispatchTrip; fix: DriverFix | null; busy: boolean; connectionError: string;
  route?: ActiveTripRoute | null;
  onAction: (action: DispatchAction) => void;
  onBack: () => void; onSupport: () => void; onRefresh: () => void;
};

export function ActiveTripScreen({trip, fix, busy, connectionError, route = null, onAction, onBack, onSupport, onRefresh}: ActiveTripScreenProps) {
  const [cancelPrompt, setCancelPrompt] = useState(false);
  const [completePrompt, setCompletePrompt] = useState(false);
  const [navigationError, setNavigationError] = useState('');
  const [recenter, setRecenter] = useState(0);
  const inProgress = trip.status === 3;
  const target = routeTarget(trip.status);
  const estimate = route?.tripId === trip.id && route.target === target ? route : null;
  const title = inProgress ? 'Đang trong chuyến' : trip.status === 2 ? 'Đã đến điểm đón' : 'Đang đến đón khách';
  const label = inProgress ? 'Hoàn tất chuyến' : trip.status === 2 ? 'Bắt đầu chuyến' : 'Đã đến điểm đón';
  const action = inProgress ? 'complete' : trip.status === 2 ? 'start' : 'arrive';
  const blocked = busy || !!connectionError;
  const hasPickup = !!trip.pickupLabel?.trim();
  const hasDestination = !!trip.destinationLabel?.trim();
  async function navigate() {
    const lat = target === 'destination' ? trip.destinationLatitude : trip.pickupLatitude;
    const lng = target === 'destination' ? trip.destinationLongitude : trip.pickupLongitude;
    try { await Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&dir_action=navigate`); }
    catch { setNavigationError('Không thể mở ứng dụng chỉ đường. Vui lòng thử lại.'); }
  }
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.screen}>
      <View style={s.map}>
        <MapSurface fix={fix} trip={trip} hexagons={[]} recenter={recenter} vehicleType={trip.vehicleType}/>
        <View style={s.banner}>
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={s.back}>
            <View style={s.backArrow}><DriverIcon name="arrow" size={20} color={c.ink}/></View>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Đưa bản đồ về chuyến đang chạy"
          onPress={() => setRecenter(value => value + 1)} style={({pressed}) => [s.recenter, pressed && s.pressed]}>
          <DriverIcon name="locate" size={23} color={c.primary}/>
        </Pressable>
      </View>

      <View style={s.sheet}>
        <View style={s.handle}/>
        <ScrollView style={s.details} contentContainerStyle={s.detailsContent} showsVerticalScrollIndicator={false}>
          <View style={s.tripHeading}>
            <View style={s.statusRow}>
              <Text accessibilityRole="header" style={s.statusTitle}>{title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Chỉ đường" onPress={() => {void navigate();}} style={({pressed}) => [s.navigation, pressed && s.pressed]}>
                <DriverIcon name="navigation" size={23} color={driverAuthColors.primary}/>
              </Pressable>
            </View>
            {estimate && <View style={s.routeSummary}>
              <Text style={s.routeDistance}>{estimate.target === 'pickup' ? 'Cách điểm đón' : 'Cách điểm trả'}{' '}
                <Text translate={false} style={s.distanceValue}>{formatRouteDistance(estimate.distanceMeters)}</Text>
              </Text>
              <View style={s.eta}>
                <DriverIcon name="clock" size={12} color={driverAuthColors.primary}/>
                <Text translate={false} style={s.etaText}>{formatRouteMinutes(estimate.durationSeconds)}</Text><Text style={s.etaText}>phút</Text>
              </View>
            </View>}
          </View>
          {(hasPickup || hasDestination) && <View style={s.route}>
            {hasPickup && <View style={s.routeRow}>
              <View style={s.routeMarker}>
                <View style={s.pickupDot}/>
                {hasDestination && <View style={s.routeLine}/>}
              </View>
              <View style={s.routeBody}>
                <Text style={s.label}>Điểm đón</Text>
                <Text translate={false} style={s.address}>{trip.pickupLabel}</Text>
              </View>
            </View>}
            {hasDestination && <View style={s.routeRow}>
              <View style={s.routeMarker}><DriverIcon name="pin" size={23} color={c.destination}/></View>
              <View style={[s.routeBody, s.routeEnd]}>
                <Text style={s.label}>Điểm đến</Text>
                <Text translate={false} style={s.address}>{trip.destinationLabel}</Text>
              </View>
            </View>}
          </View>}
          <View style={s.paymentRow}>
            {trip.fareAmount != null && <View style={s.fareSummary}>
              <Text style={s.label}>Khách cần trả</Text>
              <Text translate={false} style={s.fareAmount}>{`${trip.fareAmount.replace(/\B(?=(\d{3})+(?!\d))/g, '.')} đ`}</Text>
            </View>}
            <View style={s.paymentMethod}>
              <View style={s.wallet}><DriverIcon name="wallet" size={26} color={c.primary}/></View>
              <Text style={s.payment}>{trip.payment === 0 ? 'Tiền mặt' : 'Thanh toán trực tuyến'}</Text>
            </View>
          </View>
          {!!connectionError && <View style={s.connection}>
            <Text accessibilityRole="alert" style={s.error}>{connectionError}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Thử lại" onPress={onRefresh} style={s.retry}><Text style={s.retryText}>Thử lại</Text></Pressable>
          </View>}
        </ScrollView>

        <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled: blocked, busy}}
          disabled={blocked} onPress={() => {if (!blocked) {if (inProgress) setCompletePrompt(true); else onAction(action);}}} style={({pressed}) => [s.primary, (pressed || blocked) && s.pressed]}>
          {busy ? <ActivityIndicator color={c.surface}/> : <><DriverIcon name="pin" size={24} color={c.surface}/><Text style={s.primaryText}>{label}</Text></>}
        </Pressable>
        <View style={s.footer}>
          <Pressable accessibilityRole="button" accessibilityLabel="Hỗ trợ" onPress={onSupport} style={({pressed}) => [s.footerButton, pressed && s.pressed]}>
            <DriverIcon name="headset" size={18} color={c.secondary}/><Text style={s.supportText}>Hỗ trợ</Text>
          </Pressable>
          <View style={s.footerDivider}/>
          <Pressable accessibilityRole="button" accessibilityLabel="Hủy chuyến" disabled={blocked} onPress={() => setCancelPrompt(true)} style={({pressed}) => [s.footerButton, (pressed || blocked) && s.pressed]}><Text style={s.cancelText}>Hủy chuyến</Text></Pressable>
        </View>
      </View>
    </View>

    <NotificationDialog visible={!!navigationError} message={navigationError} onClose={() => setNavigationError('')}/>
    {completePrompt && inProgress && <TripCompletionConfirmDialog disabled={blocked} onClose={() => setCompletePrompt(false)}
      onConfirm={() => {if (!blocked && inProgress) {setCompletePrompt(false); onAction('complete');}}}/>}
    {cancelPrompt && <Modal transparent animationType="fade" onRequestClose={() => setCancelPrompt(false)}>
      <View style={s.backdrop}><View accessibilityViewIsModal role="dialog" aria-modal accessibilityLabel="Hủy chuyến?" style={s.dialog}>
        <Text accessibilityRole="header" style={s.dialogTitle}>Hủy chuyến?</Text>
        <Text style={s.dialogDescription}>{inProgress ? 'Bạn có chắc chắn muốn hủy chuyến đang thực hiện?' : 'Bạn có chắc chắn muốn hủy chuyến đang nhận?'}</Text>
        <Pressable accessibilityRole="button" onPress={() => setCancelPrompt(false)} style={s.primary}><Text style={s.primaryText}>Giữ chuyến</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Xác nhận hủy chuyến" disabled={blocked}
          onPress={() => {if (!blocked) {setCancelPrompt(false); onAction('cancel');}}} style={[s.footerButton, blocked && s.pressed]}><Text style={s.cancelText}>Hủy chuyến</Text></Pressable>
      </View></View>
    </Modal>}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: {flex: 1, backgroundColor: c.background}, screen: {flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: c.surface, overflow: 'hidden'},
  map: {flex: 1, minHeight: 190, backgroundColor: c.background, overflow: 'hidden'},
  banner: {position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8},
  back: {minWidth: 44, minHeight: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center'}, backArrow: {transform: [{rotate: '180deg'}]},
  statusRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  statusTitle: {flex: 1, fontSize: 21, lineHeight: 28, fontWeight: '800', color: driverAuthColors.primary},
  tripHeading: {gap: 4}, routeSummary: {flexDirection: 'row', alignItems: 'center', gap: 8},
  routeDistance: {flex: 1, fontSize: 12, lineHeight: 18, color: c.secondary}, distanceValue: {fontWeight: '800'},
  eta: {flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderColor: c.primary, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3},
  etaText: {fontSize: 11, lineHeight: 14, fontWeight: '700', color: driverAuthColors.primary},
  navigation: {width: 44, height: 44, borderRadius: 22, backgroundColor: `${c.primary}0D`, borderWidth: 1, borderColor: `${c.primary}26`, alignItems: 'center', justifyContent: 'center'},
  recenter: {position: 'absolute', right: 14, bottom: 32, width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px #24427025'},
  sheet: {maxHeight: '68%', flexShrink: 0, marginTop: -18, paddingHorizontal: 16, paddingTop: 8, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: c.surface, boxShadow: '0 -3px 18px #243D5B0D'},
  handle: {width: 35, height: 4, borderRadius: 2, backgroundColor: driverAuthColors.border, alignSelf: 'center', marginBottom: 12},
  details: {flexGrow: 0, flexShrink: 1}, detailsContent: {gap: 16},
  route: {gap: 0}, routeRow: {flexDirection: 'row', gap: 12}, routeMarker: {width: 28, alignItems: 'center', paddingTop: 5},
  pickupDot: {width: 13, height: 13, borderRadius: 7, backgroundColor: c.primary},
  routeLine: {position: 'absolute', top: 22, bottom: -5, width: 0, borderLeftWidth: 2, borderColor: driverAuthColors.border, borderStyle: 'dashed'},
  routeBody: {flex: 1, paddingBottom: 16}, label: {fontSize: 12, lineHeight: 16, color: c.secondary},
  routeEnd: {paddingBottom: 0},
  address: {fontSize: 14, lineHeight: 20, fontWeight: '800', color: driverAuthColors.ink},
  paymentRow: {borderTopWidth: 1, borderColor: driverAuthColors.border, paddingVertical: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: 12},
  fareSummary: {flexGrow: 1, flexShrink: 1, flexBasis: 140, gap: 2}, fareAmount: {fontSize: 24, lineHeight: 30, fontWeight: '800', color: driverAuthColors.primary},
  paymentMethod: {flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1, maxWidth: '100%'},
  wallet: {width: 40, height: 40, borderRadius: 10, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center'},
  payment: {fontSize: 14, lineHeight: 20, fontWeight: '800', color: driverAuthColors.ink, flexShrink: 1},
  primary: {minHeight: 48, backgroundColor: driverAuthColors.primary, borderRadius: 8, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', padding: 12, marginTop: 8}, primaryText: {fontSize: 16, lineHeight: 22, fontWeight: '800', color: c.surface, textAlign: 'center', flexShrink: 1},
  footer: {flexDirection: 'row', alignItems: 'center', paddingVertical: 2}, footerButton: {flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6}, cancelText: {fontSize: 13, fontWeight: '600', color: '#FF263F'}, pressed: {opacity: 0.55},
  footerDivider: {width: 1, height: 18, backgroundColor: c.border}, supportText: {fontSize: 13, fontWeight: '600', color: c.secondary},
  connection: {gap: 4}, error: {fontSize: 12, lineHeight: 18, color: driverAuthColors.error}, retry: {minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 12}, retryText: {color: c.primary, fontWeight: '700'},
  backdrop: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#17233E66', padding: 24}, dialog: {width: '100%', maxWidth: 350, padding: 22, borderRadius: 22, backgroundColor: c.surface, gap: 8}, dialogTitle: {fontSize: 20, fontWeight: '800', color: c.ink}, dialogDescription: {fontSize: 14, lineHeight: 21, color: c.secondary},
});
