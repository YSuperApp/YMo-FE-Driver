import { Text, View } from 'react-native';

import { DetailScreen, detailStyles as s } from '@/components/driver/detail-screen';
import { driverPreview } from '@/constants/driver-theme';

export default function EarningsScreen() {
  return (
    <DetailScreen title="Thu nhập" subtitle="Theo dõi thành quả sau mỗi hành trình.">
      <View style={s.card}>
        <Text style={s.label}>Thu nhập hôm nay</Text>
        <Text style={s.value}>{driverPreview.earnings}</Text>
        <Text style={s.label}>Số liệu mẫu để xem trước giao diện.</Text>
      </View>
      <View style={s.card}>
        <View style={s.row}><Text style={s.label}>Chuyến hoàn thành</Text><Text style={s.heading}>{driverPreview.completedTrips} chuyến</Text></View>
        <View style={s.row}><Text style={s.label}>Trực tuyến</Text><Text style={s.heading}>{driverPreview.onlineTime}</Text></View>
      </View>
    </DetailScreen>
  );
}
