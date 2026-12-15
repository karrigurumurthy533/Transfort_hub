import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { router, type Href } from 'expo-router';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const notifications = [
  { id: 'order-assigned', category: 'orders', icon: { ios: 'cart.fill', android: 'shopping_cart', web: 'shopping_cart' }, color: colors.brandRed, background: '#FFE4E9', title: 'New order assigned', message: 'Order #ZP78456339 is ready for pickup.', time: '10 min ago', unread: true },
  { id: 'document-update', category: 'system', icon: { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }, color: colors.brandRed, background: '#FFE4E9', title: 'Document verified', message: 'Your vehicle registration has been verified.', time: '1 hour ago', unread: true },
  { id: 'payout', category: 'system', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' }, color: '#1769D2', background: '#E3F0FF', title: 'Payout processed', message: 'Your latest delivery payout has been processed.', time: 'Yesterday', unread: false },
  { id: 'profile', category: 'system', icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }, color: '#1769D2', background: '#E3F0FF', title: 'Profile reminder', message: 'Review your profile information to keep it up to date.', time: '2 days ago', unread: false },
] as const;

type Filter = 'all' | 'orders' | 'system' | 'offers';

const filters: { id: Filter; title: string }[] = [
  { id: 'all', title: 'All' },
  { id: 'orders', title: 'Orders' },
  { id: 'system', title: 'System' },
  { id: 'offers', title: 'Offers' },
];

const bottomTabs = [
  { title: 'Home', icon: { ios: 'house.fill', android: 'home', web: 'home' }, route: '/(driver)/(tabs)' },
  { title: 'Earnings', icon: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' }, route: '/(driver)/(tabs)/earnings' },
  { title: 'Notifications', icon: { ios: 'bell.fill', android: 'notifications', web: 'notifications' }, route: null },
  { title: 'Profile', icon: { ios: 'person.fill', android: 'person', web: 'person' }, route: '/(driver)/(tabs)/profile' },
] as const;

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
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.headerButton}>
            <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor="#171923" size={22} />
          </Pressable>
          <AppText style={styles.headerTitle}>Notifications</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="Notification settings" onPress={() => router.push('/(driver)/(tabs)/settings')} style={styles.headerButton}>
            <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} tintColor="#171923" size={22} />
          </Pressable>
        </View>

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
              <View style={styles.emptyIcon}><SymbolView name={{ ios: 'bell.slash', android: 'notifications_off', web: 'notifications_off' }} tintColor={colors.brandRed} size={27} /></View>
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
                <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.brandRed} size={19} />
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.bottomBar}>
          {bottomTabs.map((tab) => {
            const selected = tab.title === 'Notifications';
            return (
              <Pressable key={tab.title} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => tab.route && router.navigate(tab.route as Href)} style={styles.bottomTab}>
                <SymbolView name={tab.icon} tintColor={selected ? colors.brandRed : '#53556E'} size={23} />
                <AppText style={[styles.bottomLabel, selected && styles.bottomLabelActive]}>{tab.title}</AppText>
                {selected ? <View style={styles.activeTabLine} /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  screen: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', backgroundColor: colors.white },
  header: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  headerButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.white },
  headerTitle: { position: 'absolute', left: 62, right: 62, textAlign: 'center', color: '#171923', fontSize: 21, lineHeight: 27, fontWeight: '800' },
  filterList: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 15 },
  filterChip: { flex: 1, minWidth: 0, minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderRadius: 24, backgroundColor: '#FCECF0' },
  filterChipActive: { backgroundColor: colors.brandRed },
  filterText: { color: '#25283A', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  filterTextActive: { color: colors.white },
  listHeading: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 19 },
  unreadLabel: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  unreadIndicator: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.brandRed },
  unreadText: { color: '#34364B', fontSize: 12, fontWeight: '700' },
  markAll: { color: colors.brandRedDark, fontSize: 12, fontWeight: '700' },
  markAllDisabled: { color: '#A6A8B2' },
  list: { flex: 1 },
  listContent: { gap: 10, paddingHorizontal: 16, paddingTop: 3, paddingBottom: 15 },
  notificationCard: { minHeight: 91, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderRadius: 20, borderWidth: 1, borderColor: '#ECECF2', backgroundColor: colors.white },
  notificationCardUnread: { backgroundColor: '#FCECF0', borderColor: '#FCECF0' },
  notificationIcon: { position: 'relative', width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 29 },
  iconUnreadDot: { position: 'absolute', top: -1, right: -1, width: 12, height: 12, borderRadius: 7, backgroundColor: colors.brandRed, borderWidth: 2, borderColor: colors.white },
  notificationCopy: { flex: 1, minWidth: 0, gap: 5 },
  notificationTitleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 7 },
  notificationTitle: { flex: 1, minWidth: 0, color: '#171923', fontSize: 15, lineHeight: 20, fontWeight: '600' },
  notificationTitleUnread: { fontWeight: '800' },
  notificationTime: { color: '#53556E', fontSize: 10, lineHeight: 15, fontWeight: '500' },
  notificationMessage: { color: '#43465E', fontSize: 13, lineHeight: 18 },
  emptyState: { alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 50 },
  emptyIcon: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 29, backgroundColor: '#FFF0F3' },
  emptyTitle: { color: '#171923', fontSize: 16, fontWeight: '700' },
  emptyCopy: { color: '#73798A', fontSize: 13, textAlign: 'center' },
  bottomBar: { minHeight: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: '#ECEEF3', backgroundColor: colors.white },
  bottomTab: { position: 'relative', flex: 1, height: 66, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bottomLabel: { color: '#53556E', fontSize: 10, lineHeight: 13, fontWeight: '500' },
  bottomLabelActive: { color: colors.brandRed, fontWeight: '700' },
  activeTabLine: { position: 'absolute', bottom: 0, width: '78%', height: 3, borderRadius: 2, backgroundColor: colors.brandRed },
});