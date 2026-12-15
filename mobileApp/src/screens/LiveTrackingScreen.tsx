import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Linking, PanResponder, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppText } from '@/shared/components/app-text';
import { listAssignedDriverOrders, type AssignedDriverOrder } from '@/features/tracking/driver-orders-api';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { getDrivingRoute, getRouteProgress, type RouteProgress } from '@/features/tracking/routing-service';
import { TrackingMap } from '@/features/tracking/TrackingMap';
import { startTracking, stopTracking, subscribeTracking, type TrackingLocation } from '@/services/tracking-service';
import { colors } from '@/theme/colors';

const panelCollapsedHeight = 286;
const panelMaximumRatio = 0.66;
const panelColor = '#ffffff';
const ink = '#173246';
const mutedInk = '#71818a';
const lineColor = '#dce5e9';

function formatDistance(meters: number): string {
  if (!Number.isFinite(meters)) return '—';
  return meters < 1000 ? `${Math.max(0, Math.round(meters))} m` : `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes >= 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes} min`;
}

function formatTime(date?: string | null): string | null {
  if (!date || !Number.isFinite(Date.parse(date))) return null;
  return new Date(date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function statusLabel(status: AssignedDriverOrder['tracking_status']): string {
  if (status === 'ACTIVE') return 'In transit';
  if (status === 'COMPLETED') return 'Delivered';
  if (status === 'CANCELLED') return 'Cancelled';
  return 'Driver assigned';
}

function ActionButton({ icon, label, onPress, disabled = false }: { icon: string; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        height: 42,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        paddingHorizontal: 12,
        borderRadius: 14,
        backgroundColor: disabled ? '#e8eef0' : pressed ? colors.brandRedDark : colors.brandRed,
        opacity: disabled ? 0.55 : 1,
      })}
    >
      <SymbolView name={{ ios: icon === 'call' ? 'phone.fill' : 'bubble.left.fill', android: icon === 'call' ? 'call' : 'sms', web: icon === 'call' ? 'call' : 'sms' }} tintColor="#ffffff" size={17} />
      <AppText variant="caption" style={{ color: '#ffffff', fontWeight: '800' }}>{label}</AppText>
    </Pressable>
  );
}

function ProgressStep({ title, time, complete, current, first, last }: { title: string; time?: string | null; complete: boolean; current: boolean; first?: boolean; last?: boolean }) {
  return (
    <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
      <View style={{ width: '100%', height: 22, flexDirection: 'row', alignItems: 'center' }}>
        {first ? <View style={{ flex: 1 }} /> : <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: complete ? '#2e9b70' : lineColor }} />}
        <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderWidth: current ? 2 : 0, borderColor: '#a8d8c2', backgroundColor: complete ? '#2e9b70' : '#e8eef0' }}>
          {complete ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor="#ffffff" size={11} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: current ? '#2e9b70' : '#aab6bb' }} />}
        </View>
        {!last ? <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: complete && !current ? '#2e9b70' : lineColor }} /> : <View style={{ flex: 1 }} />}
      </View>
      <AppText numberOfLines={1} adjustsFontSizeToFit variant="caption" style={{ marginTop: 5, color: current || complete ? ink : mutedInk, fontSize: 9, fontWeight: current ? '800' : '600' }}>{title}</AppText>
      <AppText variant="caption" muted style={{ marginTop: 2, fontSize: 9 }}>{time || ' '}</AppText>
    </View>
  );
}

