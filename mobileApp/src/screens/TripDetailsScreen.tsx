import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@/store';
import { cancelOrder, startOrder } from '@/store/slices/order-flow-slice';
import { listAssignedDriverOrders } from '@/features/tracking/driver-orders-api';
import { stopTracking } from '@/services/tracking-service';
import { useQuery } from '@tanstack/react-query';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ minHeight: 31, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xxs, paddingHorizontal: spacing.xxs, paddingVertical: 1, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <AppText variant="caption" muted style={{ fontSize: 11, lineHeight: 14 }}>{label}</AppText>
      <AppText variant="label" style={{ flexShrink: 1, color: colors.primaryDark, fontSize: 12, lineHeight: 15, fontWeight: '700', textAlign: 'right' }}>{value}</AppText>
    </View>
  );
}

export default function TripDetailsScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const orderId = typeof tripId === 'string' ? tripId : '';
  const { data: assignedOrders = [] } = useQuery({ queryKey: ['driver-orders'], queryFn: listAssignedDriverOrders, enabled: Boolean(orderId), refetchInterval: 30_000 });
  const order = assignedOrders.find((item) => item._id === orderId);
  const dispatch = useDispatch<AppDispatch>();
  const status = useSelector((state: RootState) => state.orderFlow.statuses[orderId]);
  const [pickupPhotos, setPickupPhotos] = useState<string[]>([]);
  const [choosingPhotos, setChoosingPhotos] = useState(false);

  const choosePickupPhotos = async () => {
    setChoosingPhotos(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access to add pickup photos.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 6, quality: 0.85 });
      if (!result.canceled) setPickupPhotos((current) => Array.from(new Set([...current, ...result.assets.map((asset) => asset.uri)])));
    } catch {
      Alert.alert('Could not open photos', 'Please try selecting the pickup photos again.');
    } finally {
      setChoosingPhotos(false);
    }
  };

  const cancelDelivery = () => {
    Alert.alert('Cancel order?', 'Are you sure you want to cancel this order?', [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => { void stopTracking(orderId, 'CANCELLED').then(() => dispatch(cancelOrder(orderId))).catch((error: unknown) => Alert.alert('Could not cancel order', error instanceof Error ? error.message : 'Please try again.')); } },
    ]);
  };
  const startDelivery = () => {
    if (pickupPhotos.length === 0) {
      Alert.alert('Pickup photos required', 'Add at least one pickup photo before starting this delivery.');
      return;
    }
    dispatch(startOrder(orderId));
    router.push({ pathname: '/(driver)/(tabs)/live-tracking', params: { tripId: orderId } });
  };

  return (
    <AppScreen backgroundColor={colors.surface} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.lg }} contentStyle={{ gap: spacing.xxs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.goldLight }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.primaryDark} size={18} />
        </Pressable>
        <AppText variant="title" style={{ color: colors.primaryDark, fontSize: 21, lineHeight: 26 }}>{order?.unit_id || 'Assigned delivery'}</AppText>
      </View>

      <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: 16, borderColor: colors.goldSoft, marginTop: spacing.sm }}>
        <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.goldLight }}>
          <SymbolView name={{ ios: 'cart.fill', android: 'shopping_cart', web: 'shopping_cart' }} tintColor={colors.primary} size={21} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: spacing.xxs }}>
          <AppText variant="heading" numberOfLines={1} style={{ color: colors.primaryDark, fontSize: 17, lineHeight: 21 }}>Order #{order?.external_order_id || orderId || '?'}</AppText>
          <AppText variant="caption" muted style={{ fontSize: 12, lineHeight: 15 }}>09:00 AM · Madhapur store · 12 orders</AppText>
        </View>
        <StatusPill label={status ?? 'Upcoming'} status={status === 'Completed' ? 'success' : status ? 'warning' : 'warning'} />
      </SurfaceCard>

      <AppText variant="heading" style={{ color: colors.primaryDark, fontSize: 15, lineHeight: 19 }}>Order details</AppText>
      <SurfaceCard style={{ paddingHorizontal: spacing.xxs, paddingVertical: 0, borderRadius: 10 }}>
        <DetailRow label="Orders" value="12" />
        <DetailRow label="Pickup" value={order?.pickup_location || 'Pickup address unavailable'} />
        <DetailRow label="Drop" value={order?.drop_location || 'Destination address unavailable'} />
        <DetailRow label="Distance" value="9.4 km" />
        <View style={{ minHeight: 31, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xxs, paddingHorizontal: spacing.xxs, paddingVertical: 1 }}>
          <AppText variant="caption" muted style={{ fontSize: 11, lineHeight: 14 }}>Payout</AppText>
          <AppText variant="label" style={{ flexShrink: 1, color: colors.primaryDark, fontSize: 12, lineHeight: 15, fontWeight: '700', textAlign: 'right' }}>{String.fromCharCode(0x20B9) + '540'}</AppText>
        </View>
      </SurfaceCard>

      <AppText variant="heading" style={{ color: colors.primaryDark, fontSize: 15, lineHeight: 19, marginTop: spacing.xxs }}>Vehicle details</AppText>
      <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: 15 }}>
        <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.goldLight }}>
          <SymbolView name={{ ios: 'scooter', android: 'two_wheeler', web: 'two_wheeler' }} tintColor={colors.primary} size={21} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label" style={{ color: colors.primaryDark, fontSize: 15, lineHeight: 19, fontWeight: '700' }}>Honda Activa</AppText>
          <AppText variant="caption" muted style={{ fontSize: 12, lineHeight: 15 }}>TS09 EA 4521 · Petrol</AppText>
        </View>
        <StatusPill label="RC ?" status="success" />
      </SurfaceCard>

      <View style={{ gap: spacing.xxs, marginTop: spacing.xxs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ gap: 2 }}>
            <AppText variant="heading" style={{ color: colors.primaryDark, fontSize: 15, lineHeight: 19 }}>Pickup photos</AppText>
            <AppText variant="caption" muted style={{ fontSize: 11, lineHeight: 14 }}>Add photos before starting the delivery.</AppText>
          </View>
          <StatusPill label={pickupPhotos.length > 0 ? pickupPhotos.length + ' added' : 'Required'} status={pickupPhotos.length > 0 ? 'success' : 'warning'} />
        </View>
        <SurfaceCard style={{ gap: spacing.xs, padding: spacing.xs, borderRadius: 13 }}>
          {pickupPhotos.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {pickupPhotos.map((uri) => <Image key={uri} source={{ uri }} contentFit="cover" style={{ width: 56, height: 56, borderRadius: 10 }} />)}
            </View>
          ) : (
            <View style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.gold, backgroundColor: colors.goldLight }}>
              <SymbolView name={{ ios: 'photo.badge.plus', android: 'add_a_photo', web: 'add_a_photo' }} tintColor={colors.primary} size={17} />
              <AppText variant="caption" style={{ color: colors.primaryDark, fontSize: 11, lineHeight: 14, fontWeight: '600' }}>No pickup photos added</AppText>
            </View>
          )}
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: choosingPhotos }} disabled={choosingPhotos} onPress={() => void choosePickupPhotos()} style={({ pressed }) => ({ minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, borderRadius: 10, backgroundColor: pressed ? colors.goldLight : colors.surface, borderWidth: 1, borderColor: colors.primary })}>
            <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={colors.primary} size={15} />
            <AppText variant="label" style={{ color: colors.primary, fontSize: 13 }}>{choosingPhotos ? 'Opening photos…' : 'Add pickup photos'}</AppText>
          </Pressable>
        </SurfaceCard>
      </View>

      <Pressable accessibilityRole="button" accessibilityState={{ disabled: pickupPhotos.length === 0 }} disabled={pickupPhotos.length === 0} onPress={startDelivery} style={({ pressed }) => ({ minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: pickupPhotos.length === 0 ? colors.goldSoft : pressed ? colors.primaryDark : colors.primary })}>
        <AppText variant="label" style={{ color: pickupPhotos.length === 0 ? colors.textMuted : colors.white, fontSize: 15, fontWeight: '700' }}>Start</AppText>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={cancelDelivery} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 13, borderWidth: 1, borderColor: colors.danger, backgroundColor: pressed ? '#FCEAEA' : colors.surface })}>
        <SymbolView name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }} tintColor={colors.danger} size={17} />
        <AppText variant="label" style={{ color: colors.danger, fontSize: 15, fontWeight: '700' }}>Cancel Order</AppText>
      </Pressable>
      {pickupPhotos.length === 0 ? <AppText variant="caption" muted style={{ textAlign: 'center', fontSize: 11, lineHeight: 14 }}>Add at least one pickup photo to enable Start.</AppText> : null}
    </AppScreen>
  );
}
