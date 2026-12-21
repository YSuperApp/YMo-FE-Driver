import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { DetailScreen, detailStyles as s } from '@/components/driver/detail-screen';
import { driverColors as c } from '@/constants/driver-theme';
import { useDriverProfile } from '@/hooks/use-driver-profile';
import { driverImageSource, type ReviewedDocument } from '@/services/driver-profile';
import { useDriverAuth } from '@/stores/driver-auth';

const date = (value?: string | null) => value ? new Date(value).toLocaleDateString('vi-VN') : 'Chưa có';
const reviewed = (status?: number) => ['Chờ duyệt', 'Đã duyệt', 'Từ chối', 'Cần bổ sung'][status ?? -1] ?? 'Chưa có';
const driverStatus = ['Nháp', 'Chờ duyệt', 'Cần bổ sung', 'Đang hoạt động', 'Từ chối', 'Tạm khóa'];

export default function ProfileScreen() {
  const { session, signOut } = useDriverAuth();
  const { data, error, loading, refresh } = useDriverProfile();
  const [preview, setPreview] = useState<{ reference: string; title: string } | null>(null);
  const [fileError, setFileError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const source = (reference?: string | null) => driverImageSource(process.env.EXPO_PUBLIC_API_URL ?? '', session?.accessToken ?? '', reference);
  function photo(reference: string | null | undefined, title: string) {
    return reference ? <Pressable accessibilityRole="button" accessibilityLabel={`Xem ${title}`} onPress={() => setPreview({ reference, title })} style={styles.photoButton}>
      <Image source={source(reference)} cachePolicy="none" contentFit="contain" accessibilityLabel={title} style={styles.photo} />
      <Text style={styles.caption}>{title}</Text>
    </Pressable> : <Text style={s.label}>Chưa có {title.toLowerCase()}</Text>;
  }
  function documentCard(title: string, document: ReviewedDocument | null, fields: [string, string | null | undefined][]) {
    return <View style={s.card}>
      <Text style={s.heading}>{title}</Text><Text style={styles.badge}>{reviewed(document?.status)}</Text>
      {fields.map(([label, value]) => <Text key={label} style={s.label}>{label}: <Text style={styles.strong}>{value || 'Chưa có'}</Text></Text>)}
      <Text style={s.label}>Ngày cấp: {date(document?.issuedDate)}{document?.expiryDate ? ` · Hết hạn: ${date(document.expiryDate)}` : ''}</Text>
      {photo(document?.frontImageUrl, `${title} mặt trước`)}{photo(document?.backImageUrl, `${title} mặt sau`)}
    </View>;
  }
  async function downloadContract() {
    const file = source(data?.documents.contract?.fileUrl);
    if (!file || Platform.OS !== 'web') return;
    setDownloading(true); setFileError('');
    let uri: string | undefined;
    try {
      const response = await fetch(file.uri, { headers: file.headers });
      if (!response.ok) throw new Error();
      uri = URL.createObjectURL(await response.blob());
      const link = window.document.createElement('a'); link.href = uri; link.download = 'hop-dong-tai-xe.pdf'; link.click();
    } catch { setFileError('Không thể tải hợp đồng. Vui lòng thử lại.'); }
    finally { if (uri) setTimeout(() => URL.revokeObjectURL(uri!), 1000); setDownloading(false); }
  }
  const docs = data?.documents;
  const demo = data?.profile.avatarUrl?.includes('/demo/');
  return <>
    <DetailScreen title="Tài khoản" subtitle="Hồ sơ, phương tiện và giấy tờ của bạn." note={demo ? 'Tài khoản kiểm thử · Giấy tờ DEMO không có giá trị pháp lý' : ''}>
      {loading && <ActivityIndicator accessibilityLabel="Đang tải hồ sơ" color={c.primary} />}
      {!!error && <View style={s.card}><Text accessibilityRole="alert" style={styles.error}>{error}</Text></View>}
      {data && <>
        <View style={s.card}>
          <Image source={source(data.profile.avatarUrl)} cachePolicy="none" accessibilityLabel="Ảnh đại diện tài xế" contentFit="cover" style={styles.avatar} />
          <Text style={s.heading}>{data.profile.fullName || 'Chưa cập nhật tên'}</Text>
          <Text style={styles.badge}>{driverStatus[data.profile.status] ?? 'Chưa xác định'} · {data.profile.isOnline ? 'Đang nhận chuyến' : 'Offline'}</Text>
          <Text style={s.label}>Ngày sinh: {date(data.profile.dateOfBirth)} · {['Chưa cập nhật', 'Nam', 'Nữ', 'Khác'][data.profile.gender]}</Text>
          <Text style={s.label}>Khu vực: {data.profile.operatingArea || 'Chưa cập nhật'}</Text>
          <Text style={s.label}>Đánh giá: {data.profile.averageRating} / 5 · {data.profile.ratingCount} lượt</Text>
        </View>
        <View style={s.card}>
          <Text style={s.heading}>Phương tiện</Text>
          {data.vehicle ? <>
            <Text style={styles.badge}>{['Nháp', 'Chờ duyệt', 'Đã duyệt', 'Cần bổ sung', 'Từ chối', 'Tạm khóa'][data.vehicle.status]}</Text>
            <Text style={s.label}>{data.vehicle.vehicleType === 1 ? 'Xe máy' : 'Ô tô'} · {data.vehicle.brand} · {data.vehicle.color}</Text>
            <Text style={styles.plate}>{data.vehicle.licensePlate}</Text><Text style={s.label}>Số chỗ: {data.vehicle.seatCount}</Text>
          </> : <Text style={s.label}>Chưa có phương tiện</Text>}
        </View>
        {docs && <>
          {documentCard('CCCD', docs.identityCard, [['Số giấy tờ', docs.identityCard?.number], ['Họ tên', docs.identityCard?.fullName], ['Ngày sinh', date(docs.identityCard?.dateOfBirth)], ['Địa chỉ', docs.identityCard?.address]])}
          {documentCard('Giấy phép lái xe', docs.drivingLicense, [['Số bằng', docs.drivingLicense?.licenseNumber], ['Hạng', docs.drivingLicense?.licenseClass]])}
          {documentCard('Đăng ký xe máy', docs.vehicleRegistration, [['Số đăng ký', docs.vehicleRegistration?.registrationNumber], ['Chủ xe', docs.vehicleRegistration?.ownerName], ['Biển số', docs.vehicleRegistration?.licensePlate], ['Số máy', docs.vehicleRegistration?.engineNumber], ['Số khung', docs.vehicleRegistration?.chassisNumber]])}
          <View style={s.card}>
            <Text style={s.heading}>Hợp đồng hợp tác</Text><Text style={styles.badge}>{docs.contract?.isAccepted ? 'Đã chấp thuận' : 'Chưa chấp thuận'}</Text>
            <Text style={s.label}>Số: {docs.contract?.contractNumber || 'Chưa có'}</Text>
            <Text style={s.label}>Phiên bản: {docs.contract?.version || 'Chưa có'} · Ngày ký: {date(docs.contract?.signedAt)}</Text>
            <Text style={s.label}>{docs.contract?.fileUrl ? 'Đã lưu file PDF riêng tư' : 'Chưa có file hợp đồng'}</Text>
            {Platform.OS === 'web' && !!docs.contract?.fileUrl && <Pressable accessibilityRole="button" disabled={downloading} onPress={downloadContract} style={styles.button}><Text style={styles.buttonText}>{downloading ? 'Đang tải…' : 'Tải hợp đồng PDF'}</Text></Pressable>}
            {!!fileError && <Text accessibilityRole="alert" style={styles.error}>{fileError}</Text>}
          </View>
          <View style={s.card}><Text style={s.heading}>Giấy đăng kiểm</Text><Text style={s.label}>{docs.vehicleInspection ? reviewed(docs.vehicleInspection.status) : 'Không có · Xe máy không yêu cầu'}</Text></View>
        </>}
        {demo && <View style={s.card}>
          <Text style={s.heading}>Nguồn ảnh minh họa</Text>
          <Text style={s.label}>Chân dung: Unsplash (giấy phép Unsplash). Sử dụng ảnh nguyên bản.</Text>
          {[
            ['Giấy phép ảnh chân dung', 'https://unsplash.com/license'],
          ].map(([label, url]) => <Pressable key={url} accessibilityRole="link" onPress={() => Linking.openURL(url)}><Text style={styles.link}>{label}</Text></Pressable>)}
        </View>}
      </>}
      <Pressable accessibilityRole="button" disabled={loading} onPress={refresh} style={styles.button}><Text style={styles.buttonText}>Tải lại hồ sơ</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={signOut} style={s.card}><Text style={[s.heading, styles.link]}>Đăng xuất</Text></Pressable>
    </DetailScreen>
    <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
      <View style={styles.backdrop}><View style={styles.preview}>
        <Text style={s.heading}>{preview?.title}</Text>
        <Image source={source(preview?.reference)} cachePolicy="none" contentFit="contain" accessibilityLabel={preview?.title} style={styles.previewImage} />
        <Pressable accessibilityRole="button" onPress={() => setPreview(null)} style={styles.button}><Text style={styles.buttonText}>Đóng ảnh</Text></Pressable>
      </View></View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  avatar: { width: 88, height: 88, borderRadius: 44, alignSelf: 'center', backgroundColor: c.offline },
  badge: { color: c.primary, fontSize: 13, fontWeight: '700' },
  strong: { color: c.ink, fontWeight: '600' },
  plate: { color: c.ink, fontSize: 23, fontWeight: '800', letterSpacing: 1 },
  photoButton: { backgroundColor: c.background, borderRadius: 12, overflow: 'hidden', padding: 8 },
  photo: { width: '100%', height: 170 },
  caption: { fontSize: 12, color: c.secondary, textAlign: 'center', padding: 8 },
  button: { backgroundColor: c.primary, padding: 14, borderRadius: 12, alignItems: 'center', minHeight: 44 },
  buttonText: { color: c.surface, fontSize: 14, fontWeight: '700' },
  error: { color: '#BF3333', lineHeight: 22 },
  link: { color: c.primary, lineHeight: 22 },
  backdrop: { flex: 1, justifyContent: 'center', backgroundColor: '#17233ECC', padding: 20 },
  preview: { backgroundColor: c.surface, borderRadius: 20, padding: 16, maxHeight: '85%', gap: 16, width: '100%', maxWidth: 700, alignSelf: 'center' },
  previewImage: { width: '100%', height: 320 },
});
