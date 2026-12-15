import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppText } from '@/shared/components/app-text';
import { listAssignedDriverOrders, respondToAssignedDriverOrder, type AssignedDriverOrder } from '@/features/tracking/driver-orders-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const noOrders: AssignedDriverOrder[] = [];

export function NewOrderAssignmentDrawer({ enabled }: { enabled: boolean }) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['driver-orders'],
    queryFn: listAssignedDriverOrders,
    enabled,
    refetchInterval: enabled ? 10_000 : false,
  });
  const orders = data ?? noOrders;
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const knownOrderIds = useRef(new Set<string>());
  const handledOrderIds = useRef(new Set<string>());
  const hasInitialOrderList = useRef(false);

  useEffect(() => {
    if (!enabled || isLoading || activeOrderId) return;

    let nextOrder = orders.find((order) =>
      order.driver_response_status === 'PENDING' && !handledOrderIds.current.has(order._id),
    );
    if (!nextOrder && hasInitialOrderList.current) {
      nextOrder = orders.find((order) =>
        !knownOrderIds.current.has(order._id) && order.driver_response_status !== 'REJECTED',
      );
    }

    for (const order of orders) knownOrderIds.current.add(order._id);
    hasInitialOrderList.current = true;

    if (nextOrder) {
      handledOrderIds.current.add(nextOrder._id);
      setActiveOrderId(nextOrder._id);
    }
  }, [activeOrderId, enabled, isLoading, orders]);

  const activeOrder = orders.find((order) => order._id === activeOrderId) ?? null;
  const respondMutation = useMutation({
    mutationFn: ({ orderId, response }: { orderId: string; response: 'ACCEPTED' | 'REJECTED' }) =>
      respondToAssignedDriverOrder(orderId, response),
    onSuccess: async () => {
      setActiveOrderId(null);
      await queryClient.invalidateQueries({ queryKey: ['driver-orders'] });
    },
  });

  return (
    <Modal visible={Boolean(activeOrder)} transparent animationType="slide" onRequestClose={() => setActiveOrderId(null)}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss new order notice"
          onPress={() => setActiveOrderId(null)}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20,24,34,0.5)' }}
        />
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.md, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: '#F5F6F8' }}>
          <View style={{ width: 42, height: 4, alignSelf: 'center', borderRadius: 2, backgroundColor: '#D1D5DC' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: 20, backgroundColor: '#167A55' }}>
            <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)' }}>
              <SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={colors.white} size={24} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText style={{ color: '#FFE3E6', fontSize: 10, fontWeight: '800', letterSpacing: 1.1 }}>NEW DELIVERY</AppText>
              <AppText style={{ color: colors.white, fontSize: 19, lineHeight: 23, fontWeight: '800' }}>Order assigned</AppText>
            </View>
            <View style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 11, backgroundColor: '#FFFFFF16' }}>
              <AppText numberOfLines={1} style={{ maxWidth: 92, color: colors.white, fontSize: 10, fontWeight: '700' }}>#{activeOrder?.external_order_id || activeOrder?.order_id}</AppText>
            </View>
          </View>
          <View style={{ gap: 14, padding: spacing.md, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: '#E7E9EE' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#FFF0F3' }}>
                <SymbolView name={{ ios: 'circle.fill', android: 'radio_button_checked', web: 'radio_button_checked' }} tintColor={colors.brandRed} size={12} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <AppText style={{ color: '#8A8F9C', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 }}>PICKUP</AppText>
                <AppText numberOfLines={2} style={{ color: '#252A38', fontSize: 12, lineHeight: 17, fontWeight: '600' }}>{activeOrder?.pickup_location || 'Pickup location unavailable'}</AppText>
              </View>
            </View>
            <View style={{ height: 1, marginLeft: 40, backgroundColor: '#ECEEF2' }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#F1F3F6' }}>
                <SymbolView name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} tintColor="#303747" size={16} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <AppText style={{ color: '#8A8F9C', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 }}>DROP-OFF</AppText>
                <AppText numberOfLines={2} style={{ color: '#252A38', fontSize: 12, lineHeight: 17, fontWeight: '600' }}>{activeOrder?.drop_location || 'Drop-off location unavailable'}</AppText>
              </View>
            </View>
          </View>
          <AppText variant="caption" muted style={{ textAlign: 'center' }}>Review this delivery and choose your response.</AppText>
          {respondMutation.error ? <AppText style={{ color: colors.danger, fontSize: 12, textAlign: 'center' }}>{respondMutation.error.message}</AppText> : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable
              accessibilityRole="button"
              disabled={!activeOrder || respondMutation.isPending}
              onPress={() => activeOrder && respondMutation.mutate({ orderId: activeOrder._id, response: 'REJECTED' })}
              style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: '#D9DCE3', backgroundColor: colors.white, opacity: respondMutation.isPending ? 0.6 : 1 }}
            >
              <AppText style={{ color: '#303747', fontSize: 14, fontWeight: '800' }}>Reject</AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!activeOrder || respondMutation.isPending}
              onPress={() => activeOrder && respondMutation.mutate({ orderId: activeOrder._id, response: 'ACCEPTED' })}
              style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: respondMutation.isPending ? '#E9949D' : colors.brandRed }}
            >
              <AppText style={{ color: colors.white, fontSize: 14, fontWeight: '800' }}>{respondMutation.isPending ? 'Please wait…' : 'Accept'}</AppText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
