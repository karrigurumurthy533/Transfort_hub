import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const notifications = [
  { id: 'order-assigned', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }, title: 'New order assigned', message: 'Order #ZP78456339 is ready for pickup.', time: '10 min ago', unread: true },
  { id: 'document-update', icon: { ios: 'doc.text.fill', android: 'description', web: 'description' }, title: 'Document verified', message: 'Your vehicle registration has been verified.', time: '1 hour ago', unread: true },
  { id: 'payout', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' }, title: 'Payout processed', message: 'Your latest delivery payout has been processed.', time: 'Yesterday', unread: false },
  { id: 'profile', icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }, title: 'Profile reminder', message: 'Review your profile information to keep it up to date.', time: '2 days ago', unread: false },
] as const;

export default function DriverNotificationsScreen() {
  const [readIds, setReadIds] = useState<string[]>([]);
  const unreadCount = notifications.filter((notification) => notification.unread && !readIds.includes(notification.id)).length;
  const markAllRead = () => setReadIds(notifications.map((notification) => notification.id));
  return <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}><SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} /></Pressable>
      <View style={{ flex: 1 }}><AppText variant="eyebrow" style={{ color: colors.goldSoft }}>UPDATES</AppText><AppText variant="title" style={{ color: colors.white }}>Notifications</AppText></View>
      {unreadCount > 0 ? <View style={{ minWidth: 26, height: 26, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.gold }}><AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '700' }}>{unreadCount}</AppText></View> : null}
    </View>
    <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View style={{ gap: 2 }}><AppText variant="subtitle" style={{ color: colors.primaryDark }}>Recent updates</AppText><AppText variant="caption" muted>Order and account activity</AppText></View><Pressable accessibilityRole="button" disabled={unreadCount === 0} onPress={markAllRead}><AppText variant="caption" style={{ color: unreadCount > 0 ? colors.primary : colors.textMuted, fontWeight: '700' }}>Mark all read</AppText></Pressable></View>
      <AppText variant="caption" style={{ color: colors.textMuted, fontWeight: '700' }}>TODAY</AppText>
      {notifications.slice(0, 2).map((notification) => {
        const unread = notification.unread && !readIds.includes(notification.id);
        return <Pressable key={notification.id} accessibilityRole="button" onPress={() => setReadIds((current) => current.includes(notification.id) ? current : [...current, notification.id])}>
          <SurfaceCard style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.sm, backgroundColor: unread ? colors.goldLight : colors.surface, borderColor: unread ? colors.goldSoft : colors.border }}>
            <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.surface }}><SymbolView name={notification.icon} tintColor={colors.primary} size={20} /></View>
            <View style={{ flex: 1, gap: 3 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}><AppText variant="label" style={{ flex: 1, color: colors.primaryDark }}>{notification.title}</AppText>{unread ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary }} /> : null}</View><AppText variant="caption" muted>{notification.message}</AppText><AppText variant="caption" style={{ color: colors.textMuted, fontSize: 11 }}>{notification.time}</AppText></View>
          </SurfaceCard>
        </Pressable>;
      })}
      <AppText variant="caption" style={{ color: colors.textMuted, fontWeight: '700' }}>EARLIER</AppText>
      {notifications.slice(2).map((notification) => <SurfaceCard key={notification.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.sm }}>
        <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.goldLight }}><SymbolView name={notification.icon} tintColor={colors.primary} size={20} /></View>
        <View style={{ flex: 1, gap: 3 }}><AppText variant="label" style={{ color: colors.primaryDark }}>{notification.title}</AppText><AppText variant="caption" muted>{notification.message}</AppText><AppText variant="caption" style={{ color: colors.textMuted, fontSize: 11 }}>{notification.time}</AppText></View>
      </SurfaceCard>)}
    </View>
  </AppScreen>;
}
