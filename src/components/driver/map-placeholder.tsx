import { StyleSheet } from 'react-native';

import { Text, View } from '@/components/localized';
import { driverColors as c } from '@/constants/driver-theme';

import { DriverIcon } from './driver-icon';

export function MapPlaceholder({message}: {message: string}) {
  return <View style={s.container}>
    <View style={s.icon}><DriverIcon name="pin" color={c.primary} size={30}/></View>
    <Text style={s.title}>Bản đồ chưa sẵn sàng</Text>
    <Text style={s.message}>{message}</Text>
  </View>;
}
const s = StyleSheet.create({
  container: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingVertical: 72, backgroundColor: '#F2F7FC'},
  icon: {height: 60, width: 60, borderRadius: 20, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14},
  title: {fontSize: 17, fontWeight: '700', color: c.ink, textAlign: 'center'},
  message: {fontSize: 13, lineHeight: 20, color: c.secondary, marginTop: 8, textAlign: 'center'},
});
