import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { useAuth } from '@/core/auth/auth-provider';
import { listAssignedDriverOrders } from '@/features/tracking/driver-orders-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const weeklyTarget = 18;
const tiers = [{ target: 10, reward: '₹1,500 Bonus' }, { target: 15, reward: '₹3,000 Bonus' }, { target: 18, reward: '₹5,000 Bonus' }] as const;

function getIndiaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return part('year') + '-' + part('month') + '-' + part('day');
}
function formatOrderDate(value?: string) {
  if (!value) return 'Recently completed';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently completed' : new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }).format(date);
}

export default function IncentivesScreen() {
  const { accessToken } = useAuth();
  const { data: orders = [], isLoading } = useQuery({ queryKey: ['driver-orders'], queryFn: listAssignedDriverOrders, enabled: Boolean(accessToken), refetchInterval: 10_000 });
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const dayNumber = ({ Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 } as Record<string, number>)[value('weekday')] ?? 1;
  const indiaMidnight = new Date(getIndiaDate(now) + 'T00:00:00+05:30');
  const weekStart = indiaMidnight.getTime() - (dayNumber - 1) * 86400000;
  const completedThisWeek = orders.filter((order) => {
    const completedAt = order.tracking_stopped_at || order.approved_at;
    if (order.tracking_status !== 'COMPLETED' || !completedAt) return false;
    const completedTime = new Date(completedAt).getTime();
    return completedTime >= weekStart && completedTime <= now.getTime();
  }).length;
  const progress = Math.min(Math.round((completedThisWeek / weeklyTarget) * 100), 100);
  const remaining = Math.max(weeklyTarget - completedThisWeek, 0);
  const completedOrders = orders.filter((order) => order.tracking_status === 'COMPLETED');
  const recentOrders = [...completedOrders].sort((a, b) => new Date(b.tracking_stopped_at || b.approved_at || 0).getTime() - new Date(a.tracking_stopped_at || a.approved_at || 0).getTime()).slice(0, 5);

  return (
    <AppScreen backgroundColor={colors.white} safeAreaColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.xl, backgroundColor: '#F5F8FC' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F8FC' }} fixedHeader={<DriverHeader mode="back" rightAction="notifications" title="Driver Incentives" />}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.md }}>
        <View style={{ padding: spacing.sm, borderRadius: 18, backgroundColor: '#101F42', elevation: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <SymbolView name={{ ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' }} tintColor="#F2B33D" size={22} />
              <AppText numberOfLines={1} style={{ color: colors.white, fontSize: 13, fontWeight: '700' }}>WEEKLY TARGET: {isLoading ? '—' : completedThisWeek} / {weeklyTarget} ORDERS</AppText>
            </View>
            <View style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 18, backgroundColor: '#403A31' }}><AppText style={{ color: '#F2B33D', fontSize: 10, fontWeight: '700' }}>Active Target</AppText></View>
          </View>
          <AppText style={{ marginTop: 9, color: '#F2A51A', fontSize: 22, lineHeight: 27, fontWeight: '800' }}>₹5,000 Target Bonus</AppText>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <AppText style={{ color: '#E1E6EF', fontSize: 12 }}>{isLoading ? 'Updating weekly progress...' : completedThisWeek + ' / ' + weeklyTarget + ' Orders Completed'}</AppText>
            <AppText style={{ color: '#F2B33D', fontSize: 13, fontWeight: '700' }}>{isLoading ? '—' : progress + '%'}</AppText>
          </View>
          <View style={{ height: 16, marginTop: 7, position: 'relative', justifyContent: 'center' }}>
            <View style={{ height: 8, borderRadius: 8, backgroundColor: '#35415A' }}><View style={{ width: progress + '%', height: 8, borderRadius: 8, backgroundColor: '#F2A51A' }} /></View>
            {[10, 15, 18].map((milestone) => <View key={milestone} style={{ position: 'absolute', left: (milestone / weeklyTarget * 100) + '%', top: 1, width: 13, height: 13, marginLeft: -6, borderRadius: 7, borderWidth: completedThisWeek >= milestone ? 0 : 2, borderColor: '#101F42', backgroundColor: completedThisWeek >= milestone ? '#F2A51A' : '#35415A' }} />)}
            <View style={{ position: 'absolute', left: progress + '%', top: 0, width: 15, height: 15, marginLeft: -7, borderRadius: 8, borderWidth: 2, borderColor: colors.white, backgroundColor: '#F2A51A' }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}>
            {[10, 15, 18].map((tier) => <AppText key={tier} style={{ color: completedThisWeek >= tier ? '#F2B33D' : '#C5CBD7', fontSize: 10 }}>{tier}{tier === completedThisWeek ? ' · Current' : ''}</AppText>)}
          </View>
          <AppText style={{ marginTop: 9, color: '#C5CBD7', fontSize: 11, lineHeight: 16 }}>{isLoading ? 'Loading completed orders...' : remaining > 0 ? remaining + ' more orders to unlock ₹5,000 bonus · Closes Sunday' : 'Weekly target completed · ₹5,000 bonus tier reached'}</AppText>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 2 }}>
          <AppText style={{ flex: 1, color: '#101F42', fontSize: 18, fontWeight: '700' }}>Incentive Tiers</AppText>
          <SymbolView name={{ ios: 'info.circle', android: 'info', web: 'info' }} tintColor="#7A8494" size={17} />
        </View>
        <View style={{ gap: 9 }}>
          {tiers.map((tier, index) => {
            const unlocked = completedThisWeek >= tier.target;
            const inProgress = !unlocked && (index === 0 || completedThisWeek >= tiers[index - 1].target);
            const label = unlocked ? 'Unlocked' : inProgress ? 'In Progress' : 'Locked';
            const tone = unlocked ? '#DDF5E7' : inProgress ? '#FFF0D2' : '#ECEEF2';
            const textColor = unlocked ? '#21834D' : inProgress ? '#96641A' : '#667080';
            return <View key={tier.target} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 1 }}>
              <AppText style={{ flex: 1, color: '#101F42', fontSize: 12, fontWeight: '600' }}>{tier.target} Orders Completed</AppText>
              <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor="#9AA3B0" size={15} />
              <AppText style={{ flex: 1, color: '#C58D27', fontSize: 12, fontWeight: '700' }}>{tier.reward}</AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 16, backgroundColor: tone }}>{label === 'Locked' ? <SymbolView name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }} tintColor={textColor} size={12} /> : null}<AppText style={{ color: textColor, fontSize: 9, fontWeight: '700' }}>{label}</AppText></View>
            </View>;
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
          <AppText style={{ color: '#101F42', fontSize: 17, fontWeight: '700' }}>Recent Incentives Collected</AppText>
          <Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/(tabs)/trips')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <AppText style={{ color: '#C58D27', fontSize: 12, fontWeight: '700' }}>View History</AppText>
            <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor="#C58D27" size={14} />
          </Pressable>
        </View>
        <View style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 1 }}>
          <SymbolView name={{ ios: 'dollarsign.circle', android: 'payments', web: 'payments' }} tintColor="#596579" size={23} />
          <View style={{ flex: 1 }}><AppText style={{ color: '#101F42', fontSize: 12, fontWeight: '700' }}>{isLoading ? 'Orders completed' : completedOrders.length + ' orders completed'}</AppText><AppText style={{ color: '#687080', fontSize: 10 }}>Amount collected</AppText></View>
          <AppText style={{ color: '#687080', fontSize: 12, fontWeight: '700' }}>{isLoading ? '-' : 'Unavailable'}</AppText>
        </View>
        {recentOrders.length ? recentOrders.map((order) => (
          <Pressable key={order._id} accessibilityRole="button" onPress={() => router.push({ pathname: '/(driver)/(tabs)/live-tracking', params: { tripId: order._id } })} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 1 }}>
            <SymbolView name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }} tintColor="#5B6576" size={21} />
            <AppText numberOfLines={1} style={{ flex: 1, color: '#374151', fontSize: 12 }}>#{order.external_order_id || order.order_id} · {formatOrderDate(order.tracking_stopped_at || order.approved_at)} · Completed</AppText>
            <AppText style={{ color: '#687080', fontSize: 12, fontWeight: '700' }}>-</AppText>
          </Pressable>
        )) : <View style={{ padding: spacing.md, alignItems: 'center', borderRadius: 14, backgroundColor: colors.white }}><AppText variant="caption" muted>{isLoading ? 'Loading completed orders...' : 'No completed orders yet.'}</AppText></View>}
      </View>
    </AppScreen>
  );
}
