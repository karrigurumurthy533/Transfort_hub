import { useState } from 'react';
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

const filters = ['All', 'Completed', 'Cancelled'] as const;
type HistoryFilter = (typeof filters)[number];
type TripOrder = {
  key: string;
  id: string;
  provider: string;
  date: string;
  time: string;
  items: number;
  status: 'Completed' | 'In Transit' | 'Assigned' | 'Cancelled';
  pickup: string;
  drop: string;
};

function statusTone(status: string): 'success' | 'warning' | 'danger' {
  if (status === 'Completed') return 'success';
  if (status === 'Cancelled') return 'danger';
  return 'warning';
}

export default function TripsScreen() {
  const { accessToken } = useAuth();
  const { data: assignedOrders = [], isLoading: ordersLoading, isError: ordersError, refetch } = useQuery({
    queryKey: ['driver-orders'],
    queryFn: listAssignedDriverOrders,
    enabled: Boolean(accessToken),
    refetchInterval: 10_000,
  });
  const [selected, setSelected] = useState<HistoryFilter>('All');
  const orders: TripOrder[] = assignedOrders
    .filter((order) => Boolean(order && typeof order === 'object' && (order.external_order_id || order.order_id || order._id)))
    .map((order, index) => {
      const status = order.tracking_status === 'COMPLETED' ? 'Completed'
        : order.tracking_status === 'CANCELLED' ? 'Cancelled'
        : order.tracking_status === 'ACTIVE' ? 'In Transit' : 'Assigned';
      const assignedAt = order.approved_at ? new Date(order.approved_at) : null;
      const validDate = assignedAt !== null && !Number.isNaN(assignedAt.getTime());
      return {
        key: String(order._id || (String(order.external_order_id || order.order_id) + '-' + index)),
        id: String(order.external_order_id || order.order_id || order._id),
        provider: order.provider === 'CEMENT_FACTORY' ? 'Cement factory' : 'D-Mart',
        date: validDate && assignedAt ? assignedAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recently assigned',
        time: validDate && assignedAt ? assignedAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '',
        items: Array.isArray(order.items) ? order.items.length : 0,
        pickup: order.pickup_location || 'Pickup unavailable',
        drop: order.drop_location || 'Drop-off unavailable',
        status,
      };
    });
  const visibleOrders = selected === 'All' ? orders : orders.filter((order) => order.status === selected);
  return (
    <AppScreen backgroundColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }} fixedHeader={<DriverHeader mode="back" rightAction="notifications" title="Order History" />}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm, backgroundColor: '#F6F7FB', gap: spacing.md }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { title: 'Total Orders', value: orders.length, icon: { ios: 'cube', android: 'deployed_code', web: 'deployed_code' } as const, color: '#B98B2F' },
            { title: 'Completed', value: orders.filter((order) => order.status === 'Completed').length, icon: { ios: 'checkmark.circle', android: 'task_alt', web: 'task_alt' } as const, color: '#101F42' },
            { title: 'Active', value: orders.filter((order) => order.status === 'Assigned' || order.status === 'In Transit').length, icon: { ios: 'truck.box', android: 'local_shipping', web: 'local_shipping' } as const, color: '#B98B2F' },
          ].map((metric) => <View key={metric.title} style={{ flex: 1, minWidth: 0, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 1 }}>
            <SymbolView name={metric.icon} tintColor={metric.color} size={24} />
            <View style={{ flex: 1, minWidth: 0 }}><AppText numberOfLines={1} style={{ color: '#555D6B', fontSize: 10 }}>{metric.title}</AppText><AppText style={{ color: '#101F42', fontSize: 17, lineHeight: 22, fontWeight: '700' }}>{metric.value}</AppText></View>
          </View>)}
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md, gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', padding: 4, borderRadius: 15, backgroundColor: '#ECEEF5', gap: 3 }}>
          {filters.map((filter) => (
            <Pressable key={filter} accessibilityRole="button" accessibilityState={{ selected: selected === filter }} onPress={() => setSelected(filter)} style={{ flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: selected === filter ? '#101F42' : 'transparent' }}>
              <AppText numberOfLines={1} style={{ color: selected === filter ? colors.white : '#5F6679', fontSize: 11, fontWeight: '700' }}>{filter} ({filter === 'All' ? orders.length : orders.filter((order) => order.status === filter).length})</AppText>
            </Pressable>
          ))}
        </View>

        {ordersError ? <Pressable accessibilityRole="button" onPress={() => void refetch()} style={{ padding: spacing.md, alignItems: 'center' }}><AppText style={{ color: '#C62836', fontSize: 12 }}>Could not load orders. Tap to retry.</AppText></Pressable> : null}
        {ordersLoading && orders.length === 0 ? <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}><AppText style={{ color: '#687084', fontSize: 12 }}>Loading your orders…</AppText></View> : null}
        {visibleOrders.map((order) => (
          <Pressable key={order.key} accessibilityRole="button" onPress={() => router.push({ pathname: '/(driver)/(tabs)/live-tracking', params: { tripId: order.key } })} style={{ padding: spacing.md, gap: spacing.xs, borderRadius: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs }}>
              <AppText numberOfLines={1} style={{ flex: 1, color: '#101F42', fontSize: 16, lineHeight: 21, fontWeight: '700' }}>{order.id}</AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 18, backgroundColor: statusTone(order.status) === 'success' ? '#DDF5E7' : statusTone(order.status) === 'danger' ? '#FCE6E8' : '#E7EDFF' }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: statusTone(order.status) === 'success' ? '#168447' : statusTone(order.status) === 'danger' ? '#C62836' : '#365FB5' }} />
                <AppText style={{ color: statusTone(order.status) === 'success' ? '#168447' : statusTone(order.status) === 'danger' ? '#C62836' : '#365FB5', fontSize: 11, fontWeight: '700' }}>{order.status}</AppText>
              </View>
            </View>
            <AppText style={{ color: '#555D6B', fontSize: 12 }}>{order.date}{order.time ? ' \u00b7 ' + order.time : ''}</AppText>
            <AppText style={{ color: '#365FB5', fontSize: 11, fontWeight: '700' }}>{order.provider} vehicle</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3 }}>
              <SymbolView name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} tintColor="#101F42" size={19} />
              <AppText numberOfLines={2} style={{ flex: 1, color: '#101F42', fontSize: 14, lineHeight: 19, fontWeight: '600' }}>{order.pickup} &rarr; {order.drop}</AppText>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <SymbolView name={{ ios: 'truck.box', android: 'local_shipping', web: 'local_shipping' }} tintColor="#B98B2F" size={17} />
              <AppText style={{ flex: 1, color: '#555D6B', fontSize: 12 }}>{order.items} items</AppText>
            </View>
            <View style={{ marginTop: 3, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: '#ECEEF3', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5 }}>
              <AppText style={{ color: '#A77724', fontSize: 12, fontWeight: '700' }}>View Details</AppText>
              <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor="#A77724" size={14} />
            </View>
          </Pressable>
        ))}

        {visibleOrders.length === 0 ? <View style={{ alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.xs }}><AppText style={{ color: '#252A40', fontWeight: '700' }}>No orders in this filter</AppText><AppText style={{ color: '#687084', fontSize: 12 }}>Try a different order status.</AppText></View> : null}
      </View>
    </AppScreen>
  );
}
