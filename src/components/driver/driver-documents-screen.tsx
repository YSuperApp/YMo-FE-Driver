import { Image, ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import { useContractDownload } from '@/hooks/use-contract-download';
import { driverImageSource, type DriverOnboarding, type ReviewedDocument } from '@/services/driver-profile';
import { useDriverAuth } from '@/stores/driver-auth';

import { DocumentImagePreview } from './document-image-preview';
import { DriverDocumentCard, type DocumentStatus } from './driver-document-card';
import { DriverIcon, type DriverIconName } from './driver-icon';
import { NotificationDialog } from './notification-dialog';

type Props = { data: DriverOnboarding | null; loading: boolean; error: string; onRefresh: () => void; onBack: () => void };
type DocumentKey = 'identity' | 'license' | 'registration' | 'inspection' | 'contract';
const reviewStatuses: readonly DocumentStatus[] = [
  { label: 'Chờ duyệt', tone: 'pending' }, { label: 'Đã duyệt', tone: 'success' },
  { label: 'Từ chối', tone: 'error' }, { label: 'Cần bổ sung', tone: 'pending' },
];
const date = (value?: string | null) => {
  const parsed = value ? new Date(value) : null;
  return parsed && Number.isFinite(parsed.getTime()) ? parsed.toLocaleDateString('vi-VN') : null;
};
function review(status?: number): DocumentStatus {
  return reviewStatuses[status ?? -1] ?? { label: 'Chưa có', tone: 'muted' };
}

export function DriverDocumentsScreen({ data, loading, error, onRefresh, onBack }: Props) {
  const { session } = useDriverAuth();
  const [expanded, setExpanded] = useState<DocumentKey | null>(null);
  const [preview, setPreview] = useState<{ reference: string; title: string } | null>(null);
  const docs = data?.documents;
  const contractDownload = useContractDownload(docs?.contract?.fileUrl);
  const approvedCount = docs ? [docs.identityCard, docs.drivingLicense, docs.vehicleRegistration, docs.vehicleInspection].filter(item => item?.status === 1).length : 0;
  const source = (reference?: string | null) => driverImageSource(process.env.EXPO_PUBLIC_API_URL ?? '', session?.accessToken ?? '', reference);
  const toggle = (key: DocumentKey) => setExpanded(current => current === key ? null : key);
  const openPreview = (reference: string, title: string) => setPreview({ reference, title });
  function documentCard(key: DocumentKey, title: string, subtitle: string, icon: DriverIconName, document: ReviewedDocument | null, fields: [string, string | null | undefined][], translateSubtitle = true) {
    return <DriverDocumentCard title={title} subtitle={subtitle} translateSubtitle={translateSubtitle} icon={icon} status={review(document?.status)} expanded={expanded === key} onToggle={() => toggle(key)}
      fields={[...fields, ['Ngày cấp', date(document?.issuedDate)], ...(document?.expiryDate ? [['Hết hạn', date(document.expiryDate)] as [string, string | null]] : [])]}
      photos={[{ reference: document?.frontImageUrl, label: 'Mặt trước' }, { reference: document?.backImageUrl, label: 'Mặt sau' }]} imageSource={source} onPreview={openPreview} />;
  }
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={s.safe}>
    <View style={s.container}>
      <View style={s.header}>
        <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand} />
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại cài đặt" onPress={onBack} style={s.back}><View style={s.backArrow}><DriverIcon name="arrow" size={17} color={c.primary} /></View><Text style={s.backText}>Quay lại</Text></Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} />}>
        <Text accessibilityRole="header" style={s.title}>Hồ sơ tài xế</Text>
        <Text style={s.subtitle}>Giấy tờ và hợp đồng đã đăng ký của bạn.</Text>
        {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        {loading && !data && <View style={s.loading}><ActivityIndicator color={c.primary} /><Text style={s.subtitle}>Đang tải hồ sơ…</Text></View>}
        {docs && <>
          <View style={s.summary}><View style={s.summaryIcon}><DriverIcon name="shield" size={24} color={c.primary} /></View><View style={s.summaryText}><Text style={s.summaryTitle}>Hồ sơ đã đăng ký</Text><Text style={s.summarySubtitle}>{approvedCount} giấy tờ đã được duyệt</Text></View></View>
          <Text accessibilityRole="header" style={s.sectionTitle}>Giấy tờ cá nhân</Text>
          <View style={s.group}>
            {documentCard('identity', 'Căn cước công dân', 'Thông tin định danh', 'idCard', docs.identityCard, [['Số giấy tờ', docs.identityCard?.number], ['Họ tên', docs.identityCard?.fullName], ['Ngày sinh', date(docs.identityCard?.dateOfBirth)], ['Địa chỉ', docs.identityCard?.address]])}
            {documentCard('license', 'Giấy phép lái xe', docs.drivingLicense?.licenseClass ? `Hạng ${docs.drivingLicense.licenseClass}` : 'Thông tin bằng lái', 'creditCard', docs.drivingLicense, [['Số bằng', docs.drivingLicense?.licenseNumber], ['Hạng', docs.drivingLicense?.licenseClass]])}
          </View>
          <Text accessibilityRole="header" style={s.sectionTitle}>Giấy tờ phương tiện</Text>
          <View style={s.group}>
            {documentCard('registration', 'Đăng ký xe', docs.vehicleRegistration?.licensePlate || 'Thông tin phương tiện', 'car', docs.vehicleRegistration, [['Số đăng ký', docs.vehicleRegistration?.registrationNumber], ['Chủ xe', docs.vehicleRegistration?.ownerName], ['Biển số', docs.vehicleRegistration?.licensePlate], ['Số máy', docs.vehicleRegistration?.engineNumber], ['Số khung', docs.vehicleRegistration?.chassisNumber]], !docs.vehicleRegistration?.licensePlate)}
            <DriverDocumentCard title="Giấy đăng kiểm" subtitle={data.vehicle?.vehicleType === 1 ? 'Dành cho xe thuộc diện đăng kiểm' : 'Kiểm định phương tiện'} icon="shield"
              status={!docs.vehicleInspection && data.vehicle?.vehicleType === 1 ? { label: 'Không yêu cầu', tone: 'muted' } : review(docs.vehicleInspection?.status)} expanded={expanded === 'inspection'} onToggle={() => toggle('inspection')}
              fields={[[ 'Trạng thái', docs.vehicleInspection ? review(docs.vehicleInspection.status).label : data.vehicle?.vehicleType === 1 ? 'Xe máy không yêu cầu đăng kiểm' : 'Chưa có giấy đăng kiểm' ]]}
              imageSource={source} onPreview={openPreview} />
          </View>
          <Text accessibilityRole="header" style={s.sectionTitle}>Hợp đồng</Text>
          <DriverDocumentCard title="Hợp đồng hợp tác" subtitle={docs.contract?.contractNumber || 'Hợp tác tài xế YMo'} translateSubtitle={!docs.contract?.contractNumber} icon="document"
            status={docs.contract ? { label: docs.contract.isAccepted ? 'Đã chấp thuận' : 'Chưa chấp thuận', tone: docs.contract.isAccepted ? 'success' : 'pending' } : review()}
            expanded={expanded === 'contract'} onToggle={() => toggle('contract')}
            fields={[[ 'Số hợp đồng', docs.contract?.contractNumber ], [ 'Phiên bản', docs.contract?.version ], [ 'Ngày ký', date(docs.contract?.signedAt) ], [ 'Tệp hợp đồng', docs.contract?.fileUrl ? 'Đã lưu tệp PDF' : 'Chưa có tệp' ]]}
            imageSource={source} onPreview={openPreview}>
            {!!docs.contract?.fileUrl && <Pressable testID="download-contract-pdf" accessibilityRole="button" accessibilityState={{ disabled: contractDownload.downloading, busy: contractDownload.downloading }} disabled={contractDownload.downloading} onPress={contractDownload.download} style={[s.download, contractDownload.downloading && s.disabled]}>
              {contractDownload.downloading ? <ActivityIndicator size="small" color={c.primary} /> : <DriverIcon name="document" size={18} color={c.primary} />}<Text style={s.backText}>{contractDownload.downloading ? 'Đang tải…' : 'Tải hợp đồng PDF'}</Text>
            </Pressable>}
          </DriverDocumentCard>
          {data.profile.avatarUrl?.includes('/demo/') && <Text style={s.demoNote}>Giấy tờ DEMO không có giá trị pháp lý.</Text>}
        </>}
        {!docs && !loading && !error && <View style={s.loading}><DriverIcon name="document" size={36} color={c.primary} /><Text style={s.subtitle}>Chưa có hồ sơ tài xế.</Text></View>}
      </ScrollView>
    </View>
    {preview && <DocumentImagePreview title={preview.title} source={source(preview.reference)} onClose={() => setPreview(null)} />}
    <NotificationDialog visible={!!contractDownload.message} message={contractDownload.message} onClose={contractDownload.dismiss} />
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  container: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: { minHeight: 64, paddingHorizontal: 24, backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brand: { width: 104, height: 52 },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
  backArrow: { transform: [{ rotate: '180deg' }] },
  backText: { color: c.primary, fontSize: 14, fontWeight: '600' },
  content: { padding: 16, paddingBottom: 24 },
  title: { color: '#101432', fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: driverAuthColors.muted, fontSize: 13, lineHeight: 20, marginTop: 6 },
  summary: { marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, backgroundColor: '#EBF3FF' },
  summaryIcon: { width: 40, height: 40, backgroundColor: c.surface, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  summaryText: { flex: 1, gap: 4 },
  summaryTitle: { color: '#163E78', fontSize: 14, fontWeight: '700' },
  summarySubtitle: { color: driverAuthColors.muted, fontSize: 12 },
  sectionTitle: { color: '#101432', fontSize: 14, fontWeight: '700', marginTop: 20, marginBottom: 10 },
  group: { gap: 10 },
  loading: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  error: { color: driverAuthColors.error, fontSize: 13, lineHeight: 20, marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: '#FFF0F0' },
  demoNote: { marginTop: 14, textAlign: 'center', color: c.secondary, fontSize: 11, lineHeight: 18 },
  download: { marginTop: 12, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, backgroundColor: c.primarySoft },
  disabled: { opacity: 0.65 },
});
