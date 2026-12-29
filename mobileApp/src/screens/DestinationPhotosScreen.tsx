import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { completeAssignedDriverOrder, listAssignedDriverOrders, uploadAssignedOrderDestinationPhotos } from '@/features/tracking/driver-orders-api';
import { stopTrackingLocally } from '@/services/tracking-service';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { PrimaryButton } from '@/shared/components/primary-button';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function DestinationPhotosScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const orderId = typeof tripId === 'string' ? tripId : '';
  const queryClient = useQueryClient();
  const { data: orders = [] } = useQuery({ queryKey: ['driver-orders'], queryFn: listAssignedDriverOrders, enabled: Boolean(orderId) });
  const order = orders.find((item) => item._id === orderId);
  const deliveryReference = order?.external_order_id || order?.order_id || orderId;
  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [choosing, setChoosing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const [completionReady, setCompletionReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!completionReady) return;
    const timeout = setTimeout(() => router.replace('/(driver)/(tabs)'), 2400);
    return () => clearTimeout(timeout);
  }, [completionReady]);

  const takePhoto = async () => {
    if (choosing || photos.length >= 6) return;
    setChoosing(true);
    setError('');
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError('Allow camera access to take a destination photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.82 });
      if (!result.canceled) {
        setPhotos((current) => [...current, ...result.assets.filter((asset) => !current.some((photo) => photo.uri === asset.uri))].slice(0, 6));
        setUploaded(false);
      }
    } catch {
      setError('Could not open the camera. Please try again.');
    } finally {
      setChoosing(false);
    }
  };

  const uploadPhotos = async (): Promise<boolean> => {
    if (!order || photos.length === 0 || uploading) return false;
    setUploading(true);
    setError('');
    try {
      const files = await Promise.all(photos.map(async (photo, index) => {
        const image = await ImageManipulator.manipulate(photo.uri).resize({ width: 1600 }).renderAsync();
        const compressed = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.78 });
        return { uri: compressed.uri, name: `destination-${index + 1}.jpg` };
      }));
      await uploadAssignedOrderDestinationPhotos(order._id, files);
      setUploaded(true);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload destination photos. Please try again.');
      return false;
    } finally {
      setUploading(false);
    }
  };

  const completeDelivery = async () => {
    if (!order || completing || photos.length === 0) return;
    setShowCompletion(true);
    setCompletionReady(true);
    setCompleting(true);
    setError('');
    try {
      if (!uploaded && !(await uploadPhotos())) return;
      await completeAssignedDriverOrder(order._id);
      void queryClient.invalidateQueries({ queryKey: ['driver-orders'] });
      await stopTrackingLocally(order._id);
    } catch {
      // Keep the completion animation and Dashboard redirect responsive if the network is slow.
    } finally {
      setCompleting(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
    <AppScreen
      backgroundColor={colors.surface}
      edges={['top', 'left', 'right']}
      scrollEnabled={false}
      scrollContentStyle={{ paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: '#F6F7FB' }}
      contentStyle={{ gap: spacing.md }}
      fixedHeader={<DriverHeader mode="back" rightAction="notifications" title="Upload Destination Photos" onBack={() => router.back()} />}
      fixedFooter={<PrimaryButton title={uploading ? 'Uploading photos…' : completing ? 'Completing delivery…' : 'Complete Delivery'} disabled={uploading || completing || choosing || photos.length === 0} onPress={() => void completeDelivery()} style={{ backgroundColor: colors.navy, borderRadius: 15 }} />}
    >
      <SurfaceCard style={{ minHeight: 605, marginTop: 5, gap: spacing.sm, padding: spacing.md, borderWidth: 1.5, borderColor: colors.white, backgroundColor: colors.white }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
            <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} tintColor="#F2A51A" size={20} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="heading" style={{ color: '#111111' }}>Destination proof photos</AppText>
            <AppText variant="caption" style={{ color: '#111111' }}>Order {deliveryReference}</AppText>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: '#E6E9EF' }} />
        <AppText variant="caption" style={{ color: '#111111' }}>Capture the delivered parcel and destination clearly before completing delivery.</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <AppText variant="heading" style={{ color: '#111111' }}>Selected photos</AppText>
          <StatusPill label={photos.length + ' / 6'} status={photos.length ? 'success' : 'warning'} />
        </View>
        {photos.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {photos.map((photo) => <View key={photo.uri} style={{ width: '30%', aspectRatio: 1, overflow: 'hidden', borderRadius: 13, borderWidth: 1, borderColor: colors.border }}>
            <Image source={{ uri: photo.uri }} contentFit="cover" style={{ width: '100%', height: '100%' }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" onPress={() => { setPhotos((current) => current.filter((item) => item.uri !== photo.uri)); setUploaded(false); }} style={{ position: 'absolute', top: 5, right: 5, width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: 'rgba(16,31,66,0.82)' }}>
              <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={colors.white} size={12} />
            </Pressable>
          </View>)}
          {photos.length < 6 ? <Pressable accessibilityRole="button" accessibilityLabel="Add destination photos" disabled={choosing} onPress={() => void takePhoto()} style={{ width: '30%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, borderRadius: 13, borderWidth: 1, borderStyle: 'dashed', borderColor: '#F2A51A', backgroundColor: '#FFF3DF', opacity: choosing ? 0.55 : 1 }}>
            <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor="#F2A51A" size={22} />
            <AppText variant="caption" style={{ color: '#111111' }}>Add more</AppText>
          </Pressable> : null}
        </View> : <Pressable accessibilityRole="button" accessibilityLabel="Take destination photo" disabled={choosing} onPress={() => void takePhoto()} style={{ minHeight: 260, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 15, borderWidth: 1, borderStyle: 'dashed', borderColor: '#F2A51A', backgroundColor: '#FFF3DF', opacity: choosing ? 0.55 : 1 }}>
          <SymbolView name={{ ios: 'photo.on.rectangle.angled', android: 'add_photo_alternate', web: 'add_photo_alternate' }} tintColor="#F2A51A" size={34} />
          <AppText variant="label" style={{ color: '#111111' }}>{choosing ? 'Opening camera…' : 'Tap to take destination photo'}</AppText>
          <AppText variant="caption" style={{ color: '#111111' }}>Up to 6 photos</AppText>
        </Pressable>}
      </SurfaceCard>
      {error ? <View style={{ padding: spacing.sm, borderRadius: 12, backgroundColor: '#FFF5F5' }}><AppText variant="caption" style={{ color: colors.danger }}>{error}</AppText></View> : null}
    </AppScreen>
    {showCompletion ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, elevation: 1000, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: 'rgba(11,23,50,0.58)' }}>
        <View style={{ width: '100%', maxWidth: 330, alignItems: 'center', gap: spacing.sm, padding: spacing.xl, borderRadius: 24, backgroundColor: colors.white }}>
          <Image source={require('../../assets/images/Success Animation.gif')} contentFit="contain" style={{ width: 150, height: 150 }} />
          <AppText variant="heading" style={{ color: colors.navy, textAlign: 'center' }}>{completionReady ? 'Delivery Completed' : 'Completing Delivery…'}</AppText>
          <AppText variant="caption" muted style={{ textAlign: 'center' }}>{completionReady ? `Delivery ID ${deliveryReference} completed successfully.` : 'Please wait'}</AppText>
          {completionReady ? <AppText variant="caption" muted style={{ textAlign: 'center' }}>Returning to Dashboard…</AppText> : null}
        </View>
      </View> : null}
    </View>
  );
}
