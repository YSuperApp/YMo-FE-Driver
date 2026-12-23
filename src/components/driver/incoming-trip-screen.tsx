import {ScrollView, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import {ActivityIndicator, Image, Pressable, Text, View} from '@/components/localized';
import {driverAuthColors, driverColors as c} from '@/constants/driver-theme';
import {useLanguage} from '@/stores/language';
import type {DispatchOffer} from '@/types/dispatch';
import {OFFER_LIFETIME_SECONDS, splitOfferAddress} from '@/utils/dispatch-offer';

import {DriverIcon} from './driver-icon';

export type IncomingTripScreenProps = {
  offer: DispatchOffer; remaining: number; busy: boolean; error: string;
  onAccept: () => void; onDecline: () => void;
};

function Countdown({remaining}: {remaining: number}) {
  const {t} = useLanguage();
  const progress = Math.min(1, Math.max(0, remaining / OFFER_LIFETIME_SECONDS));
  const circumference = 2 * Math.PI * 26;
  const source = {uri: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="62" height="62" viewBox="0 0 62 62"><circle cx="31" cy="31" r="26" fill="white" stroke="#E6E9EF" stroke-width="5"/><circle cx="31" cy="31" r="26" fill="none" stroke="#0050DC" stroke-width="5" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${circumference * (1 - progress)}" transform="rotate(-90 31 31)"/></svg>`)};
  return <View accessible accessibilityLabel={`${remaining} ${t('giây')}`} style={s.countdown}>
    <Image source={source} style={StyleSheet.absoluteFill} accessible={false}/>
    <Text translate={false} style={s.seconds}>{remaining}</Text><Text style={s.secondsLabel}>giây</Text>
  </View>;
}

function Address({label, destination = false}: {label: string; destination?: boolean}) {
  const {title, address} = splitOfferAddress(label);
  return <View style={s.addressRow}>
    <View style={s.markerColumn}>{destination
      ? <DriverIcon name="pin" color={c.destination} size={26}/>
      : <><View style={s.pickupDot}/><View style={s.connector}/></>}
    </View>
    <View style={s.addressText}>
      <Text style={s.label}>{destination ? 'Điểm đến' : 'Điểm đón'}</Text>
      <Text translate={false} style={s.addressTitle}>{title}</Text>
      {!!address && <Text translate={false} style={s.address}>{address}</Text>}
    </View>
  </View>;
}

export function IncomingTripScreen({offer, remaining, busy, error, onAccept, onDecline}: IncomingTripScreenProps) {
  const {t, language} = useLanguage();
  const locale = language === 'vi' ? 'vi-VN' : 'en-US';
  const km = (meters: number) => (meters / 1000).toLocaleString(locale, {maximumFractionDigits: 1}) + ' km';
  const minutes = (seconds: number) => `${Math.max(1, Math.ceil(seconds / 60))} ${t('phút')}`;
  const hasIncome = offer.driverIncomeAmount != null;
  const disabled = busy || remaining <= 0;
  return <SafeAreaView edges={['top', 'bottom']} style={s.screen}>
    <View style={s.header}>
      <Image source={require('@/assets/images/driver-icons/incoming-trip-bell.svg')} style={s.bell}/>
      <Text accessibilityRole="header" style={s.title}>Có chuyến xe mới</Text>
      <View style={s.timerPosition}><Countdown remaining={remaining}/></View>
    </View>
    <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.service}>
        <DriverIcon name={offer.trip.vehicleType === 1 ? 'bike' : 'car'} color={driverAuthColors.primary} size={29}/>
        <Text translate={false} style={s.serviceName}>{offer.trip.vehicleType === 1 ? 'YMo Bike' : 'YMo Car'}</Text>
        <View style={s.divider}/><Text style={s.serviceType}>{offer.trip.scheduledPickupAt ? 'Chuyến đặt trước' : 'Đi ngay'}</Text>
      </View>
      <View style={s.incomeCard}>
        <View style={s.incomeText}>
          <Text style={s.incomeLabel}>Thu nhập dự kiến</Text>
          <Text translate={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={[s.income, !hasIncome && s.unavailable]}>{hasIncome ? `${offer.driverIncomeAmount!.toLocaleString(locale)} đ` : t('Chưa có giá chuyến')}</Text>
          {hasIncome && <Text style={s.label}>Đã trừ chiết khấu</Text>}
        </View>
        <View style={[s.payment, offer.trip.payment === 1 && s.onlinePayment]}>
          <DriverIcon name={offer.trip.payment === 0 ? 'wallet' : 'creditCard'} color={offer.trip.payment === 0 ? '#FF8500' : c.primary} size={22}/>
          <Text style={s.paymentText}>{offer.trip.payment === 0 ? 'Tiền mặt' : 'Trực tuyến'}</Text>
        </View>
      </View>
      <View style={s.pickupEta}>
        <DriverIcon name="locate" color={c.primary} size={27}/><View style={s.divider}/>
        <Text translate={false} style={s.metricText}>{t('Đón cách')} {km(offer.pickupDistanceMeters)} · {t('khoảng')} {minutes(offer.pickupEtaSeconds)}</Text>
      </View>
      <View style={s.route}><Address label={offer.trip.pickupLabel}/><Address label={offer.trip.destinationLabel} destination/></View>
      <View style={s.tripMetrics}>
        <Image source={require('@/assets/images/driver-icons/trip-route.svg')} style={{width: 27, height: 27}}/><View style={s.divider}/><DriverIcon name="clock" color={c.primary} size={22}/>
        <Text translate={false} style={s.metricText}>{offer.distanceMeters == null ? t('Chưa có quãng đường') : km(offer.distanceMeters)}{offer.durationSeconds != null ? ` · ${t('khoảng')} ${minutes(offer.durationSeconds)}` : ''}</Text>
      </View>
      {!!offer.passengerNote?.trim() && <View style={s.note}>
        <DriverIcon name="document" size={25} color={c.secondary}/><View style={s.divider}/>
        <View style={s.noteText}><Text style={s.label}>Ghi chú của khách</Text><Text translate={false} style={s.noteValue}>{offer.passengerNote}</Text></View>
      </View>}
      {!!offer.trip.scheduledPickupAt && <Text translate={false} style={s.address}>{t('Chuyến đặt trước')} · {new Date(offer.trip.scheduledPickupAt).toLocaleString(locale)}</Text>}
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    </ScrollView>
    <View style={s.actions}>
      <Pressable accessibilityRole="button" disabled={disabled} onPress={onDecline} style={[s.button, s.decline, disabled && s.disabled]}><Text style={s.declineText}>Bỏ qua</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Nhận chuyến" disabled={disabled} onPress={onAccept} style={[s.button, s.accept, disabled && s.disabled]}>
        {busy ? <ActivityIndicator color={c.surface}/> : <Text style={s.acceptText}>Nhận chuyến</Text>}
      </Pressable>
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: {flex: 1, backgroundColor: c.surface}, scroll: {flex: 1},
  header: {minHeight: 88, paddingTop: 10, paddingBottom: 12, alignItems: 'center', paddingHorizontal: 3},
  bell: {width: 48, height: 37}, title: {fontSize: 21, lineHeight: 28, color: '#11172E', fontWeight: '800', textAlign: 'center'},
  timerPosition: {position: 'absolute', right: 8, top: 14}, countdown: {width: 62, height: 62, alignItems: 'center', justifyContent: 'center'},
  seconds: {fontSize: 21, lineHeight: 23, fontWeight: '800', color: '#11172E'}, secondsLabel: {fontSize: 11, lineHeight: 13, fontWeight: '700', color: '#11172E'},
  content: {paddingHorizontal: 10, paddingBottom: 16, gap: 14},
  service: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 7},
  serviceName: {fontSize: 16, fontWeight: '800', color: '#11172E'}, serviceType: {fontSize: 14, fontWeight: '700', color: '#717484', flexShrink: 1},
  divider: {height: 20, width: 1, backgroundColor: '#AAB0BD', marginHorizontal: 2},
  incomeCard: {borderWidth: 1, borderColor: '#E5E7ED', borderRadius: 10, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 8},
  incomeText: {flex: 1, gap: 2}, incomeLabel: {fontSize: 14, fontWeight: '700', color: '#646878'},
  income: {fontSize: 34, lineHeight: 41, fontWeight: '900', letterSpacing: -0.7, color: driverAuthColors.primary}, unavailable: {fontSize: 17, letterSpacing: 0, lineHeight: 27},
  payment: {backgroundColor: '#FFF0D9', borderRadius: 17, paddingHorizontal: 9, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 5},
  onlinePayment: {backgroundColor: c.primarySoft}, paymentText: {fontSize: 13, fontWeight: '800', color: '#11172E', flexShrink: 1},
  pickupEta: {backgroundColor: '#E2F2FF', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8},
  metricText: {fontSize: 14, lineHeight: 20, fontWeight: '700', color: '#24293C', flex: 1},
  route: {gap: 0, paddingHorizontal: 8}, addressRow: {flexDirection: 'row', gap: 14},
  markerColumn: {width: 22, alignItems: 'center', paddingTop: 5}, pickupDot: {width: 17, height: 17, borderRadius: 9, borderWidth: 3, borderColor: c.primary, backgroundColor: c.surface},
  connector: {flex: 1, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: '#AAB0BD', marginVertical: 5, minHeight: 34},
  addressText: {flex: 1, paddingBottom: 18}, label: {fontSize: 12, lineHeight: 17, color: '#747784'},
  addressTitle: {fontSize: 16, lineHeight: 23, fontWeight: '800', color: '#11172E'}, address: {fontSize: 13, lineHeight: 19, color: '#747784'},
  tripMetrics: {marginTop: -10, borderWidth: 1, borderColor: '#E5E7ED', borderRadius: 9, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8},
  note: {borderRadius: 9, backgroundColor: '#F0F1F4', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 9}, noteText: {flex: 1}, noteValue: {fontSize: 14, lineHeight: 20, fontWeight: '700', color: '#24293C'},
  error: {fontSize: 13, lineHeight: 19, color: driverAuthColors.error},
  actions: {flexDirection: 'row', gap: 8, padding: 10, paddingTop: 12, backgroundColor: c.surface},
  button: {minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 10},
  decline: {flex: 1, borderWidth: 1, borderColor: '#AAB0BD'}, accept: {flex: 2, backgroundColor: driverAuthColors.primary},
  declineText: {fontSize: 16, fontWeight: '700', color: '#24293C'}, acceptText: {fontSize: 17, fontWeight: '800', color: c.surface}, disabled: {opacity: 0.5},
});
