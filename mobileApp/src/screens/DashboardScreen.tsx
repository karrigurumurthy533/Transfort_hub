import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Alert, Animated, Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, type Href } from 'expo-router';
import { useSelector } from 'react-redux';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RootState } from '@/store';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { useAuth } from '@/core/auth/auth-provider';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { listAssignedDriverOrders, type AssignedDriverOrder } from '@/features/tracking/driver-orders-api';
import { checkInDriver, checkOutDriver, getDriverAttendanceHistory } from '@/features/attendance/driver-attendance-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const menuItems = [
  { title: 'Home', route: '/(driver)/(tabs)', icon: { ios: 'house.fill', android: 'home', web: 'home' } },
  { title: 'Earnings', route: '/(driver)/(tabs)/earnings', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' } },
  { title: 'Orders', route: '/(driver)/(tabs)/trips', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' } },
  { title: 'Attendance', route: '/(driver)/(tabs)/attendance', icon: { ios: 'calendar', android: 'event_available', web: 'event_available' } },
  { title: 'Leaves', route: '/(driver)/(tabs)/leaves', icon: { ios: 'calendar.badge.clock', android: 'event_available', web: 'event_available' } },
  { title: 'Support', route: '/(driver)/(tabs)/support', icon: { ios: 'questionmark.circle.fill', android: 'support_agent', web: 'support_agent' } },
  { title: 'More', route: '/(driver)/(tabs)/others', icon: { ios: 'ellipsis.circle.fill', android: 'more_horiz', web: 'more_horiz' } },
  { title: 'Profile', route: '/(driver)/(tabs)/profile', icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' } },
] as const;

const quickActions = [
  { title: 'Track shipment', icon: { ios: 'location.fill', android: 'location_on', web: 'location_on' }, route: '/(driver)/(tabs)/trips' },
  { title: 'My orders', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }, route: '/(driver)/(tabs)/trips' },
  { title: 'Earnings', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' }, route: '/(driver)/(tabs)/earnings' },
  { title: 'More', icon: { ios: 'ellipsis.circle.fill', android: 'more_horiz', web: 'more_horiz' }, route: '/(driver)/(tabs)/others' },
] as const;

type MetricProps = {
  label: string;
  value: string;
  icon: ComponentProps<typeof SymbolView>['name'];
  tint: string;
  background: string;
};

function MetricCard({ label, value, icon, tint, background }: MetricProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ', ' + value + '. Open orders'}
      onPress={() => router.push('/(driver)/(tabs)/trips')}
      style={({ pressed }) => [styles.metricCard, pressed && { opacity: 0.8 }]}
    >
      <View style={styles.metricTop}>
        <AppText variant="caption" muted numberOfLines={1}>{label}</AppText>
        <View style={[styles.metricIcon, { backgroundColor: background }]}>
          <SymbolView name={icon} tintColor={tint} size={15} />
        </View>
      </View>
      <AppText style={styles.metricValue}>{value}</AppText>
    </Pressable>
  );
}

function orderStatus(order: AssignedDriverOrder) {
  if (order.tracking_status === 'ACTIVE') return { label: 'In Transit', color: '#16834A', background: '#E7F7ED' };
  if (order.tracking_status === 'COMPLETED') return { label: 'Delivered', color: '#16834A', background: '#E7F7ED' };
  if (order.tracking_status === 'CANCELLED') return { label: 'Cancelled', color: colors.danger, background: '#FDECEC' };
  return { label: 'Pending', color: '#A76811', background: '#FFF3DC' };
}


function getIndiaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return part('year') + '-' + part('month') + '-' + part('day');
}

function formatAttendanceTime(value: string) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(value));
}

function formatAttendanceDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours + 'h ' + String(minutes).padStart(2, '0') + 'm';
}
export default function DashboardScreen() {
  const { demoDriverName, clearToken, accessToken } = useAuth();
  const queryClient = useQueryClient();
  const { data: driverProfile } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const attendanceDay = getIndiaDate();
  const { data: attendanceRecords, isLoading: attendanceLoading, isError: attendanceLoadError, refetch: refetchAttendance } = useQuery({
    queryKey: ['driver-attendance', attendanceDay],
    queryFn: () => getDriverAttendanceHistory(attendanceDay, attendanceDay),
    enabled: Boolean(accessToken),
    refetchInterval: 60_000,
  });
  const [checkInSheetVisible, setCheckInSheetVisible] = useState(false);
  const [officePickupPhoto, setOfficePickupPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [photoPickerBusy, setPhotoPickerBusy] = useState(false);
  const [photoPickerError, setPhotoPickerError] = useState('');
  const todayAttendance = attendanceRecords?.[0] ?? null;
  const [attendanceNow, setAttendanceNow] = useState(() => Date.now());
  useEffect(() => {
    if (!todayAttendance || todayAttendance.check_out_at) return;
    const timer = setInterval(() => setAttendanceNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [todayAttendance?.check_in_at, todayAttendance?.check_out_at]);
  const checkInMutation = useMutation({
    mutationFn: checkInDriver,
    onSuccess: async () => {
      setCheckInSheetVisible(false);
      setOfficePickupPhoto(null);
      await queryClient.invalidateQueries({ queryKey: ['driver-attendance', attendanceDay] });
    },
  });
  const checkOutMutation = useMutation({
    mutationFn: checkOutDriver,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['driver-attendance', attendanceDay] });
    },
  });
  const attendanceActionError = checkInMutation.error ?? checkOutMutation.error;
  const attendanceBusy = checkInMutation.isPending || checkOutMutation.isPending;
  const chooseOfficePickupPhoto = async (source: 'camera' | 'library') => {
    setPhotoPickerBusy(true);
    setPhotoPickerError('');
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setPhotoPickerError('Allow camera access to take the office pickup photo.');
          return;
        }
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setPhotoPickerError('Allow photo access to choose the office pickup photo.');
          return;
        }
      }
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible });
      if (!result.canceled) setOfficePickupPhoto(result.assets[0]);
    } catch {
      setPhotoPickerError('Could not open the photo picker. Please try again.');
    } finally {
      setPhotoPickerBusy(false);
    }
  };
  const elapsedSeconds = todayAttendance
    ? todayAttendance.duration_seconds ?? Math.max(0, Math.floor(((todayAttendance.check_out_at ? new Date(todayAttendance.check_out_at).getTime() : attendanceNow) - new Date(todayAttendance.check_in_at).getTime()) / 1000))
    : 0;
  const attendanceSummary = attendanceActionError?.message
    ?? (attendanceLoadError ? 'Could not load attendance. Tap retry.'
      : attendanceLoading ? 'Loading attendance...'
      : !todayAttendance ? 'Not checked in today'
      : todayAttendance.check_out_at
        ? 'Checked out ' + formatAttendanceTime(todayAttendance.check_out_at) + ' - Worked ' + formatAttendanceDuration(elapsedSeconds)
        : 'Checked in ' + formatAttendanceTime(todayAttendance.check_in_at) + ' - Working ' + formatAttendanceDuration(elapsedSeconds));
  const attendanceDate = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const { data: assignedOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['driver-orders'],
    queryFn: listAssignedDriverOrders,
    enabled: Boolean(accessToken),
    refetchInterval: 10_000,
  });
  const driverName = driverProfile?.user.full_name || demoDriverName || 'Driver';
  const profilePhotoUrl = driverProfile?.user.profile_photo_url;
  const orderStatuses = useSelector((state: RootState) => state.orderFlow.statuses);
  const currentOrder = assignedOrders.find((order) => order.tracking_status === 'ACTIVE')
    ?? assignedOrders.find((order) => order.tracking_status === 'NOT_STARTED')
    ?? null;
  const firstName = driverName.trim().split(/\s+/)[0] || 'Driver';
  const total = assignedOrders.length;
  const delivered = assignedOrders.filter((order) => order.tracking_status === 'COMPLETED').length;
  const inTransit = assignedOrders.filter((order) => order.tracking_status === 'ACTIVE').length;
  const pending = assignedOrders.filter((order) => order.tracking_status === 'NOT_STARTED').length;
  const recentOrders = assignedOrders.slice(0, 4);
  const [menuOpen, setMenuOpen] = useState(false);
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.7, 260);
  const drawerTranslateX = useRef(new Animated.Value(-320)).current;

  useEffect(() => {
    if (!menuOpen) return;
    drawerTranslateX.setValue(-drawerWidth);
    Animated.timing(drawerTranslateX, { toValue: 0, duration: 230, useNativeDriver: true }).start();
  }, [drawerTranslateX, drawerWidth, menuOpen]);

  const closeDrawer = (route?: Href) => {
    Animated.timing(drawerTranslateX, { toValue: -drawerWidth, duration: 180, useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      setMenuOpen(false);
      if (route) router.push(route);
    });
  };

  const logout = () => {
    Animated.timing(drawerTranslateX, { toValue: -drawerWidth, duration: 180, useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      setMenuOpen(false);
      void clearToken().then(() => router.replace('/(auth)/login')).catch(() => Alert.alert('Could not log out', 'Please try again.'));
    });
  };

  const openOrder = (order: AssignedDriverOrder) => {
    router.push({ pathname: '/(driver)/(tabs)/live-tracking', params: { tripId: order._id } });
  };

  return (
    <>
    <AppScreen
      backgroundColor={colors.white}
      edges={['top', 'left', 'right']}
      scrollContentStyle={styles.scrollContent}
      contentStyle={styles.content}
    >
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open dashboard menu" onPress={() => setMenuOpen(true)} style={styles.headerButton}>
          <SymbolView name={{ ios: 'line.3.horizontal', android: 'menu', web: 'menu' }} tintColor={colors.text} size={21} />
        </Pressable>
        <View style={styles.headerRight}>
          <Pressable accessibilityRole="button" accessibilityLabel="Open notifications" onPress={() => router.push('/(driver)/notifications')} style={styles.notificationButton}>
            <SymbolView name={{ ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }} tintColor={'#111827'} size={21} />
            <View style={styles.notificationDot} />
          </Pressable>
        </View>
      </View>

      <View style={styles.greeting}>
        <AppText style={styles.greetingTitle}>Hello, {firstName} 👋</AppText>
        <AppText style={styles.greetingSubtitle}>Welcome back to your dashboard</AppText>
      </View>

      <View style={styles.attendanceCard}>
        <View style={styles.attendanceIcon}>
          <SymbolView name={{ ios: 'clock', android: 'schedule', web: 'schedule' }} tintColor={colors.brandRed} size={21} />
        </View>
        <View style={styles.attendanceCopy}>
          <AppText numberOfLines={1} style={styles.attendanceTitle}>Today Attendance</AppText>
          {todayAttendance ? <View style={styles.attendanceStatusPill}><AppText style={styles.attendanceStatusPillText}>{todayAttendance.check_out_at ? 'Completed' : 'Checked In'}</AppText></View> : null}
          <AppText style={styles.attendanceDate}>{attendanceDate}</AppText>
          <AppText numberOfLines={1} style={attendanceActionError ? styles.attendanceError : styles.attendanceSummary}>{attendanceSummary}</AppText>
        </View>
        {attendanceLoading ? <ActivityIndicator size="small" color={colors.brandRed} /> : attendanceLoadError
          ? <Pressable accessibilityRole="button" onPress={() => void refetchAttendance()} style={styles.attendanceButton}><AppText style={styles.attendanceButtonText}>Retry</AppText></Pressable>
          : todayAttendance?.check_out_at
            ? <Pressable accessibilityRole="button" accessibilityLabel="View all attendance records" onPress={() => router.push('/(driver)/(tabs)/attendance')} style={styles.attendanceButton}>
  <SymbolView name={{ ios: 'clock.arrow.circlepath', android: 'history', web: 'history' }} tintColor={colors.brandRed} size={15} />
  <AppText style={styles.attendanceButtonText}>View All</AppText>
</Pressable>
            : <Pressable accessibilityRole="button" disabled={attendanceBusy} accessibilityLabel={todayAttendance ? 'Check out of attendance' : 'Check in for attendance'} onPress={() => todayAttendance ? checkOutMutation.mutate() : setCheckInSheetVisible(true)} style={({ pressed }) => [styles.attendanceButton, pressed && { opacity: 0.8 }, attendanceBusy && { opacity: 0.6 }]}>
                {attendanceBusy ? <ActivityIndicator size="small" color={colors.brandRed} /> : <SymbolView name={{ ios: todayAttendance ? 'rectangle.portrait.and.arrow.right' : 'checkmark', android: todayAttendance ? 'logout' : 'check', web: todayAttendance ? 'logout' : 'check' }} tintColor={colors.brandRed} size={15} />}
                <AppText style={styles.attendanceButtonText}>{attendanceBusy ? 'Wait...' : todayAttendance ? 'Check Out' : 'Check In'}</AppText>
              </Pressable>}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={currentOrder ? 'Open shipment ' + (currentOrder.external_order_id || currentOrder._id) : 'No current shipment'}
        onPress={() => currentOrder ? openOrder(currentOrder) : router.push('/(driver)/(tabs)/trips')}
        style={({ pressed }) => [styles.shipmentCard, pressed && { opacity: 0.94 }]}
      >
        <View style={styles.shipmentTop}>
          <AppText variant="caption" style={styles.shipmentEyebrow}>CURRENT SHIPMENT</AppText>
          <View style={styles.shipmentStatus}>
            <View style={styles.statusDot} />
            <AppText style={styles.shipmentStatusText}>{currentOrder?.tracking_status === 'ACTIVE' ? 'In Transit' : currentOrder ? 'Assigned' : 'View orders'}</AppText>
          </View>
        </View>
        <AppText style={styles.shipmentNumber} numberOfLines={1}>{currentOrder?.external_order_id || (currentOrder ? currentOrder._id : 'No shipment assigned')}</AppText>
        {currentOrder ? (
          <>
            <View style={styles.routeRow}>
              <AppText numberOfLines={1} style={styles.routeLabel}>{currentOrder.pickup_location || 'Pickup'}</AppText>
              <View style={styles.routeLine}><View style={styles.routeVehicle}><SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={colors.brandRed} size={14} /></View></View>
              <AppText numberOfLines={1} style={[styles.routeLabel, styles.routeRight]}>{currentOrder.drop_location || 'Destination'}</AppText>
            </View>
            <View style={styles.shipmentFooter}>
              <View style={styles.shipmentFooterItem}>
                <SymbolView name={{ ios: 'mappin.and.ellipse', android: 'place', web: 'place' }} tintColor="#FFE1E5" size={14} />
                <AppText numberOfLines={1} style={styles.shipmentFooterText}>{currentOrder.scheduled_window || 'Pickup scheduled'}</AppText>
              </View>
              <AppText style={styles.shipmentFooterText}>Open tracking  ›</AppText>
            </View>
          </>
        ) : (
          <AppText style={styles.shipmentFooterText}>{ordersLoading ? 'Checking for new orders…' : 'Your new assigned shipments will appear here.'}</AppText>
        )}
      </Pressable>

      <View style={styles.quickSection}>
        <View style={styles.quickGrid}>
          {quickActions.map((action) => (
            <Pressable
              key={action.title}
              accessibilityRole="button"
              onPress={() => action.title === 'Track shipment'
                ? currentOrder ? openOrder(currentOrder) : router.push('/(driver)/(tabs)/trips')
                : router.push(action.route as Href)}
              style={({ pressed }) => [styles.quickAction, pressed && styles.quickActionPressed]}
            >
              <View style={styles.quickIcon}>
                <SymbolView name={action.icon} tintColor={colors.brandRed} size={20} />
              </View>
              <AppText variant="caption" style={styles.quickLabel}>{action.title}</AppText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <AppText style={styles.sectionTitle}>Overview</AppText>
        <AppText variant="caption" style={styles.viewAll}>This week</AppText>
      </View>
      <View style={styles.metricsGrid}>
        <MetricCard label="Total shipments" value={ordersLoading ? '—' : String(total)} icon={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tint="#30364A" background="#EEF0F5" />
        <MetricCard label="Delivered" value={ordersLoading ? '—' : String(delivered)} icon={{ ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' }} tint="#16834A" background="#E7F7ED" />
        <MetricCard label="In transit" value={ordersLoading ? '—' : String(inTransit)} icon={{ ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' }} tint={colors.brandRed} background="#FDE8EB" />
        <MetricCard label="Pending" value={ordersLoading ? '—' : String(pending)} icon={{ ios: 'clock.fill', android: 'schedule', web: 'schedule' }} tint="#A76811" background="#FFF3DC" />
      </View>

      <View style={styles.sectionHeading}>
        <AppText style={styles.sectionTitle}>Recent shipments</AppText>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/(tabs)/trips')}>
          <AppText variant="caption" style={styles.viewAll}>View all</AppText>
        </Pressable>
      </View>
      <View style={styles.recentList}>
        {ordersLoading && recentOrders.length === 0 ? (
          <View style={styles.emptyState}><ActivityIndicator color={colors.brandRed} /><AppText variant="caption" muted>Loading shipments…</AppText></View>
        ) : recentOrders.length === 0 ? (
          <View style={styles.emptyState}><AppText variant="caption" muted>No shipments to show yet.</AppText></View>
        ) : recentOrders.map((order, index) => {
          const state = orderStatus(order);
          const label = orderStatuses[order._id] || state.label;
          return (
            <Pressable key={order._id} accessibilityRole="button" onPress={() => openOrder(order)} style={[styles.recentRow, index < recentOrders.length - 1 && styles.recentRowBorder]}>
              <View style={styles.recentIcon}><SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={colors.brandRed} size={18} /></View>
              <View style={styles.recentCopy}>
                <AppText variant="label" numberOfLines={1} style={styles.recentOrder}>Order {order.external_order_id || order._id}</AppText>
                <AppText variant="caption" muted numberOfLines={1}>{order.drop_location || 'Destination pending'}</AppText>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: state.background }]}>
                <AppText variant="caption" style={{ color: state.color, fontSize: 12, fontWeight: '700' }}>{label}</AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.logisticsBanner}>
        <View style={styles.logisticsBannerCopy}>
          <AppText style={styles.logisticsHeadline}>Smart Logistics,</AppText>
          <AppText style={styles.logisticsAccent}>Delivered.</AppText>
          <View style={styles.logisticsRule} />
          <AppText style={styles.logisticsCaption}>Real-time tracking,</AppText>
          <AppText style={styles.logisticsCaption}>smarter deliveries.</AppText>
        </View>
        <Image source={require('../../assets/images/show.png')} contentFit="contain" style={styles.logisticsTruckImage} />
        <View style={styles.logisticsRoad} />
      </View>

      <Modal visible={menuOpen} transparent animationType="none" onRequestClose={() => closeDrawer()}>
        <View style={styles.drawerRoot}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => closeDrawer()} style={styles.drawerBackdrop} />
          <Animated.View style={[styles.drawer, { width: drawerWidth, transform: [{ translateX: drawerTranslateX }] }]}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerBrandRow}>
                <View style={styles.drawerBrandIdentity}>
                  <Image source={require('../../assets/images/AppIcon.png')} contentFit="contain" accessibilityLabel="Srirangam Logistics app icon" style={styles.drawerBrandIcon} />
                  <AppText numberOfLines={1} style={styles.drawerBrandName}>Srirangam Logistics</AppText>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => closeDrawer()} style={styles.drawerClose}>
                  <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={colors.white} size={18} />
                </Pressable>
              </View>
            </View>
            <View style={styles.drawerMenu}>
              <View style={styles.drawerDriver}>
                <View style={styles.drawerAvatar}>
                  {profilePhotoUrl ? <Image source={{ uri: profilePhotoUrl }} contentFit="cover" style={styles.avatarImage} /> : <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor={colors.brandRed} size={22} />}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText variant="label" numberOfLines={1} style={{ color: '#1E2330' }}>{driverName}</AppText>
                  <AppText variant="caption" style={{ color: '#73798A' }}>Driver partner</AppText>
                  <AppText variant="caption" numberOfLines={1} style={{ color: '#73798A' }}>Driver ID: {driverProfile?.user.user_code || '—'}</AppText>
                </View>
              </View>
              {menuItems.map((item) => (
                <Pressable key={item.title} accessibilityRole="button" onPress={() => closeDrawer(item.route)} style={({ pressed }) => [styles.drawerMenuItem, pressed && styles.drawerMenuItemPressed]}>
                  <View style={styles.drawerMenuIcon}><SymbolView name={item.icon} tintColor={colors.brandRed} size={20} /></View>
                  <AppText variant="label">{item.title}</AppText>
                </Pressable>
              ))}
              <View style={styles.drawerDivider} />
              <Pressable accessibilityRole="button" onPress={() => void logout()} style={({ pressed }) => [styles.drawerMenuItem, styles.drawerLogoutItem, pressed && styles.drawerMenuItemPressed]}>
                <View style={styles.drawerLogoutIcon}><SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor={colors.danger} size={19} /></View>
                <AppText variant="label" style={{ color: colors.danger }}>Log out</AppText>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </AppScreen>
      <Modal visible={checkInSheetVisible} transparent animationType="slide" onRequestClose={() => setCheckInSheetVisible(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close check-in photo sheet" onPress={() => setCheckInSheetVisible(false)} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20,24,34,0.48)' }} />
          <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.md, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: colors.white }}>
            <View style={{ width: 42, height: 4, alignSelf: 'center', borderRadius: 2, backgroundColor: '#D7D9E0' }} />
            <View style={{ gap: spacing.xxs }}>
              <AppText variant="heading" style={{ color: '#20243A', fontSize: 19 }}>Upload your office pickup photo</AppText>
              <AppText variant="caption" muted>Take a photo or choose one from your gallery before checking in.</AppText>
            </View>
            {officePickupPhoto ? (
              <View style={{ height: 170, overflow: 'hidden', borderRadius: 16, backgroundColor: '#F3F6FC' }}>
                <Image source={{ uri: officePickupPhoto.uri }} contentFit="cover" style={{ width: '100%', height: '100%' }} />
                <Pressable accessibilityRole="button" onPress={() => setOfficePickupPhoto(null)} style={{ position: 'absolute', top: 8, right: 8, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 15, backgroundColor: 'rgba(32,36,58,0.8)' }}>
                  <AppText style={{ color: colors.white, fontSize: 11, fontWeight: '700' }}>Remove</AppText>
                </Pressable>
              </View>
            ) : (
              <View style={{ height: 120, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderWidth: 1, borderStyle: 'dashed', borderColor: '#C9CDD8', borderRadius: 16, backgroundColor: '#F8F9FC' }}>
                <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} tintColor="#778095" size={27} />
                <AppText variant="caption" muted>No photo selected</AppText>
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Pressable accessibilityRole="button" disabled={photoPickerBusy} onPress={() => void chooseOfficePickupPhoto('camera')} style={{ flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 14, borderWidth: 1, borderColor: colors.brandRedSoft, backgroundColor: colors.white }}>
                <SymbolView name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }} tintColor={colors.brandRed} size={17} />
                <AppText style={{ color: colors.brandRedDark, fontSize: 12, fontWeight: '700' }}>Take photo</AppText>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={photoPickerBusy} onPress={() => void chooseOfficePickupPhoto('library')} style={{ flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 14, borderWidth: 1, borderColor: colors.brandRedSoft, backgroundColor: colors.white }}>
                <SymbolView name={{ ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' }} tintColor={colors.brandRed} size={17} />
                <AppText style={{ color: colors.brandRedDark, fontSize: 12, fontWeight: '700' }}>Choose photo</AppText>
              </Pressable>
            </View>
            {photoPickerBusy ? <AppText variant="caption" muted style={{ textAlign: 'center' }}>Opening photos…</AppText> : null}
            {photoPickerError ? <AppText style={{ color: colors.danger, fontSize: 12 }}>{photoPickerError}</AppText> : null}
            {checkInMutation.error ? <AppText style={{ color: colors.danger, fontSize: 12 }}>{checkInMutation.error.message}</AppText> : null}
            {!officePickupPhoto ? <AppText variant="caption" muted style={{ textAlign: 'center' }}>Choose a photo to enable check-in.</AppText> : null}
            <Pressable accessibilityRole="button" disabled={!officePickupPhoto || attendanceBusy} onPress={() => officePickupPhoto && checkInMutation.mutate({ uri: officePickupPhoto.uri, name: officePickupPhoto.fileName || 'office-pickup-photo.jpg' })} style={({ pressed }) => ({ minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 26, backgroundColor: !officePickupPhoto || attendanceBusy ? '#D7D9E0' : colors.brandRed, opacity: pressed ? 0.88 : 1 })}>
              {attendanceBusy ? <ActivityIndicator color={colors.white} /> : <AppText style={{ color: colors.white, fontSize: 14, fontWeight: '800' }}>Check In</AppText>}
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setCheckInSheetVisible(false)} style={{ alignItems: 'center', paddingVertical: spacing.xs }}>
              <AppText style={{ color: '#687084', fontSize: 13, fontWeight: '700' }}>Cancel</AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = {
  scrollContent: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 26, backgroundColor: colors.white },
  content: { flex: 1, maxWidth: 600, gap: 0, paddingBottom: 20 },
  header: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, paddingHorizontal: 19, paddingTop: 7, paddingBottom: 5, backgroundColor: colors.white },
  headerRight: { flexDirection: 'row' as const, alignItems: 'center' as const },
  notificationButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: '#ECEEF3', alignItems: 'center' as const, justifyContent: 'center' as const },
  headerButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.white, borderWidth: 1, borderColor: '#ECEEF3', alignItems: 'center' as const, justifyContent: 'center' as const },
  notificationDot: { position: 'absolute' as const, top: 7, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brandRed, borderWidth: 1, borderColor: colors.white },
  avatar: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: '#E8EAF0', alignItems: 'center' as const, justifyContent: 'center' as const, overflow: 'hidden' as const, backgroundColor: colors.white },
  avatarImage: { width: '100%' as const, height: '100%' as const },
  greeting: { gap: 3, paddingHorizontal: 20, paddingTop: 7, paddingBottom: 11, backgroundColor: colors.white },
  greetingTitle: { color: '#1E2330', fontSize: 23, lineHeight: 29, fontWeight: '800' as const },
  greetingSubtitle: { color: '#73798A', fontSize: 13, lineHeight: 18 },
  attendanceCard: { marginHorizontal: 15, marginTop: 2, marginBottom: 11, minHeight: 78, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, padding: 11, borderRadius: 17, backgroundColor: colors.white, borderWidth: 1, borderColor: '#ECEEF3', elevation: 1 },
  attendanceIcon: { width: 40, height: 40, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 20, backgroundColor: '#FFF0F3' },
  attendanceCopy: { flex: 1, minWidth: 0, gap: 2 },
  attendanceTitle: { flexShrink: 1, color: '#1E2330', fontSize: 16, lineHeight: 20, fontWeight: '700' as const },
  attendanceStatusPill: { alignSelf: 'flex-start' as const, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: '#FFF0F3' },
  attendanceStatusPillText: { color: colors.brandRedDark, fontSize: 10, lineHeight: 13, fontWeight: '700' as const },
  attendanceDate: { color: '#73798A', fontSize: 10, lineHeight: 13 },
  attendanceSummary: { color: '#53556E', fontSize: 9, lineHeight: 12 },
  attendanceError: { color: colors.danger },
  attendanceButton: { minHeight: 32, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 4, paddingHorizontal: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.brandRed },
  attendanceButtonText: { color: colors.brandRedDark, fontSize: 10, fontWeight: '700' as const },
  shipmentCard: { marginHorizontal: 15, marginTop: 2, marginBottom: 14, padding: 15, borderRadius: 19, backgroundColor: colors.brandRed, elevation: 3, shadowColor: '#A91A2B', shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } },
  shipmentTop: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  shipmentEyebrow: { color: '#FFE6E9', fontSize: 11, fontWeight: '800' as const, letterSpacing: 0.7 },
  shipmentStatus: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: colors.white },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#27A85C' },
  shipmentStatusText: { color: '#277446', fontSize: 11, fontWeight: '700' as const },
  shipmentNumber: { color: colors.white, fontSize: 22, lineHeight: 28, fontWeight: '800' as const, marginTop: 10 },
  routeRow: { flexDirection: 'row' as const, alignItems: 'center' as const, marginTop: 12, gap: 7 },
  routeLabel: { flex: 1, color: colors.white, fontSize: 11, lineHeight: 16 },
  routeRight: { textAlign: 'right' as const },
  routeLine: { width: 58, height: 1, borderTopWidth: 1, borderStyle: 'dashed' as const, borderColor: '#FFC4CB', alignItems: 'center' as const, justifyContent: 'center' as const },
  routeVehicle: { width: 23, height: 20, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 7, backgroundColor: colors.white },
  shipmentFooter: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 8, marginTop: 12, paddingTop: 9, borderTopWidth: 1, borderTopColor: '#FFFFFF45' },
  shipmentFooterItem: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4, flex: 1 },
  shipmentFooterText: { color: '#FFF5F6', fontSize: 11, lineHeight: 15, fontWeight: '600' as const },
  quickSection: { paddingHorizontal: 15, marginBottom: 17 },
  quickGrid: { flexDirection: 'row' as const, gap: 8 },
  quickAction: { flex: 1, minWidth: 0, minHeight: 82, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 7, paddingHorizontal: 3, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: '#ECEEF3', elevation: 1 },
  quickActionPressed: { backgroundColor: '#FFF1F3' },
  quickIcon: { width: 31, height: 31, borderRadius: 11, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: '#FFF0F3' },
  quickLabel: { color: '#353B4D', fontSize: 11, lineHeight: 14, fontWeight: '700' as const, textAlign: 'center' as const },
  sectionHeading: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, paddingHorizontal: 19, marginBottom: 8 },
  sectionTitle: { color: '#272D3B', fontSize: 17, lineHeight: 22, fontWeight: '800' as const },
  viewAll: { color: colors.brandRed, fontSize: 12, fontWeight: '700' as const },
  metricsGrid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8, paddingHorizontal: 15, marginBottom: 17 },
  metricCard: { width: '48%' as const, minHeight: 84, paddingHorizontal: 13, paddingVertical: 11, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: '#ECEEF3', elevation: 1 },
  metricTop: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  metricIcon: { width: 25, height: 25, borderRadius: 9, alignItems: 'center' as const, justifyContent: 'center' as const },
  metricValue: { color: '#111827', marginTop: 3, fontSize: 23, lineHeight: 28, fontWeight: '800' as const },
  logisticsBanner: { minHeight: 174, marginHorizontal: 12, marginTop: 16, marginBottom: 17, paddingHorizontal: 10, paddingVertical: 14, borderRadius: 22, overflow: 'hidden' as const, flexDirection: 'row' as const, alignItems: 'center' as const, backgroundColor: colors.white, borderWidth: 1, borderColor: '#F1E5E8', elevation: 4, shadowColor: '#8C1D2C', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  logisticsBannerCopy: { zIndex: 1, flex: 1 },
  logisticsHeadline: { color: '#202333', fontSize: 16, lineHeight: 21, fontWeight: '700' as const },
  logisticsAccent: { color: colors.brandRed, fontSize: 24, lineHeight: 28, fontWeight: '900' as const },
  logisticsRule: { width: 28, height: 2, marginVertical: 4, borderRadius: 1, backgroundColor: colors.brandRed },
  logisticsCaption: { color: '#3E4354', fontSize: 11, lineHeight: 15 },
  logisticsTruckImage: { width: 218, height: 126, marginLeft: 2, borderRadius: 16, backgroundColor: colors.white },
  logisticsRoad: { position: 'absolute' as const, left: 0, right: 0, bottom: 0, height: 6, backgroundColor: colors.brandRed },
  recentList: { marginHorizontal: 15, marginBottom: 8, borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: '#ECEEF3', overflow: 'hidden' as const },
  recentRow: { minHeight: 72, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, paddingHorizontal: 10, paddingVertical: 8 },
  recentRowBorder: { borderBottomWidth: 1, borderBottomColor: '#F0F1F5' },
  recentIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: '#FFF0F3' },
  recentCopy: { flex: 1, minWidth: 0, gap: 2 },
  recentOrder: { color: '#2A3040', fontSize: 13, lineHeight: 17, fontWeight: '700' as const },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12 },
  emptyState: { minHeight: 60, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 8, padding: 14 },
  drawerRoot: { flex: 1, flexDirection: 'row' as const },
  drawerBackdrop: { position: 'absolute' as const, top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20,24,34,0.48)' },
  drawer: { height: '100%' as const, backgroundColor: colors.white, borderTopRightRadius: 26, borderBottomRightRadius: 26, overflow: 'hidden' as const },
  drawerHeader: { paddingTop: 58, paddingHorizontal: 16, paddingBottom: 18, backgroundColor: colors.brandRed },
  drawerBrandRow: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  drawerBrandIdentity: { flex: 1, minWidth: 0, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginRight: 8 },
  drawerBrandIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.white },
  drawerBrandName: { flexShrink: 1, color: colors.white, fontSize: 14, lineHeight: 18, fontWeight: '800' as const },
  drawerClose: { width: 34, height: 34, borderRadius: 11, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: '#FFFFFF30' },
  drawerDriver: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11, minHeight: 68, paddingHorizontal: 8, paddingVertical: 10, marginBottom: 6, borderBottomWidth: 1, borderBottomColor: '#ECEEF3' },
  drawerAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center' as const, justifyContent: 'center' as const, overflow: 'hidden' as const, backgroundColor: '#FFF0F3' },
  drawerMenu: { paddingHorizontal: 12, paddingVertical: 10, gap: 5, backgroundColor: colors.white },
  drawerMenuItem: { minHeight: 50, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.white },
  drawerMenuItemPressed: { backgroundColor: '#FFF1F3' },
  drawerMenuIcon: { width: 34, height: 34, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 11, backgroundColor: '#FFF0F3' },
  drawerLogoutItem: { marginTop: 2 },
  drawerLogoutIcon: { width: 34, height: 34, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 11, backgroundColor: '#FDECEC' },
  drawerDivider: { height: 1, marginVertical: 8, backgroundColor: '#ECEEF3' },
};
