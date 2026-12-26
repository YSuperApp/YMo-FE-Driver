import { Text, View } from '@/components/localized';
import { StyleSheet } from 'react-native';

import { driverColors as c } from '@/constants/driver-theme';
import type { DriverTrip, TripPaymentMethod } from '@/types/trip';
import { formatTripDistance, formatTripMoney } from '@/utils/trips';

import { DriverIcon } from './driver-icon';

const paymentLabels: Record<TripPaymentMethod, string> = {
  card: 'Thanh toán thẻ',
  wallet: 'Thanh toán ví YMo',
  cash: 'Thanh toán tiền mặt',
  online: 'Thanh toán trực tuyến',
};

export function TripListItem({ trip }: { trip: DriverTrip }) {
  const cancelled = trip.status === 'cancelled';
  return (
    <View testID={`trip-${trip.id}`} style={styles.card}>
      <View style={styles.topRow}>
        <Text translate={false} style={styles.meta}>{trip.time} · {trip.service}</Text>
        <Text style={[styles.status, { color: cancelled ? c.cancelled : c.success }]}>{cancelled ? 'Đã hủy' : 'Hoàn thành'}</Text>
      </View>
      <View style={styles.body}>
        <View style={styles.route}>
          <View style={styles.addressRow}>
            <View style={styles.markerColumn}><View style={styles.pickup} /><View style={styles.connector} /></View>
            <Text translate={false} numberOfLines={1} style={styles.address}>{trip.pickup}</Text>
          </View>
          <View style={styles.addressRow}>
            <View style={styles.markerColumn}><DriverIcon name="pin" size={14} color={c.destination} /></View>
            <Text translate={false} numberOfLines={1} style={styles.address}>{trip.destination}</Text>
          </View>
          <View style={styles.metadata}>
            {trip.distanceKm !== null && <><DriverIcon name="pin" size={12} color={c.secondary} />
              <Text style={styles.detail}>{formatTripDistance(trip.distanceKm)}</Text></>}
            {trip.distanceKm !== null && (cancelled || trip.paymentMethod !== null) && <View style={styles.divider} />}
            {(cancelled || trip.paymentMethod !== null) && <>
              {cancelled ? <View style={styles.cancelIcon}><DriverIcon name="close" size={9} color={c.secondary} /></View> : <DriverIcon name="creditCard" size={13} color={c.secondary} />}
              <Text numberOfLines={1} style={[styles.detail, styles.payment]}>{cancelled ? trip.cancellationReason ?? 'Chuyến đi đã hủy' : paymentLabels[trip.paymentMethod!]}</Text>
            </>}
          </View>
        </View>
        <View style={styles.fare}>
          <Text style={styles.fareLabel}>Giá chuyến</Text>
          <Text translate={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.amount}>{formatTripMoney(trip.fareAmount)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#DADFE8', backgroundColor: c.surface },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 5 },
  meta: { color: '#626B80', fontSize: 12, lineHeight: 16 },
  status: { fontSize: 11, lineHeight: 16, fontWeight: '700' },
  body: { flexDirection: 'row', gap: 8 },
  route: { flex: 1, minWidth: 0 },
  addressRow: { flexDirection: 'row', alignItems: 'center', minHeight: 22, gap: 7 },
  markerColumn: { width: 14, height: 22, alignItems: 'center', justifyContent: 'center' },
  pickup: { width: 8, height: 8, borderRadius: 4, borderWidth: 2, borderColor: '#075FFF', backgroundColor: c.surface },
  connector: { position: 'absolute', top: 16, height: 10, borderLeftWidth: 1, borderLeftColor: '#CDD5E2', borderStyle: 'dotted' },
  address: { flex: 1, fontSize: 12, lineHeight: 19, color: '#171C32' },
  metadata: { flexDirection: 'row', alignItems: 'center', minHeight: 20, gap: 4, marginTop: 3 },
  detail: { color: '#6C7488', fontSize: 10.5, lineHeight: 16 },
  divider: { width: 1, height: 10, marginHorizontal: 5, backgroundColor: '#CED4E0' },
  payment: { flexShrink: 1 },
  cancelIcon: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: c.secondary, alignItems: 'center', justifyContent: 'center' },
  fare: { width: 100, alignItems: 'flex-end', paddingTop: 2, gap: 2 },
  fareLabel: { fontSize: 11, lineHeight: 17, color: c.secondary },
  amount: { fontSize: 18, lineHeight: 23, fontWeight: '800', color: '#111630', letterSpacing: -0.4 },
});
