import { Image, Pressable, Text, View } from '@/components/localized';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import type { driverImageSource } from '@/services/driver-profile';

import { DriverIcon, type DriverIconName } from './driver-icon';

export type DocumentStatus = { label: string; tone: 'success' | 'pending' | 'error' | 'muted' };
type Photo = { reference?: string | null; label: string };

export function DriverDocumentCard({ title, subtitle, icon, status, expanded, onToggle, fields, photos = [], imageSource, onPreview, children, translateSubtitle = true }: {
  title: string; subtitle: string; icon: DriverIconName; status: DocumentStatus;
  expanded: boolean; onToggle: () => void;
  fields: [string, string | null | undefined][];
  photos?: Photo[];
  imageSource: (reference?: string | null) => ReturnType<typeof driverImageSource>;
  onPreview: (reference: string, title: string) => void;
  children?: ReactNode;
  translateSubtitle?: boolean;
}) {
  return <View style={[s.card, expanded && s.expandedCard]}>
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded }} onPress={onToggle} style={({ pressed }) => [s.header, pressed && s.pressed]}>
      <View style={s.icon}><DriverIcon name={icon} size={23} color={c.primary} /></View>
      <View style={s.heading}><Text style={s.title}>{title}</Text><Text translate={translateSubtitle} style={s.subtitle}>{subtitle}</Text></View>
      <View style={[s.badge, s[`${status.tone}Background`]]}><Text style={[s.badgeText, s[status.tone]]}>{status.label}</Text></View>
      <View style={expanded ? s.down : undefined}><DriverIcon name="arrow" size={14} color={c.secondary} /></View>
    </Pressable>
    {expanded && <View style={s.body}>
      {fields.map(([label, value]) => <View key={label} style={s.field}>
        <Text style={s.label}>{label}</Text><Text translate={!value || ['Trạng thái', 'Tệp hợp đồng'].includes(label)} selectable style={s.value}>{value || 'Chưa cập nhật'}</Text>
      </View>)}
      {photos.length > 0 && <View style={s.photos}>{photos.map(photo => <View key={photo.label} style={s.photoCell}>
        {photo.reference ? <Pressable accessibilityRole="button" accessibilityLabel={`Xem ${title} ${photo.label.toLowerCase()}`} onPress={() => onPreview(photo.reference!, `${title} · ${photo.label}`)} style={s.photoButton}>
          <Image source={imageSource(photo.reference)} cachePolicy="none" contentFit="contain" style={s.photo} />
          <View style={s.zoom}><DriverIcon name="eye" size={14} color={c.primary} /></View>
        </Pressable> : <View style={s.missingPhoto}><DriverIcon name="idCard" size={25} color={c.secondary} /><Text style={s.missingText}>Chưa có ảnh</Text></View>}
        <Text style={s.photoLabel}>{photo.label}</Text>
      </View>)}</View>}
      {children}
    </View>}
  </View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 14, overflow: 'hidden' },
  expandedCard: { borderColor: '#C9DEFF' },
  header: { minHeight: 76, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
  heading: { flex: 1, gap: 5 },
  title: { color: c.ink, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  subtitle: { color: c.secondary, fontSize: 11, lineHeight: 16 },
  badge: { maxWidth: '30%', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6 },
  badgeText: { fontSize: 10, lineHeight: 14, fontWeight: '600', textAlign: 'center' },
  success: { color: c.success },
  successBackground: { backgroundColor: '#E8F5EE' },
  pending: { color: c.cancelled },
  pendingBackground: { backgroundColor: '#FFF3E6' },
  error: { color: driverAuthColors.error },
  errorBackground: { backgroundColor: '#FDEDEC' },
  muted: { color: driverAuthColors.muted },
  mutedBackground: { backgroundColor: c.offline },
  down: { transform: [{ rotate: '90deg' }] },
  body: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, paddingHorizontal: 14, paddingBottom: 14 },
  field: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  label: { width: '34%', color: c.secondary, fontSize: 12, lineHeight: 19 },
  value: { flex: 1, color: c.ink, fontSize: 12, fontWeight: '600', lineHeight: 19, textAlign: 'right' },
  photos: { flexDirection: 'row', gap: 10, marginTop: 14 },
  photoCell: { flex: 1, gap: 6 },
  photoButton: { height: 90, borderRadius: 8, overflow: 'hidden', backgroundColor: c.background, borderWidth: 1, borderColor: c.border },
  photo: { width: '100%', height: '100%' },
  zoom: { position: 'absolute', right: 4, bottom: 4, borderRadius: 5, padding: 4, backgroundColor: c.surface },
  photoLabel: { color: driverAuthColors.muted, fontSize: 11, textAlign: 'center' },
  missingPhoto: { height: 90, borderRadius: 8, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center', gap: 6 },
  missingText: { color: c.secondary, fontSize: 10 },
  pressed: { opacity: 0.65 },
});
