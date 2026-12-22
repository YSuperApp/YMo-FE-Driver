import { type ComponentRef, useRef } from 'react';
import { Modal, ScrollView, StyleSheet } from 'react-native';

import { ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import { useDriverDispatch } from '@/stores/driver-dispatch';
import { useLanguage } from '@/stores/language';
import type { DispatchOffer } from '@/types/dispatch';

import { DriverIcon } from './driver-icon';
import { NotificationDialog } from './notification-dialog';
import { TripRouteDetails } from './trip-route-details';

export function DispatchOfferDialog({offer, remaining, busy, error, onAccept, onDecline}: {
  offer: DispatchOffer; remaining: number; busy: boolean; error: string; onAccept: () => void; onDecline: () => void;
}) {
  const cancelRef = useRef<ComponentRef<typeof View>>(null);
  const {t, language} = useLanguage();
  return <Modal transparent animationType="slide" onRequestClose={() => {if (!busy) onDecline();}} onShow={() => cancelRef.current?.focus()}>
    <View style={s.backdrop}>
      <View role="dialog" aria-modal accessibilityLabel="Chuyến mới" accessibilityViewIsModal style={s.dialog}>
        <View style={s.header}>
          <View style={s.icon}><DriverIcon name={offer.trip.vehicleType === 1 ? 'bike' : 'car'} size={26} color={c.primary}/></View>
          <View style={s.heading}><Text accessibilityRole="header" style={s.title}>Chuyến mới</Text><Text style={s.subtitle}>Gần vị trí của bạn</Text></View>
          <View style={s.countdown}><DriverIcon name="clock" size={16} color={c.primary}/><Text translate={false} style={s.seconds}>{remaining}s</Text></View>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>
          <View style={s.eta}><Text style={s.etaLabel}>Đến điểm đón khoảng</Text><Text translate={false} style={s.etaValue}>{Math.max(1, Math.ceil(offer.pickupEtaSeconds / 60))} {t('phút')} · {(offer.pickupDistanceMeters / 1000).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US', {maximumFractionDigits: 1})} km</Text></View>
          <TripRouteDetails trip={offer.trip}/>
          <View style={s.payment}><DriverIcon name={offer.trip.payment === 0 ? 'wallet' : 'creditCard'} color={c.primary} size={20}/><Text style={s.paymentText}>{offer.trip.payment === 0 ? 'Tiền mặt' : 'Thanh toán trực tuyến'}</Text></View>
          {offer.trip.scheduledPickupAt && <Text translate={false} style={s.subtitle}>{t('Chuyến đặt trước')} · {new Date(offer.trip.scheduledPickupAt).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')}</Text>}
          {offer.trip.vehicleType === 1 && <Text style={s.subtitle}>Tuyến xe máy có thể chưa phản ánh đầy đủ điều kiện thực tế. Hãy kiểm tra biển báo khi di chuyển.</Text>}
          {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        </ScrollView>
        <View style={s.actions}>
          <Pressable ref={cancelRef} accessibilityRole="button" onPress={onDecline} disabled={busy} style={[s.button, s.decline, busy && s.disabled]}><Text translate={false} style={s.declineText}>{language === 'vi' ? 'Từ chối' : 'Decline'}</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={onAccept} disabled={busy || remaining <= 0} style={[s.button, s.accept, busy && s.disabled]}>
            {busy ? <ActivityIndicator color={c.surface}/> : <Text translate={false} style={s.acceptText}>{language === 'vi' ? 'Nhận chuyến' : 'Accept trip'}</Text>}
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>;
}

export function DriverDispatchOverlays() {
  const {offer, now, busy, message, clearMessage, perform} = useDriverDispatch();
  return <>
    {offer && <DispatchOfferDialog offer={offer} remaining={Math.max(0, Math.ceil((Date.parse(offer.expiresAt) - now) / 1000))}
      busy={busy} error={message} onAccept={() => {void perform('accept');}} onDecline={() => {void perform('decline');}}/>}
    <NotificationDialog visible={!!message && !offer} message={message} onClose={clearMessage}/>
  </>;
}
const s = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#17233E66'},
  dialog: {width: '100%', maxWidth: 420, maxHeight: '85%', borderRadius: 24, padding: 20, backgroundColor: c.surface},
  header: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 18},
  icon: {width: 46, height: 46, borderRadius: 14, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center'},
  heading: {flex: 1, gap: 3}, title: {fontSize: 22, fontWeight: '800', color: '#101432'}, subtitle: {fontSize: 12, lineHeight: 18, color: c.secondary},
  countdown: {flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, borderRadius: 12, backgroundColor: c.primarySoft}, seconds: {color: c.primary, fontWeight: '700', fontSize: 14},
  body: {gap: 18, paddingBottom: 4}, eta: {padding: 14, borderRadius: 14, gap: 5, backgroundColor: '#F5F9FF'},
  etaLabel: {fontSize: 12, color: c.secondary}, etaValue: {fontSize: 18, fontWeight: '800', color: c.primary},
  payment: {flexDirection: 'row', alignItems: 'center', gap: 8}, paymentText: {fontSize: 13, color: c.ink, fontWeight: '600'},
  actions: {flexDirection: 'row', gap: 10, paddingTop: 20}, button: {flex: 1, minHeight: 48, padding: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 12},
  decline: {backgroundColor: c.offline}, declineText: {fontSize: 15, fontWeight: '700', color: c.ink},
  accept: {backgroundColor: c.primary}, acceptText: {fontSize: 15, fontWeight: '700', color: c.surface}, disabled: {opacity: 0.65}, error: {fontSize: 13, lineHeight: 19, color: driverAuthColors.error},
});
