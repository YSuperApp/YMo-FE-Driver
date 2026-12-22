import { StyleSheet } from 'react-native';

import { Text, View } from '@/components/localized';
import { driverColors as c } from '@/constants/driver-theme';
import type { DispatchTrip } from '@/types/dispatch';

export function TripRouteDetails({trip}: {trip: DispatchTrip}) {
  return <View style={s.route}>
    <View style={s.row}><View style={[s.dot, s.pickup]}/><View style={s.copy}>
      <Text style={s.label}>Điểm đón</Text><Text translate={false} style={s.address}>{trip.pickupLabel}</Text>
    </View></View>
    <View style={s.divider}/>
    <View style={s.row}><View style={[s.dot, s.destination]}/><View style={s.copy}>
      <Text style={s.label}>Điểm trả</Text><Text translate={false} style={s.address}>{trip.destinationLabel}</Text>
    </View></View>
  </View>;
}
const s = StyleSheet.create({
  route: {gap: 12, width: '100%'}, row: {flexDirection: 'row', gap: 12, alignItems: 'flex-start'},
  dot: {width: 10, height: 10, borderRadius: 5, marginTop: 5}, pickup: {backgroundColor: c.success}, destination: {backgroundColor: c.destination},
  copy: {flex: 1, gap: 4}, label: {fontSize: 12, color: c.secondary}, address: {fontSize: 15, lineHeight: 21, color: c.ink, fontWeight: '600'},
  divider: {height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginLeft: 22},
});