export default function LiveTrackingScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const { data: orders = [], isLoading } = useQuery({ queryKey: ['driver-orders'], queryFn: listAssignedDriverOrders, refetchInterval: 30_000 });
  const { data: driverProfile } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const order = useMemo(() => orders.find((item) => item._id === tripId)
    ?? orders.find((item) => item.tracking_status === 'ACTIVE')
    ?? (tripId ? undefined : orders.find((item) => !['COMPLETED', 'CANCELLED'].includes(item.tracking_status))), [orders, tripId]);
  const [location, setLocation] = useState<TrackingLocation | null>(null);
  const [connected, setConnected] = useState(false);
  const [following, setFollowing] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [trackingReadyRideId, setTrackingReadyRideId] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState('');
  const [clockNow, setClockNow] = useState(0);
  const [panelTranslateY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const initialTick = setTimeout(() => setClockNow(Date.now()), 100);
    const interval = setInterval(() => setClockNow(Date.now()), 30_000);
    return () => {
      clearTimeout(initialTick);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => subscribeTracking({
    onConnection: (isConnected) => {
      setConnected(isConnected);
      if (isConnected) setError('');
    },
    onLocation: (next) => {
      setError('');
      setLocation((current) => {
        if (current && Date.parse(next.recordedAt) < Date.parse(current.recordedAt)) return current;
        if (current && current.latitude === next.latitude && current.longitude === next.longitude && current.heading === next.heading) return current;
        return next;
      });
    },
    onError: setError,
  }), []);

  const orderId = order?._id;
  const trackingStatus = order?.tracking_status;
  const pickup = order?.pickup_latitude != null && order.pickup_longitude != null
    ? { latitude: order.pickup_latitude, longitude: order.pickup_longitude }
    : null;
  const destination = order?.drop_latitude != null && order.drop_longitude != null
    ? { latitude: order.drop_latitude, longitude: order.drop_longitude }
    : null;
  const routeQuery = useQuery({
    queryKey: ['driver-route', orderId, pickup?.latitude, pickup?.longitude, destination?.latitude, destination?.longitude],
    queryFn: ({ signal }) => getDrivingRoute(pickup!, destination!, signal),
    enabled: Boolean(orderId && pickup && destination),
    staleTime: 10 * 60_000,
    retry: false,
  });
  const route = routeQuery.data ?? null;
  const routeProgress: RouteProgress | null = useMemo(
    () => (route && location ? getRouteProgress(route, location) : null),
    [location, route],
  );

  const maximumPanelHeight = Math.min(screenHeight * panelMaximumRatio, 620);
  const collapsedOffset = Math.max(0, maximumPanelHeight - panelCollapsedHeight);
  const visiblePanelHeight = expanded ? maximumPanelHeight : panelCollapsedHeight;
  useEffect(() => {
    panelTranslateY.setValue(expanded ? 0 : collapsedOffset);
  }, [collapsedOffset, expanded, panelTranslateY]);

  const animatePanel = useCallback((open: boolean) => {
    setExpanded(open);
    Animated.spring(panelTranslateY, { toValue: open ? 0 : collapsedOffset, damping: 24, stiffness: 190, mass: 0.8, useNativeDriver: true }).start();
  }, [collapsedOffset, panelTranslateY]);
  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 7,
    onPanResponderMove: (_, gesture) => panelTranslateY.setValue(Math.max(0, Math.min(collapsedOffset, (expanded ? 0 : collapsedOffset) + gesture.dy))),
    onPanResponderRelease: (_, gesture) => {
      const open = gesture.dy < -45 || (Math.abs(gesture.dy) <= 45 && expanded);
      animatePanel(open);
    },
    onPanResponderTerminate: () => animatePanel(expanded),
  }), [animatePanel, collapsedOffset, expanded, panelTranslateY]);

  useEffect(() => {
    if (!orderId || !trackingStatus || ['COMPLETED', 'CANCELLED'].includes(trackingStatus)) return;
    let cancelled = false;
    void startTracking(orderId)
      .then(() => {
        if (cancelled) return;
        setError('');
        setTrackingReadyRideId(orderId);
        void queryClient.invalidateQueries({ queryKey: ['driver-orders'] });
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not start live tracking.');
      });
    return () => { cancelled = true; };
  }, [orderId, queryClient, retryCount, trackingStatus]);

  const finishDelivery = async () => {
    if (!order) return;
    setFinishing(true);
    setError('');
    try {
      await stopTracking(order._id, 'COMPLETED');
      await queryClient.invalidateQueries({ queryKey: ['driver-orders'] });
      router.replace('/(driver)/(tabs)');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not complete this delivery.');
    } finally {
      setFinishing(false);
    }
  };

  const openContact = async (scheme: 'tel' | 'sms') => {
    const phone = order?.recipient_phone?.replace(/[^\d+]/g, '');
    if (!phone) return;
    try {
      await Linking.openURL(`${scheme}:${phone}`);
    } catch {
      Alert.alert('Unable to open contact', 'Check that a phone or messaging app is available on this device.');
    }
  };

  const closed = order ? ['COMPLETED', 'CANCELLED'].includes(order.tracking_status) : false;
  const active = order?.tracking_status === 'ACTIVE';
  const offline = !connected || (location != null && clockNow > 0 && clockNow - Date.parse(location.recordedAt) > 25_000);
  const routeDistance = routeProgress?.remainingDistanceMeters ?? route?.distanceMeters;
  const routeDuration = routeProgress?.remainingDurationSeconds ?? route?.durationSeconds;
  const etaTime = routeDuration != null && clockNow > 0 ? new Date(clockNow + routeDuration * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null;
  const profileImage = driverProfile?.user.profile_photo_url;
  const vehicleNumber = driverProfile?.vehicle?.vehicle_number || 'Vehicle details not provided';
  const vehicleType = driverProfile?.vehicle?.vehicle_type || 'Delivery vehicle';

  if (isLoading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6F6F8' }}><ActivityIndicator size="large" color={colors.brandRed} /><AppText variant="caption" muted style={{ marginTop: 12 }}>Loading delivery details</AppText></View>;
  if (!order) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 28, backgroundColor: '#F6F6F8' }}>
    <SymbolView name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }} tintColor={colors.brandRed} size={34} />
    <AppText variant="title" style={{ color: ink, textAlign: 'center' }}>No assigned delivery found</AppText>
    <AppText muted style={{ textAlign: 'center' }}>Choose an assigned delivery before opening live tracking.</AppText>
    <Pressable accessibilityRole="button" onPress={() => router.replace('/(driver)/(tabs)')} style={{ marginTop: 8, minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, borderRadius: 14, backgroundColor: colors.brandRed }}><AppText variant="label" style={{ color: '#fff' }}>Back to dashboard</AppText></Pressable>
  </View>;

  const progressTimes = [formatTime(order.approved_at), formatTime(order.tracking_started_at), formatTime(order.tracking_stopped_at)];
  const isCancelled = order.tracking_status === 'CANCELLED';
  const statusIcon = isCancelled ? 'cancel' : closed ? 'check_circle' : 'near_me';

  return (
    <View style={{ flex: 1, backgroundColor: '#F6F6F8' }}>
      <StatusBar style="dark" />
      <TrackingMap
        location={location}
        pickup={pickup}
        destination={destination}
        pickupAddress={order.pickup_location}
        destinationAddress={order.drop_location}
        route={route}
        routeRequestComplete={routeQuery.isFetched}
        followCamera={following}
        bottomPadding={visiblePanelHeight + insets.bottom + 12}
        onFollowChange={setFollowing}
      />

      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <SafeAreaView edges={['top']} style={{ paddingHorizontal: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back to delivery details" onPress={() => router.back()} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#ffffff', elevation: 5 }}>
              <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={ink} size={20} />
            </Pressable>
            <View style={{ flex: 1, minWidth: 0, paddingHorizontal: 15, paddingVertical: 9, borderRadius: 17, backgroundColor: '#ffffff', elevation: 5 }}>
              <AppText variant="caption" style={{ color: mutedInk, fontSize: 9, fontWeight: '800', letterSpacing: 1 }}>LIVE DELIVERY</AppText>
              <AppText numberOfLines={1} variant="label" style={{ marginTop: 2, color: ink }}>Order #{order.external_order_id || order.unit_id || order._id}</AppText>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 15, backgroundColor: offline ? '#fff5e9' : '#e8f6ef', elevation: 5 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: offline ? '#d89435' : '#2e9b70' }} />
              <AppText variant="caption" style={{ color: offline ? '#a46a1e' : '#267d5b', fontSize: 10, fontWeight: '800' }}>{offline ? 'SYNCING' : 'LIVE'}</AppText>
            </View>
          </View>

          {route ? (
            <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 11, marginLeft: 56, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 15, backgroundColor: '#ffffff', elevation: 4 }}>
              <View style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.brandRedPale }}><SymbolView name={{ ios: 'point.bottomleft.forward.to.point.topright.scurvepath', android: 'route', web: 'route' }} tintColor={colors.brandRed} size={16} /></View>
              <View><AppText variant="caption" style={{ color: mutedInk, fontSize: 9, fontWeight: '700' }}>ROAD ROUTE</AppText><AppText variant="label" style={{ marginTop: 2, color: ink }}>{formatDistance(routeDistance ?? 0)} · {formatDuration(routeDuration ?? 0)}</AppText></View>
              {etaTime ? <View style={{ width: 1, height: 28, backgroundColor: lineColor }} /> : null}
              {etaTime ? <View><AppText variant="caption" style={{ color: mutedInk, fontSize: 9, fontWeight: '700' }}>ETA</AppText><AppText variant="label" style={{ marginTop: 2, color: ink }}>{etaTime}</AppText></View> : null}
            </View>
          ) : null}
        </SafeAreaView>
      </View>

      {!following && location ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Recenter map on the vehicle"
          onPress={() => setFollowing(true)}
          style={({ pressed }) => ({ position: 'absolute', right: 17, bottom: visiblePanelHeight + insets.bottom + 18, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: pressed ? '#e9f1f5' : '#ffffff', elevation: 7 })}
        >
          <SymbolView name={{ ios: 'location.north.fill', android: 'my_location', web: 'my_location' }} tintColor={colors.brandRed} size={20} />
        </Pressable>
      ) : null}

      <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: maximumPanelHeight, paddingBottom: Math.max(insets.bottom, 10), borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: panelColor, transform: [{ translateY: panelTranslateY }], shadowColor: '#193346', shadowOffset: { width: 0, height: -8 }, shadowOpacity: 0.14, shadowRadius: 22, elevation: 18 }}>
        <View {...panResponder.panHandlers}>
          <Pressable accessibilityRole="button" accessibilityLabel={expanded ? 'Collapse delivery details' : 'Expand delivery details'} onPress={() => animatePanel(!expanded)} style={{ height: 31, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 38, height: 4, borderRadius: 3, backgroundColor: '#c8d2d6' }} />
          </Pressable>
          <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, padding: 11, borderRadius: 18, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: '#FAFBFD' }}>
              <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 16, backgroundColor: colors.brandRedPale }}>
                {profileImage ? <Image source={{ uri: profileImage }} contentFit="cover" accessibilityLabel={`${driverProfile?.user.full_name || 'Driver'} profile photo`} style={{ width: '100%', height: '100%' }} /> : <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor={colors.brandRed} size={23} />}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="label" numberOfLines={1} style={{ marginTop: 2, color: ink, fontSize: 15 }}>{driverProfile?.user.full_name || 'Your delivery'}</AppText>
                <AppText variant="caption" numberOfLines={1} style={{ marginTop: 2, color: mutedInk, fontSize: 10 }}>Driver ID: {driverProfile?.user.user_code || '—'}</AppText>
                <AppText variant="caption" numberOfLines={1} style={{ marginTop: 1, color: mutedInk, fontSize: 10 }}>{vehicleType} · {vehicleNumber}</AppText>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 20, backgroundColor: isCancelled ? '#fff0f0' : closed ? '#e8f6ef' : active ? colors.brandRedPale : '#f4f5f2' }}>
                <SymbolView name={{ ios: isCancelled ? 'xmark.circle.fill' : closed ? 'checkmark.circle.fill' : 'location.fill', android: statusIcon, web: statusIcon }} tintColor={isCancelled ? '#c94b52' : closed ? '#2e9b70' : colors.brandRed} size={14} />
                <AppText variant="caption" style={{ color: isCancelled ? '#b34249' : closed ? '#267d5b' : ink, fontSize: 10, fontWeight: '800' }}>{statusLabel(order.tracking_status)}</AppText>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 9, marginTop: 10 }}>
              <View style={{ flex: 1, minWidth: 0, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: '#FAFBFD' }}>
                <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.brandRedPale }}><SymbolView name={{ ios: 'clock.fill', android: 'schedule', web: 'schedule' }} tintColor={colors.brandRed} size={16} /></View>
                <View style={{ flex: 1, minWidth: 0 }}><AppText variant="caption" numberOfLines={1} style={{ color: mutedInk, fontSize: 9, fontWeight: '800' }}>ETA</AppText><AppText numberOfLines={1} variant="label" style={{ marginTop: 3, color: ink, fontSize: 13 }}>{etaTime || (closed ? statusLabel(order.tracking_status) : 'Unavailable')}</AppText></View>
              </View>
              <View style={{ flex: 1, minWidth: 0, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: '#FAFBFD' }}>
                <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.brandRedPale }}><SymbolView name={{ ios: 'point.topleft.down.to.point.bottomright.curvepath', android: 'route', web: 'route' }} tintColor={colors.brandRed} size={16} /></View>
                <View style={{ flex: 1, minWidth: 0 }}><AppText variant="caption" numberOfLines={1} style={{ color: mutedInk, fontSize: 9, fontWeight: '800' }}>DISTANCE</AppText><AppText numberOfLines={1} variant="label" style={{ marginTop: 3, color: ink, fontSize: 13 }}>{routeDistance != null ? formatDistance(routeDistance) : '—'}</AppText></View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Show order and route details" onPress={() => animatePanel(!expanded)} style={{ width: 40, height: 40, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.brandRed }}>
                <SymbolView name={{ ios: expanded ? 'chevron.down' : 'chevron.up', android: expanded ? 'keyboard_arrow_down' : 'keyboard_arrow_up', web: expanded ? 'keyboard_arrow_down' : 'keyboard_arrow_up' }} tintColor="#ffffff" size={21} />
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 11, marginBottom: 7 }}>
              <SymbolView name={{ ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }} tintColor={mutedInk} size={17} />
              <AppText numberOfLines={1} variant="caption" style={{ color: ink, fontWeight: '700' }}>{order.recipient_name || 'Delivery recipient'}</AppText>
              <AppText variant="caption" style={{ marginLeft: 'auto', color: mutedInk, fontSize: 9, fontWeight: '800' }}>DELIVERY CONTACT</AppText>
            </View>
            <View style={{ flexDirection: 'row', gap: 9 }}>
              <ActionButton icon="call" label="Call recipient" onPress={() => void openContact('tel')} disabled={!order.recipient_phone} />
              <ActionButton icon="chat" label="Message" onPress={() => void openContact('sms')} disabled={!order.recipient_phone} />
            </View>
          </View>
        </View>

        {expanded ? (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 1, paddingBottom: 8 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" bounces={false}>
            <View style={{ marginTop: 10, paddingHorizontal: 13, paddingTop: 12, paddingBottom: 10, borderRadius: 18, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: '#FAFBFD' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 13 }}>
                <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.brandRedPale }}><SymbolView name={{ ios: 'point.topleft.down.to.point.bottomright.curvepath', android: 'route', web: 'route' }} tintColor={colors.brandRed} size={17} /></View>
                <View style={{ flex: 1 }}>
                  <AppText variant="label" style={{ color: ink, fontSize: 13 }}>Delivery progress</AppText>
                  <AppText variant="caption" numberOfLines={1} style={{ marginTop: 2, color: mutedInk, fontSize: 10 }}>Order #{order.external_order_id || order._id}</AppText>
                </View>
                <View style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, backgroundColor: isCancelled ? '#fff0f0' : '#e8f6ef' }}>
                  <AppText variant="caption" style={{ color: isCancelled ? '#b34249' : '#267d5b', fontSize: 9, fontWeight: '800' }}>{isCancelled ? 'CANCELLED' : order.tracking_status === 'COMPLETED' ? 'DONE' : active ? 'IN TRANSIT' : 'ASSIGNED'}</AppText>
                </View>
              </View>
              {isCancelled ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}><SymbolView name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }} tintColor="#c94b52" size={18} /><AppText variant="caption" style={{ color: '#b34249', fontWeight: '700' }}>Delivery cancelled{progressTimes[2] ? ` · ${progressTimes[2]}` : ''}</AppText></View>
              ) : (
                <View style={{ width: '100%', flexDirection: 'row', paddingTop: 2, paddingBottom: 3 }}>
                  <ProgressStep title="Order Created" complete current={false} first />
                  <ProgressStep title="Assigned" time={progressTimes[0]} complete current={order.tracking_status === 'NOT_STARTED'} />
                  <ProgressStep title="In transit" time={progressTimes[1]} complete={active || order.tracking_status === 'COMPLETED'} current={active} />
                  <ProgressStep title="Delivered" time={progressTimes[2]} complete={order.tracking_status === 'COMPLETED'} current={order.tracking_status === 'COMPLETED'} last />
                </View>
              )}
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 11 }}>
              <View style={{ width: 10, alignItems: 'center', paddingVertical: 18 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#16865C', borderWidth: 2, borderColor: '#DDF4E8' }} />
                <View style={{ flex: 1, width: 2, minHeight: 14, marginVertical: 6, borderRadius: 1, backgroundColor: '#C8D2D6' }} />
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#D84B52', borderWidth: 2, borderColor: '#FDE3E6' }} />
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <View style={{ paddingHorizontal: 11, paddingVertical: 8, borderRadius: 13, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: '#FAFBFD' }}>
                  <AppText variant="caption" style={{ color: '#16865C', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 }}>PICKUP</AppText>
                  <AppText variant="caption" style={{ marginTop: 2, color: ink, lineHeight: 18, fontWeight: '600' }}>{order.pickup_location || 'Pickup address unavailable'}</AppText>
                </View>
                <View style={{ paddingHorizontal: 11, paddingVertical: 8, borderRadius: 13, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: '#FAFBFD' }}>
                  <AppText variant="caption" style={{ color: '#D84B52', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 }}>DESTINATION</AppText>
                  <AppText variant="caption" style={{ marginTop: 2, color: ink, lineHeight: 18, fontWeight: '600' }}>{order.drop_location || 'Destination address unavailable'}</AppText>
                </View>
              </View>
            </View>

            {order.items?.length ? (
              <View style={{ marginTop: 11, padding: 10, borderRadius: 13, backgroundColor: '#f5f8f9' }}>
                <AppText variant="caption" style={{ marginBottom: 5, color: mutedInk, fontSize: 9, fontWeight: '800' }}>GOODS / ITEMS</AppText>
                {order.items.slice(0, 3).map((item, index) => <AppText key={`${item.item_code || item.item_name || 'item'}-${index}`} numberOfLines={1} variant="caption" style={{ marginTop: 2, color: ink }}>{item.item_name || item.item_code || 'Item'}{item.quantity != null ? ` · Qty ${item.quantity}` : ''}</AppText>)}
                {order.items.length > 3 ? <AppText variant="caption" style={{ marginTop: 3, color: mutedInk }}>+{order.items.length - 3} more items</AppText> : null}
              </View>
            ) : null}

            {routeQuery.isError && !closed ? <AppText accessibilityRole="alert" variant="caption" style={{ marginTop: 8, color: '#a46a1e' }}>Road route unavailable right now. Live GPS tracking is still active.</AppText> : null}
            {error ? <AppText accessibilityRole="alert" variant="caption" style={{ marginTop: 8, color: '#bd4149' }}>{error}</AppText> : null}
            {error && !closed ? <Pressable accessibilityRole="button" onPress={() => { setError(''); setTrackingReadyRideId(null); setRetryCount((value) => value + 1); }} style={{ alignSelf: 'flex-start', marginTop: 5, paddingVertical: 6 }}><AppText variant="caption" style={{ color: colors.brandRed, fontWeight: '800' }}>Retry</AppText></Pressable> : null}
            {location?.accuracy != null ? <AppText variant="caption" muted style={{ marginTop: 7, fontSize: 10 }}>GPS accuracy ~{Math.round(location.accuracy)} m{offline ? ' · Last update ' + (formatTime(location.recordedAt) || 'unknown') : ''}</AppText> : null}

            {!closed ? (
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: finishing || (!active && trackingReadyRideId !== order._id) }} disabled={finishing || (!active && trackingReadyRideId !== order._id)} onPress={() => void finishDelivery()} style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12, marginBottom: 4, borderRadius: 15, backgroundColor: finishing || pressed ? colors.brandRedDark : colors.brandRed, opacity: active || trackingReadyRideId === order._id ? 1 : 0.55 })}>
                {finishing ? <ActivityIndicator size="small" color="#ffffff" /> : <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' }} tintColor="#ffffff" size={18} />}
                <AppText variant="label" style={{ color: '#ffffff' }}>{finishing ? 'Completing delivery…' : 'Complete delivery'}</AppText>
              </Pressable>
            ) : <AppText variant="caption" style={{ marginTop: 10, color: order.tracking_status === 'COMPLETED' ? '#267d5b' : '#b34249', fontWeight: '800' }}>This delivery is {order.tracking_status.toLowerCase()}.</AppText>}
          </ScrollView>
        ) : null}
      </Animated.View>
    </View>
  );
}
