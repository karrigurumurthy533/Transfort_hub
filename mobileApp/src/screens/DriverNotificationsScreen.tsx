import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const notifications = [
  { id: 'order-assigned', category: 'orders', icon: { ios: 'cube', android: 'deployed_code', web: 'deployed_code' }, color: '#101F42', background: '#E9EDF4', title: 'New order assigned', message: 'Order #ZP78456339 is ready for pickup.', time: '10 min ago', unread: true },
  { id: 'document-update', category: 'system', icon: { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }, color: '#101F42', background: '#E9EDF4', title: 'Document verified', message: 'Your vehicle registration has been verified.', time: '1 hour ago', unread: true },
  { id: 'payout', category: 'system', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' }, color: '#C58D27', background: '#FFF5DD', title: 'Payout processed', message: 'Your latest delivery payout has been processed.', time: 'Yesterday', unread: false },
  { id: 'profile', category: 'system', icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }, color: '#101F42', background: '#E9EDF4', title: 'Profile reminder', message: 'Review your profile information to keep it up to date.', time: '2 days ago', unread: false },
] as const;

type Filter = 'all' | 'orders' | 'system' | 'offers';

const filters: { id: Filter; title: string }[] = [
  { id: 'all', title: 'All' },
  { id: 'orders', title: 'Orders' },
  { id: 'system', title: 'System' },
  { id: 'offers', title: 'Offers' },
];

export default function DriverNotificationsScreen() {
  const [readIds, setReadIds] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState<Filter>('all');
  const unreadCount = notifications.filter((notification) => notification.unread && !readIds.includes(notification.id)).length;
  const visibleNotifications = notifications.filter((notification) => activeFilter === 'all' || notification.category === activeFilter);
  const countFor = (filter: Filter) => filter === 'all'
    ? notifications.length
    : notifications.filter((notification) => notification.category === filter).length;
  const markAllRead = () => setReadIds(notifications.map((notification) => notification.id));
  const markRead = (id: string) => setReadIds((current) => current.includes(id) ? current : [...current, id]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.screen}>
        <DriverHeader title="Notifications" />

        <View style={styles.filterList}>
          {filters.map((filter) => {
            const selected = activeFilter === filter.id;
            return (
              <Pressable key={filter.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setActiveFilter(filter.id)} style={[styles.filterChip, selected && styles.filterChipActive]}>
                <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={[styles.filterText, selected && styles.filterTextActive]}>{filter.title} ({countFor(filter.id)})</AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.listHeading}>
          <View style={styles.unreadLabel}>
            <View style={styles.unreadIndicator} />
            <AppText style={styles.unreadText}>{unreadCount ? unreadCount + ' unread' : 'All caught up'}</AppText>
          </View>
          <Pressable accessibilityRole="button" disabled={unreadCount === 0} onPress={markAllRead}>
            <AppText style={[styles.markAll, unreadCount === 0 && styles.markAllDisabled]}>Mark all read</AppText>
          </Pressable>
        </View>

        <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {visibleNotifications.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}><SymbolView name={{ ios: 'bell.slash', android: 'notifications_off', web: 'notifications_off' }} tintColor="#C58D27" size={27} /></View>
              <AppText style={styles.emptyTitle}>No notifications here</AppText>
              <AppText style={styles.emptyCopy}>New updates will appear in this category.</AppText>
            </View>
          ) : visibleNotifications.map((notification) => {
            const unread = notification.unread && !readIds.includes(notification.id);
            return (
              <Pressable key={notification.id} accessibilityRole="button" accessibilityState={{ selected: unread }} onPress={() => markRead(notification.id)} style={[styles.notificationCard, unread && styles.notificationCardUnread]}>
                <View style={[styles.notificationIcon, { backgroundColor: notification.background }]}>
                  <SymbolView name={notification.icon} tintColor={notification.color} size={23} />
                  {unread ? <View style={styles.iconUnreadDot} /> : null}
                </View>
                <View style={styles.notificationCopy}>
                  <View style={styles.notificationTitleRow}>
                    <AppText numberOfLines={1} style={[styles.notificationTitle, unread && styles.notificationTitleUnread]}>{notification.title}</AppText>
                    <AppText style={styles.notificationTime}>{notification.time}</AppText>
                  </View>
                  <AppText style={styles.notificationMessage}>{notification.message}</AppText>
                </View>
                <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor="#101F42" size={19} />
              </Pressable>
            );
          })}
        </ScrollView>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  screen: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', backgroundColor: colors.white },
  header: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  headerButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.white },
  headerTitle: { position: 'absolute', left: 62, right: 62, textAlign: 'center', color: '#101F42', fontSize: 21, lineHeight: 27, fontWeight: '800' },
  filterList: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 15 },
  filterChip: { flex: 1, minWidth: 0, minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderRadius: 24, backgroundColor: '#EEF2F8' },
  filterChipActive: { backgroundColor: '#101F42' },
  filterText: { color: '#4B5568', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  filterTextActive: { color: colors.white },
  listHeading: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 19 },
  unreadLabel: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  unreadIndicator: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#F2A51A' },
  unreadText: { color: '#101F42', fontSize: 12, fontWeight: '700' },
  markAll: { color: '#C58D27', fontSize: 12, fontWeight: '700' },
  markAllDisabled: { color: '#A6A8B2' },
  list: { flex: 1 },
  listContent: { gap: 10, paddingHorizontal: 16, paddingTop: 3, paddingBottom: 15 },
  notificationCard: { minHeight: 91, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderRadius: 20, borderWidth: 1, borderColor: '#ECECF2', backgroundColor: colors.white },
  notificationCardUnread: { backgroundColor: '#EEF2F8', borderColor: '#D9E1EE' },
  notificationIcon: { position: 'relative', width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 29 },
  iconUnreadDot: { position: 'absolute', top: -1, right: -1, width: 12, height: 12, borderRadius: 7, backgroundColor: '#F2A51A', borderWidth: 2, borderColor: colors.white },
  notificationCopy: { flex: 1, minWidth: 0, gap: 5 },
  notificationTitleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 7 },
  notificationTitle: { flex: 1, minWidth: 0, color: '#101F42', fontSize: 15, lineHeight: 20, fontWeight: '600' },
  notificationTitleUnread: { fontWeight: '800' },
  notificationTime: { color: '#687080', fontSize: 10, lineHeight: 15, fontWeight: '500' },
  notificationMessage: { color: '#4B5568', fontSize: 13, lineHeight: 18 },
  emptyState: { alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 50 },
  emptyIcon: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 29, backgroundColor: '#FFF5DD' },
  emptyTitle: { color: '#101F42', fontSize: 16, fontWeight: '700' },
  emptyCopy: { color: '#687080', fontSize: 13, textAlign: 'center' },
  bottomBar: { minHeight: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: '#ECEEF3', backgroundColor: colors.white },
  bottomTab: { position: 'relative', flex: 1, height: 66, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bottomLabel: { color: '#687080', fontSize: 10, lineHeight: 13, fontWeight: '500' },
  bottomLabelActive: { color: '#101F42', fontWeight: '700' },
  activeTabLine: { position: 'absolute', bottom: 0, width: '78%', height: 3, borderRadius: 2, backgroundColor: '#101F42' },
});