import { useEffect, useRef, useState } from 'react';
import { Animated, Alert, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import Svg, { Path } from 'react-native-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@/store';
import { completeOrder, resumeOrder } from '@/store/slices/order-flow-slice';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function LiveTrackingScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const orderId = tripId || 'TH-1021';
  const dispatch = useDispatch<AppDispatch>();
  const [arrived, setArrived] = useState(false);
  const isPaused = useSelector((state: RootState) => state.orderFlow.statuses[orderId] === 'Paused');
  const [deliveryCompleted, setDeliveryCompleted] = useState(false);
  const successScale = useRef(new Animated.Value(0.82)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;
  const [showDestinationPhotos, setShowDestinationPhotos] = useState(false);
  const [destinationPhotos, setDestinationPhotos] = useState<string[]>([]);
  const [choosingPhotos, setChoosingPhotos] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const [locationStatus, setLocationStatus] = useState<'loading' | 'available' | 'denied' | 'unavailable'>('loading');

  useEffect(() => {
    let mounted = true;
    let subscription: Location.LocationSubscription | null = null;
    if (isPaused) {
      setLocationStatus('unavailable');
      return;
    }

    const watchLocation = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!mounted) return;
        if (!permission.granted) {
          setLocationStatus('denied');
          return;
        }
        const nextSubscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 },
          (position) => {
            setCurrentLocation(position);
            setLocationStatus('available');
          },
        );
        if (mounted) subscription = nextSubscription;
        else nextSubscription.remove();
      } catch {
        if (mounted) setLocationStatus('unavailable');
      }
    };

    void watchLocation();
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, [isPaused]);

  useEffect(() => {
    if (!deliveryCompleted) return;
    Animated.parallel([
      Animated.spring(successScale, { toValue: 1, useNativeDriver: true, damping: 14, stiffness: 150 }),
      Animated.timing(successOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [deliveryCompleted, successOpacity, successScale]);
  const chooseDestinationPhotos = async () => {
    setChoosingPhotos(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access to add destination photos.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 6, quality: 0.85 });
      if (!result.canceled) setDestinationPhotos((current) => Array.from(new Set([...current, ...result.assets.map((asset) => asset.uri)])));
    } catch {
      Alert.alert('Could not open photos', 'Please try selecting the destination photos again.');
    } finally {
      setChoosingPhotos(false);
    }
  };

  const completeDelivery = () => {
    if (!arrived || destinationPhotos.length === 0) {
      Alert.alert('Destination photos required', 'Mark arrival and add at least one destination photo to complete the order.');
      return;
    }
    dispatch(completeOrder(orderId));
    setDeliveryCompleted(true);
  };

  if (deliveryCompleted) {
    return (
      <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right', 'bottom']} scrollContentStyle={{ flexGrow: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.xl, backgroundColor: colors.primaryDark }} contentStyle={{ flex: 1, justifyContent: 'center', maxWidth: 460, gap: spacing.md }}>
        <Animated.View style={{ opacity: successOpacity, transform: [{ scale: successScale }], gap: spacing.md }}>
          <SurfaceCard style={{ alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: 28, backgroundColor: colors.surface }}>
            <View style={{ width: 82, height: 82, alignItems: 'center', justifyContent: 'center', borderRadius: 41, backgroundColor: '#E6F5EC' }}>
              <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.success} size={40} />
            </View>
            <View style={{ alignItems: 'center', gap: spacing.xxs }}>
              <AppText variant="eyebrow" style={{ color: colors.success }}>DELIVERY COMPLETE</AppText>
              <AppText variant="title" style={{ color: colors.primaryDark, textAlign: 'center' }}>Great work!</AppText>
              <AppText variant="caption" muted style={{ textAlign: 'center' }}>Order #{orderId} has been delivered successfully.</AppText>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 999, backgroundColor: colors.goldLight }}>
              <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' }} tintColor={colors.success} size={17} />
              <AppText variant="label" style={{ color: colors.primaryDark }}>Order completed</AppText>
            </View>
          </SurfaceCard>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/(driver)/(tabs)')} style={({ pressed }) => ({ minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: pressed ? colors.primaryDark : colors.primary })}>
            <AppText variant="label" style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>Back to dashboard</AppText>
          </Pressable>
        </Animated.View>
      </AppScreen>
    );
  }
  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back to order details" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>ACTIVE DELIVERY</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Live Tracking</AppText>
        </View>
        <StatusPill label={isPaused ? 'Paused' : arrived ? 'Arrived' : 'In transit'} status={arrived ? 'success' : 'warning'} />
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ padding: 0, overflow: 'hidden', borderRadius: 18 }}>
          <View style={{ height: 190, overflow: 'hidden', backgroundColor: '#F2F4EE' }}>
            <Svg width="100%" height="100%" viewBox="0 0 360 190" preserveAspectRatio="none" style={{ position: 'absolute' }}>
              <Path d="M-20 34 C38 18 78 72 128 57 S216 28 260 52 S322 83 382 53" fill="none" stroke="#D8DDD4" strokeWidth={18} strokeLinecap="round" />
              <Path d="M-20 34 C38 18 78 72 128 57 S216 28 260 52 S322 83 382 53" fill="none" stroke={colors.surface} strokeWidth={12} strokeLinecap="round" />
              <Path d="M76 -20 C91 26 56 72 78 108 S112 150 95 210" fill="none" stroke="#D8DDD4" strokeWidth={17} strokeLinecap="round" />
              <Path d="M76 -20 C91 26 56 72 78 108 S112 150 95 210" fill="none" stroke={colors.surface} strokeWidth={11} strokeLinecap="round" />
              <Path d="M232 -20 C212 24 246 57 229 91 S202 148 224 210" fill="none" stroke="#D8DDD4" strokeWidth={17} strokeLinecap="round" />
              <Path d="M232 -20 C212 24 246 57 229 91 S202 148 224 210" fill="none" stroke={colors.surface} strokeWidth={11} strokeLinecap="round" />
              <Path d="M38 140 C65 140 80 110 110 115 S145 145 170 110 S210 85 230 98 S270 110 275 75 S300 50 310 44" fill="none" stroke={colors.white} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
              <Path d="M38 140 C65 140 80 110 110 115 S145 145 170 110 S210 85 230 98 S270 110 275 75 S300 50 310 44" fill="none" stroke={colors.primary} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <View style={{ position: 'absolute', left: '8%', bottom: '14%', width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 23, borderWidth: 3, borderColor: colors.white, backgroundColor: colors.surface, elevation: 4, overflow: 'hidden' }}>
              <Image source={require('../../assets/images/driver-rider.png')} contentFit="cover" accessibilityLabel="Delivery rider on the route" style={{ width: '100%', height: '100%' }} />
            </View>
            <View style={{ position: 'absolute', right: '10%', top: '16%', width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.primaryDark }}>
              <SymbolView name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} tintColor={colors.goldSoft} size={16} />
            </View>
            <View style={{ position: 'absolute', left: spacing.sm, top: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 12, backgroundColor: colors.surface }}>
              <AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '700' }}>9.4 km · Madhapur → Kondapur</AppText>
            </View>
            <View style={{ position: 'absolute', right: spacing.sm, bottom: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, paddingHorizontal: spacing.xs, paddingVertical: spacing.xxs, borderRadius: 10, backgroundColor: colors.surface }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: locationStatus === 'available' ? colors.success : colors.warning }} />
              <AppText variant="caption" style={{ color: colors.primaryDark, fontSize: 11, fontWeight: '700' }}>{isPaused ? 'Tracking paused' : locationStatus === 'available' ? 'Live location' : locationStatus === 'loading' ? 'Finding location…' : 'Location unavailable'}</AppText>
            </View>
          </View>
          <View style={{ padding: spacing.md, gap: spacing.xs, backgroundColor: colors.surface }}>
            <AppText variant="label" style={{ color: colors.primaryDark }}>Order #{orderId} · Delivery route</AppText>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="caption" muted>FROM</AppText>
                <AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '700' }}>Dmart, Madhapur</AppText>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="caption" muted>TO</AppText>
                <AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '700' }}>Kondapur, Hyderabad</AppText>
              </View>
            </View>
          </View>
        </SurfaceCard>

        <SurfaceCard style={{ gap: spacing.xs, padding: spacing.sm }}>
          <AppText variant="label" style={{ color: colors.primaryDark }}>Order details</AppText>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs }}>
            <AppText variant="caption" muted>Orders · 12</AppText>
            <AppText variant="caption" muted>Distance · 9.4 km</AppText>
            <AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '700' }}>₹540</AppText>
          </View>
          <AppText variant="caption" muted>Vehicle · Honda Activa · TS09 EA 4521</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
            <SymbolView name={{ ios: 'location.fill', android: 'my_location', web: 'my_location' }} tintColor={locationStatus === 'available' ? colors.success : colors.textMuted} size={14} />
            <AppText variant="caption" muted numberOfLines={2}>
              {currentLocation
                ? `Current location · ${currentLocation.coords.latitude.toFixed(5)}, ${currentLocation.coords.longitude.toFixed(5)}`
                : locationStatus === 'denied'
                  ? 'Allow location access to show your current position.'
                  : locationStatus === 'loading'
                    ? 'Getting your current location…'
                    : 'Current location is unavailable.'}
            </AppText>
          </View>
        </SurfaceCard>

        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.primaryDark }}>
            <SymbolView name={{ ios: arrived ? 'checkmark' : 'shippingbox.fill', android: arrived ? 'check' : 'local_shipping', web: arrived ? 'check' : 'local_shipping' }} tintColor={colors.goldSoft} size={22} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: colors.primaryDark }}>{arrived ? 'Destination reached' : 'On the way to destination'}</AppText>
            <AppText variant="caption" muted>{arrived ? 'Add destination proof photos to complete.' : 'Follow the route and mark arrival when you reach Kondapur.'}</AppText>
          </View>
          <StatusPill label={isPaused ? 'Paused' : arrived ? 'Arrived' : 'In transit'} status={arrived ? 'success' : 'warning'} />
        </SurfaceCard>

        {!arrived ? (
          <Pressable accessibilityRole="button" onPress={() => setArrived(true)} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 15, backgroundColor: pressed ? colors.primaryDark : colors.primary })}>
            <SymbolView name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} tintColor={colors.white} size={19} />
            <AppText variant="label" style={{ color: colors.white, fontWeight: '700' }}>Mark destination reached</AppText>
          </Pressable>
        ) : !showDestinationPhotos ? (
          <Pressable accessibilityRole="button" onPress={() => setShowDestinationPhotos(true)} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 15, backgroundColor: pressed ? colors.primaryDark : colors.primary })}>
            <AppText variant="label" style={{ color: colors.white, fontWeight: '700' }}>Next</AppText>
          </Pressable>
        ) : (
          <View style={{ gap: spacing.sm }}>
            <View style={{ gap: 2 }}>
              <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Destination photos</AppText>
              <AppText variant="caption" muted>Add delivery proof before completing this order.</AppText>
            </View>
            <SurfaceCard style={{ gap: spacing.sm, padding: spacing.sm }}>
              {destinationPhotos.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  {destinationPhotos.map((uri) => <Image key={uri} source={{ uri }} contentFit="cover" style={{ width: 68, height: 68, borderRadius: 12 }} />)}
                </View>
              ) : (
                <View style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 13, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.gold, backgroundColor: colors.goldLight }}>
                  <SymbolView name={{ ios: 'photo.badge.plus', android: 'add_a_photo', web: 'add_a_photo' }} tintColor={colors.primary} size={21} />
                  <AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '600' }}>No destination photos added</AppText>
                </View>
              )}
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: choosingPhotos }} disabled={choosingPhotos} onPress={() => void chooseDestinationPhotos()} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 12, backgroundColor: pressed ? colors.goldLight : colors.surface, borderWidth: 1, borderColor: colors.primary })}>
                <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={colors.primary} size={18} />
                <AppText variant="label" style={{ color: colors.primary }}>{choosingPhotos ? 'Opening photos…' : 'Add destination photos'}</AppText>
              </Pressable>
            </SurfaceCard>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: destinationPhotos.length === 0 }} disabled={destinationPhotos.length === 0} onPress={completeDelivery} style={({ pressed }) => ({ minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: destinationPhotos.length === 0 ? colors.goldSoft : pressed ? colors.primaryDark : colors.primary })}>
              <AppText variant="label" style={{ color: destinationPhotos.length === 0 ? colors.textMuted : colors.white, fontSize: 16, fontWeight: '700' }}>Complete Delivery</AppText>
            </Pressable>
          </View>
        )}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Pressable accessibilityRole="button" onPress={() => isPaused ? dispatch(resumeOrder(orderId)) : router.push({ pathname: '/(driver)/pause-order', params: { tripId: orderId } })} style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, borderRadius: 14, borderWidth: 1, borderColor: colors.goldSoft, backgroundColor: pressed ? colors.goldLight : colors.surface })}>
          <SymbolView name={{ ios: isPaused ? 'play.fill' : 'pause.fill', android: isPaused ? 'play_arrow' : 'pause', web: isPaused ? 'play_arrow' : 'pause' }} tintColor={colors.primary} size={17} />
          <AppText variant="label" style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>{isPaused ? 'Resume' : 'Pause'}</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/(driver)/raise-issue', params: { tripId: orderId } })} style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, borderRadius: 14, borderWidth: 1, borderColor: colors.goldSoft, backgroundColor: pressed ? colors.goldLight : colors.surface })}>
          <SymbolView name={{ ios: 'exclamationmark.bubble.fill', android: 'feedback', web: 'feedback' }} tintColor={colors.primary} size={17} />
          <AppText variant="label" style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>Raise an Issue</AppText>
        </Pressable>
      </View>
      </View>
    </AppScreen>
  );
}
