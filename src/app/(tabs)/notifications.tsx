import { Image, Pressable, Text, View } from '@/components/localized';
import { useState } from 'react';
import { SectionList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DriverIcon } from '@/components/driver/driver-icon';
import { NotificationDialog } from '@/components/driver/notification-dialog';
import { NotificationListItem } from '@/components/driver/notification-list-item';
import { demoNotificationToday, type DriverNotification } from '@/constants/demo-notifications';
import { driverColors as c } from '@/constants/driver-theme';
import { useDriverNotifications } from '@/stores/driver-notifications';
import { getNotificationSections } from '@/utils/notifications';

export default function NotificationsScreen() {
  const { notifications, readIds, unreadCount, markRead, markAllRead } = useDriverNotifications();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [selected, setSelected] = useState<DriverNotification | null>(null);
  const sections = getNotificationSections(notifications, unreadOnly, readIds);

  function openNotification(item: DriverNotification) {
    markRead(item.id);
    setSelected(item);
  }
  function dayTitle(date: string) {
    return date === demoNotificationToday ? 'Hôm nay' : date === '2026-12-21' ? 'Hôm qua' : date.split('-').reverse().join('/');
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
    <View style={s.container}>
      <View style={s.header}>
        <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain" accessibilityLabel="YMo Driver" style={s.brand} />
        <Text accessibilityRole="header" style={s.title}>Thông báo</Text>
      </View>
      <View style={s.toolbar}>
        <Pressable testID="notifications-read-all" accessibilityRole="button" accessibilityLabel="Đánh dấu tất cả thông báo là đã đọc" accessibilityState={{ disabled: unreadCount === 0 }} disabled={unreadCount === 0}
          onPress={markAllRead} style={({ pressed }) => [s.readAll, unreadCount === 0 && s.disabled, pressed && s.pressed]}>
          <DriverIcon name="checkDouble" size={21} color={c.primary} /><Text style={s.readAllText}>Đọc tất cả</Text>
        </Pressable>
      </View>
      <View accessibilityRole="tablist" style={s.tabs}>
        {[{ label: 'Tất cả', unread: false }, { label: 'Chưa đọc', unread: true }].map(tab => <Pressable testID={tab.unread ? 'notifications-unread' : 'notifications-all'} key={tab.label} accessibilityRole="tab" accessibilityState={{ selected: unreadOnly === tab.unread }} onPress={() => setUnreadOnly(tab.unread)} style={s.tab}>
          <Text style={[s.tabText, unreadOnly === tab.unread && s.selectedText]}>{tab.label}</Text>
          {unreadOnly === tab.unread && <View style={s.indicator} />}
        </Pressable>)}
      </View>
      <SectionList sections={sections} keyExtractor={item => item.id} showsVerticalScrollIndicator={false} stickySectionHeadersEnabled={false} style={s.list} contentContainerStyle={s.listContent}
        renderSectionHeader={({ section }) => <Text accessibilityRole="header" style={s.dayTitle}>{dayTitle(section.date)}</Text>}
        renderItem={({ item }) => <NotificationListItem notification={item} unread={!item.read && !readIds.has(item.id)} onPress={() => openNotification(item)} />}
        ListEmptyComponent={<View style={s.empty}><View style={s.emptyIcon}><DriverIcon name="bell" size={34} color={c.primary} /></View><Text style={s.emptyTitle}>Bạn đã xem hết thông báo</Text><Text style={s.emptyText}>Không còn thông báo chưa đọc.</Text><Pressable accessibilityRole="button" onPress={() => setUnreadOnly(false)} style={s.reset}><Text style={s.readAllText}>Xem tất cả thông báo</Text></Pressable></View>}
        ListFooterComponent={<Text style={s.demoNote}>Thông báo minh họa để xem trước giao diện.</Text>}
      />
    </View>
    <NotificationDialog visible={!!selected} message={selected ? `${selected.title}\n\n${selected.body}` : undefined} onClose={() => setSelected(null)} />
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.surface },
  container: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: { minHeight: 64, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  brand: { width: 104, height: 52 },
  title: { flexShrink: 1, textAlign: 'right', color: '#101432', fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  toolbar: { alignItems: 'flex-end', paddingHorizontal: 16 },
  readAll: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 6 },
  readAllText: { color: c.primary, fontSize: 13, fontWeight: '600' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#DCE6F8', marginHorizontal: 16 },
  tab: { minHeight: 44, minWidth: 106, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  tabText: { color: '#53617C', fontSize: 14 },
  selectedText: { color: c.primary, fontWeight: '700' },
  indicator: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, borderRadius: 2, backgroundColor: c.primary },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 12, paddingBottom: 24 },
  dayTitle: { color: '#101432', fontSize: 18, fontWeight: '800', marginTop: 16, marginBottom: 10 },
  demoNote: { color: c.secondary, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 20 },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 16, gap: 12 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: c.ink, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptyText: { color: c.secondary, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  reset: { minHeight: 44, justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.65 },
});
