import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useDispatch } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { AppDispatch } from '@/store';
import { cancelOrder, startOrder } from '@/store/slices/order-flow-slice';
import { listAssignedDriverOrders, uploadAssignedOrderPickupPhotos } from '@/features/tracking/driver-orders-api';
import { stopTracking } from '@/services/tracking-service';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { PrimaryButton } from '@/shared/components/primary-button';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type FlowStep = 'details' | 'photos';

function formatAssignedTime(value?: string) {
  if (!value) return 'Time unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Time unavailable';
  return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.sm }}>
      <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF3DF' }}>
        <SymbolView name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} tintColor="#F2A51A" size={18} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <AppText variant="caption" muted>{label}</AppText>
        <AppText variant="label" style={{ color: '#111111', lineHeight: 20 }}>{value}</AppText>
      </View>
    </View>
  );
}

export default function TripDetailsScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const orderId = typeof tripId === 'string' ? tripId : '';
  const queryClient = useQueryClient();
  const dispatch = useDispatch<AppDispatch>();
  const { data: assignedOrders = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['driver-orders'],
    queryFn: listAssignedDriverOrders,
    enabled: Boolean(orderId),
    refetchInterval: 30_000,
  });
  const order = assignedOrders.find((item) => item._id === orderId);
  const [step, setStep] = useState<FlowStep>('details');
  const [pickupPhotos, setPickupPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [choosingPhotos, setChoosingPhotos] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photosUploaded, setPhotosUploaded] = useState(false);
  const [showUploadToast, setShowUploadToast] = useState(false);
  const [startingTracking, setStartingTracking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!showUploadToast) return;
    const timeout = setTimeout(() => setShowUploadToast(false), 2400);
    return () => clearTimeout(timeout);
  }, [showUploadToast]);

  const addPhotos = (assets: ImagePicker.ImagePickerAsset[]) => {
    setPickupPhotos((current) => [...current, ...assets.filter((asset) => !current.some((photo) => photo.uri === asset.uri))].slice(0, 6));
    setPhotosUploaded(false);
    setError('');
  };

  const choosePhotos = async () => {
    if (choosingPhotos || pickupPhotos.length >= 6) return;
    setChoosingPhotos(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Allow photo library access to add pickup photos.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 6 - pickupPhotos.length,
        quality: 0.82,
      });
      if (!result.canceled) addPhotos(result.assets);
    } catch {
      setError('Could not open your photos. Please try again.');
    } finally {
      setChoosingPhotos(false);
    }
  };

  const takePhoto = async () => {
    if (choosingPhotos || pickupPhotos.length >= 6) return;
    setChoosingPhotos(true);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError('Allow camera access to take a pickup photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.82 });
      if (!result.canceled) addPhotos(result.assets);
    } catch {
      setError('Could not open the camera. Please try again.');
    } finally {
      setChoosingPhotos(false);
    }
  };

  const uploadPhotos = async () => {
    if (!order || pickupPhotos.length === 0 || uploadingPhotos) return;
    setUploadingPhotos(true);
    setError('');
    try {
      const photos = await Promise.all(pickupPhotos.map(async (photo, index) => {
        const image = await ImageManipulator.manipulate(photo.uri).resize({ width: 1600 }).renderAsync();
        const compressed = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.78 });
        return { uri: compressed.uri, name: 'pickup-' + (index + 1) + '.jpg' };
      }));
      await uploadAssignedOrderPickupPhotos(order._id, photos);
      setPhotosUploaded(true);
      setShowUploadToast(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload pickup photos. Please try again.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const beginTracking = async () => {
    if (!order || startingTracking) return;
    setStartingTracking(true);
    dispatch(startOrder(order._id));
    void queryClient.invalidateQueries({ queryKey: ['driver-orders'] });
    router.replace({ pathname: '/(driver)/(tabs)/live-tracking', params: { tripId: order._id } });
  };

  const cancelDelivery = () => {
    if (!order) return;
    Alert.alert('Cancel order?', 'Are you sure you want to cancel this order?', [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: () => {
          void stopTracking(order._id, 'CANCELLED')
            .then(() => dispatch(cancelOrder(order._id)))
            .catch((reason: unknown) => Alert.alert('Could not cancel order', reason instanceof Error ? reason.message : 'Please try again.'));
        },
      },
    ]);
  };

  const orderReference = order?.external_order_id || order?.order_id || orderId;
  const active = order?.tracking_status === 'ACTIVE';
  const closed = order ? ['COMPLETED', 'CANCELLED'].includes(order.tracking_status) : false;

  return (
    <AppScreen
      backgroundColor={colors.surface}
      edges={['top', 'left', 'right']}
      scrollEnabled={step !== 'photos'}
      scrollContentStyle={{ paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: '#F6F7FB' }}
      contentStyle={{ gap: spacing.md }}
      fixedHeader={<DriverHeader mode="back" rightAction="notifications" title={step === 'details' ? 'Order details' : 'Pickup photos'} onBack={() => { if (step === 'photos') { setStep('details'); setError(''); } else router.back(); }} />}
      toast={showUploadToast ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 14, backgroundColor: colors.navy, elevation: 5 }}>
        <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} tintColor="#F2A51A" size={19} />
        <AppText variant="label" style={{ color: colors.white }}>Pickup photos uploaded</AppText>
      </View> : null}
      fixedFooter={order && step === 'photos' ? (
        photosUploaded
          ? <PrimaryButton title={startingTracking ? 'Starting tracking…' : 'Start Tracking'} disabled={startingTracking} onPress={() => void beginTracking()} style={{ backgroundColor: colors.navy, borderRadius: 15 }} />
          : <PrimaryButton title={uploadingPhotos ? 'Uploading photos…' : 'Upload pickup photos'} disabled={uploadingPhotos || choosingPhotos || pickupPhotos.length === 0} onPress={() => void uploadPhotos()} style={{ backgroundColor: colors.navy, borderRadius: 15 }} />
      ) : null}
    >
      {!order && isLoading ? (
        <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}><AppText muted>Loading order details…</AppText></View>
      ) : null}
      {!order && isError ? (
        <Pressable accessibilityRole="button" onPress={() => void refetch()} style={{ padding: spacing.lg, alignItems: 'center' }}>
          <AppText style={{ color: colors.danger, fontWeight: '700' }}>Could not load this order. Tap to retry.</AppText>
        </Pressable>
      ) : null}
      {!order && !isLoading && !isError ? (
        <SurfaceCard style={{ alignItems: 'center', gap: spacing.sm }}>
          <SymbolView name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }} tintColor="#F2A51A" size={32} />
          <AppText variant="heading" style={{ color: colors.primaryDark }}>Order unavailable</AppText>
          <AppText muted style={{ textAlign: 'center' }}>This assigned order is no longer available.</AppText>
        </SurfaceCard>
      ) : null}

      {order && step === 'details' ? (
        <View style={{ gap: spacing.md }}>
          <SurfaceCard style={{ gap: spacing.md, padding: spacing.md, borderWidth: 1.5, borderColor: colors.white, backgroundColor: colors.white }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm }}>
              <View style={{ flex: 1, minWidth: 0, gap: spacing.xxs }}>
                <AppText variant="caption" muted>ASSIGNED ORDER</AppText>
                <AppText variant="heading" style={{ color: '#111111', fontSize: 20 }}>{orderReference}</AppText>
                <AppText variant="caption" style={{ color: '#111111' }}>Time assigned: {formatAssignedTime(order.approved_at)}</AppText>
              </View>
              <View style={{ alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs + 1, borderRadius: 999, backgroundColor: '#F1F3F7' }}>
                <AppText variant="caption" style={{ color: '#111111', fontWeight: '700' }}>{active ? 'In progress' : order.tracking_status === 'COMPLETED' ? 'Completed' : order.tracking_status === 'CANCELLED' ? 'Cancelled' : 'Assigned'}</AppText>
              </View>
            </View>
            <View style={{ height: 1, backgroundColor: '#E6E9EF' }} />
          <View style={{ paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: '#E6E9EF' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingTop: spacing.xs }}>
              <AppText variant="heading" style={{ color: '#111111' }}>Delivery route</AppText>
            </View>
            <DetailRow label="PICKUP" value={order.pickup_location || 'Pickup address unavailable'} />
            <View style={{ height: spacing.xs, width: 1, marginLeft: 16, backgroundColor: '#E6E9EF' }} />
            <DetailRow label="DROP-OFF" value={order.drop_location || 'Drop-off address unavailable'} />
          </View>

          <View style={{ gap: spacing.sm, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: '#E6E9EF' }}>
            <AppText variant="heading" style={{ color: '#111111' }}>Recipient</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: '#FFF3DF' }}>
                <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor="#F2A51A" size={19} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="label" style={{ color: '#111111' }}>{order.recipient_name || 'Delivery recipient'}</AppText>
                <AppText variant="caption" muted>{order.recipient_phone || 'Phone number unavailable'}</AppText>
              </View>
            </View>
          </View>

          <View style={{ gap: spacing.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
              <AppText variant="heading" style={{ color: '#111111' }}>Order items</AppText>
              <View style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs + 1, borderRadius: 999, backgroundColor: '#F1F3F7' }}>
                <AppText variant="caption" style={{ color: '#111111', fontWeight: '700' }}>{String(order.items?.length ?? 0) + ' items'}</AppText>
              </View>
            </View>
            {order.items?.length ? order.items.map((item, index) => (
              <View key={item.item_code || item.item_name || String(index)} style={{ minHeight: 39, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#FFF3DF' }}>
                  <SymbolView name={{ ios: 'cube.box', android: 'inventory_2', web: 'inventory_2' }} tintColor="#F2A51A" size={17} />
                </View>
                <AppText numberOfLines={2} style={{ flex: 1, color: '#111111', fontSize: 13 }}>{item.item_name || item.item_code || 'Order item'}</AppText>
                {item.quantity != null ? <AppText variant="caption" muted>Qty {item.quantity}</AppText> : null}
              </View>
            )) : <AppText variant="caption" muted>No item details were provided for this order.</AppText>}
          </View>
          </SurfaceCard>

          {active ? (
            <PrimaryButton title="Resume tracking" onPress={() => router.replace({ pathname: '/(driver)/(tabs)/live-tracking', params: { tripId: order._id } })} style={{ backgroundColor: colors.navy, borderRadius: 15 }} />
          ) : closed ? (
            <AppText variant="caption" muted style={{ textAlign: 'center' }}>This delivery is {order.tracking_status.toLowerCase()}.</AppText>
          ) : (
            <PrimaryButton title="Continue" onPress={() => setStep('photos')} style={{ backgroundColor: colors.navy, borderRadius: 15 }} />
          )}
          {!closed ? <Pressable accessibilityRole="button" onPress={cancelDelivery} style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 14, backgroundColor: pressed ? '#F2A51A' : '#FFF3DF' })}>
            <SymbolView name={{ ios: 'xmark.circle', android: 'cancel', web: 'cancel' }} tintColor="#F2A51A" size={18} />
            <AppText variant="label" style={{ color: '#111111', fontSize: 14 }}>Cancel order</AppText>
          </Pressable> : null}
        </View>
      ) : null}

      {order && step === 'photos' ? (
        <>
          <SurfaceCard style={{ minHeight: 605, marginTop: 5, gap: spacing.sm, padding: spacing.md, borderWidth: 1.5, borderColor: colors.white, backgroundColor: colors.white }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
                <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} tintColor="#F2A51A" size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="heading" style={{ color: '#111111' }}>Pickup proof photos</AppText>
                <AppText variant="caption" style={{ color: '#111111' }}>Order {orderReference}</AppText>
              </View>
            </View>
            <View style={{ height: 1, backgroundColor: '#E6E9EF' }} />
            <AppText variant="caption" style={{ color: '#111111' }}>Capture the parcel and pickup condition clearly. Photos upload securely before tracking starts.</AppText>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
              <AppText variant="heading" style={{ color: '#111111' }}>Selected photos</AppText>
              <StatusPill label={pickupPhotos.length + ' / 6'} status={pickupPhotos.length ? 'success' : 'warning'} />
            </View>
            {pickupPhotos.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {pickupPhotos.map((photo) => <View key={photo.uri} style={{ width: '30%', aspectRatio: 1, overflow: 'hidden', borderRadius: 13, borderWidth: 1, borderColor: colors.border }}>
                  <Image source={{ uri: photo.uri }} contentFit="cover" style={{ width: '100%', height: '100%' }} />
                  <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" onPress={() => { setPickupPhotos((current) => current.filter((item) => item.uri !== photo.uri)); setPhotosUploaded(false); }} style={{ position: 'absolute', top: 5, right: 5, width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: 'rgba(16,31,66,0.82)' }}>
                    <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={colors.white} size={12} />
                  </Pressable>
                </View>)}
                {pickupPhotos.length < 6 ? <Pressable accessibilityRole="button" accessibilityLabel="Add pickup photos" disabled={choosingPhotos} onPress={() => void takePhoto()} style={{ width: '30%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, borderRadius: 13, borderWidth: 1, borderStyle: 'dashed', borderColor: '#F2A51A', backgroundColor: '#FFF3DF', opacity: choosingPhotos ? 0.55 : 1 }}>
                  <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor="#F2A51A" size={22} />
                  <AppText variant="caption" style={{ color: '#111111' }}>Add more</AppText>
                </Pressable> : null}
              </View>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Take pickup photo" disabled={choosingPhotos} onPress={() => void takePhoto()} style={{ minHeight: 260, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 15, borderWidth: 1, borderStyle: 'dashed', borderColor: '#F2A51A', backgroundColor: '#FFF3DF', opacity: choosingPhotos ? 0.55 : 1 }}>
                <SymbolView name={{ ios: 'photo.on.rectangle.angled', android: 'add_photo_alternate', web: 'add_photo_alternate' }} tintColor="#F2A51A" size={34} />
                <AppText variant="label" style={{ color: '#111111' }}>{choosingPhotos ? 'Opening camera…' : 'Tap to take pickup photo'}</AppText>
                <AppText variant="caption" style={{ color: '#111111' }}>Up to 6 photos</AppText>
              </Pressable>
            )}
          </SurfaceCard>

          {error ? <View style={{ padding: spacing.sm, borderRadius: 12, backgroundColor: '#FFF5F5' }}><AppText variant="caption" style={{ color: colors.danger }}>{error}</AppText></View> : null}
        </>
      ) : null}
    </AppScreen>
  );
}
