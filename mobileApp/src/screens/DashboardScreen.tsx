import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, type Href } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppScreen, ScreenEntry } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { useAuth } from '@/core/auth/auth-provider';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { listAssignedDriverOrders, type AssignedDriverOrder } from '@/features/tracking/driver-orders-api';
import { checkInDriver, checkOutDriver, getDriverAttendanceHistory } from '@/features/attendance/driver-attendance-api';
import { validateHumanPresenceOnDevice } from '@/features/registration/driver-photo-validation';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const menuItems = [
  { title: 'Home', route: '/(driver)/(tabs)', icon: { ios: 'house.fill', android: 'home', web: 'home' } },
  { title: 'Earnings', route: '/(driver)/(tabs)/earnings', icon: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' } },
  { title: 'Orders', route: '/(driver)/(tabs)/trips', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' } },
  { title: 'Attendance', route: '/(driver)/(tabs)/attendance', icon: { ios: 'calendar', android: 'event_available', web: 'event_available' } },
  { title: 'Leaves', route: '/(driver)/(tabs)/leaves', icon: { ios: 'calendar.badge.clock', android: 'event_available', web: 'event_available' } },
  { title: 'Support', route: '/(driver)/(tabs)/support', icon: { ios: 'questionmark.circle.fill', android: 'support_agent', web: 'support_agent' } },
  { title: 'More', route: '/(driver)/(tabs)/others', icon: { ios: 'ellipsis.circle.fill', android: 'more_horiz', web: 'more_horiz' } },
  { title: 'Profile', route: '/(driver)/(tabs)/profile', icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' } },
] as const;

const dashboardBanners = [
  { source: require('../../assets/images/banner1.png'), label: 'Banner 1' },
  { source: require('../../assets/images/banner2.png'), label: 'Banner 2' },
  { source: require('../../assets/images/banner3.png'), label: 'Banner 3' },
] as const;

const checkInConfetti = [
  { left: 25, top: 43, color: '#F3B746', rotate: '-35deg' },
  { left: 62, top: 20, color: '#101F42', rotate: '25deg' },
  { left: 101, top: 36, color: '#F2A51A', rotate: '45deg' },
  { left: 192, top: 25, color: '#101F42', rotate: '-25deg' },
  { left: 235, top: 47, color: '#F3B746', rotate: '35deg' },
  { left: 157, top: 12, color: '#F2A51A', rotate: '-45deg' },
] as const;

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
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export default function DashboardScreen() {
  const newOrderBadgePulse = useRef(new Animated.Value(0)).current;
  const checkInSuccessOpacity = useRef(new Animated.Value(0)).current;
  const checkInSuccessScale = useRef(new Animated.Value(0.82)).current;
  const checkInConfettiProgress = useRef(checkInConfetti.map(() => new Animated.Value(0))).current;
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
  const [checkInSuccessVisible, setCheckInSuccessVisible] = useState(false);
  const [officePickupPhoto, setOfficePickupPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [photoPickerBusy, setPhotoPickerBusy] = useState(false);
  const [photoPickerError, setPhotoPickerError] = useState('');
  useEffect(() => {
    if (!checkInSuccessVisible) return;
    checkInSuccessOpacity.setValue(0);
    checkInSuccessScale.setValue(0.82);
    checkInConfettiProgress.forEach((progress) => progress.setValue(0));
    const animations = [
      Animated.timing(checkInSuccessOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(checkInSuccessScale, { toValue: 1, damping: 12, stiffness: 190, useNativeDriver: true }),
      ...checkInConfettiProgress.map((progress, index) => Animated.timing(progress, { toValue: 1, duration: 700 + (index % 3) * 90, delay: index * 35, useNativeDriver: true })),
    ];
    Animated.parallel(animations).start();
    const timer = setTimeout(() => setCheckInSuccessVisible(false), 2400);
    return () => {
      clearTimeout(timer);
      animations.forEach((animation) => animation.stop());
    };
  }, [checkInSuccessVisible, checkInConfettiProgress, checkInSuccessOpacity, checkInSuccessScale]);
  const todayAttendance = attendanceRecords?.[0] ?? null;
  const [attendanceNow, setAttendanceNow] = useState(() => Date.now());
  useEffect(() => {
    if (!todayAttendance || todayAttendance.check_out_at) return;
    const timer = setInterval(() => setAttendanceNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [todayAttendance?.check_in_at, todayAttendance?.check_out_at]);
  const workedSeconds = todayAttendance
    ? todayAttendance.duration_seconds ?? Math.max(0, Math.floor(((todayAttendance.check_out_at ? new Date(todayAttendance.check_out_at).getTime() : attendanceNow) - new Date(todayAttendance.check_in_at).getTime()) / 1000))
    : null;
  const checkInMutation = useMutation({
    mutationFn: checkInDriver,
    onSuccess: async () => {
      setCheckInSheetVisible(false);
      setOfficePickupPhoto(null);
      setCheckInSuccessVisible(true);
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
  const takeOfficePickupPhoto = async () => {
    setPhotoPickerBusy(true);
    setPhotoPickerError('');
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setPhotoPickerError('Allow camera access to take the office pickup photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (!result.canceled) {
        const photo = result.assets[0];
        const validationError = await validateHumanPresenceOnDevice(photo.uri);
        if (validationError) {
          setOfficePickupPhoto(null);
          setPhotoPickerError(validationError);
        } else {
          setOfficePickupPhoto(photo);
        }
      }
    } catch {
      setPhotoPickerError('Could not validate the photo. Please retake a clear photo with your face visible.');
    } finally {
      setPhotoPickerBusy(false);
    }
  };
  const { data: assignedOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['driver-orders'],
    queryFn: listAssignedDriverOrders,
    enabled: Boolean(accessToken),
    refetchInterval: 10_000,
  });
  const driverName = driverProfile?.user.full_name || demoDriverName || 'Driver';
  const profilePhotoUrl = driverProfile?.user.profile_photo_url;
  const now = new Date();
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(now);
  const dayNumber = ({ Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 } as Record<string, number>)[weekday] ?? 1;
  const indiaMidnight = new Date(`${getIndiaDate(now)}T00:00:00+05:30`);
  const weekStart = indiaMidnight.getTime() - (dayNumber - 1) * 24 * 60 * 60 * 1000;
  const tripsThisWeek = assignedOrders.filter((order) => {
    if (!order.approved_at) return false;
    const approvedAt = new Date(order.approved_at).getTime();
    return approvedAt >= weekStart && approvedAt <= now.getTime();
  }).length;
  const newAssignedCount = assignedOrders.filter((order) => order.driver_response_status !== 'REJECTED').length;
  useEffect(() => {
    if (newAssignedCount <= 0) {
      newOrderBadgePulse.setValue(0);
      return;
    }
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(newOrderBadgePulse, { toValue: 1, duration: 1200, useNativeDriver: true }),
      Animated.delay(300),
      Animated.timing(newOrderBadgePulse, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    pulse.start();
    return () => pulse.stop();
  }, [newAssignedCount, newOrderBadgePulse]);
  const weeklyTarget = 18;
  const weeklyProgress = Math.min(Math.round((tripsThisWeek / weeklyTarget) * 100), 100);
  const remainingWeeklyOrders = Math.max(weeklyTarget - tripsThisWeek, 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const { width } = useWindowDimensions();
  const dashboardBannerWidth = Math.min(width, 600) - 30;
  const dashboardBannerRef = useRef<ScrollView>(null);
  const [dashboardBannerIndex, setDashboardBannerIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setDashboardBannerIndex((current) => {
        const next = (current + 1) % dashboardBanners.length;
        dashboardBannerRef.current?.scrollTo({ x: next * dashboardBannerWidth, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [dashboardBannerWidth]);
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
    router.push({ pathname: '/(driver)/(tabs)/trip-details', params: { tripId: order._id } });
  };

  const dashboardHeader = <DriverHeader mode="menu" rightAction="notifications" onMenuPress={() => setMenuOpen(true)} />;

  return (
    <>
    <AppScreen
      backgroundColor={colors.white}
      safeAreaColor={colors.white}
      edges={['top', 'left', 'right']}
      scrollContentStyle={styles.scrollContent}
      contentStyle={styles.content}
      fixedHeader={dashboardHeader}
    >
      <View style={styles.greeting}>
        <View style={styles.driverGreeting}>
          <View style={styles.greetingAvatar}>
            {profilePhotoUrl ? <Image source={{ uri: profilePhotoUrl }} contentFit="cover" style={styles.greetingAvatarImage} /> : <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor="#101F42" size={23} />}
          </View>
          <View style={styles.greetingCopy}>
            <AppText numberOfLines={1} style={styles.greetingTitle}>Hello, {driverName}</AppText>
            <AppText numberOfLines={1} style={styles.greetingSubtitle}>Driver ID: {driverProfile?.user.user_code || '—'} • Active</AppText>
          </View>
          <View style={[styles.dutyPill, todayAttendance && !todayAttendance.check_out_at ? styles.dutyOn : styles.dutyOff]}>
            <View style={[styles.dutyDot, todayAttendance && !todayAttendance.check_out_at ? styles.dutyDotOn : styles.dutyDotOff]} />
            <AppText style={[styles.dutyText, todayAttendance && !todayAttendance.check_out_at ? styles.dutyTextOn : styles.dutyTextOff]}>{todayAttendance && !todayAttendance.check_out_at ? 'On Duty' : 'Off Duty'}</AppText>
          </View>
        </View>
      </View>

      <View style={styles.dashboardBannerWrap}>
        <ScrollView
          ref={dashboardBannerRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => setDashboardBannerIndex(Math.round(event.nativeEvent.contentOffset.x / dashboardBannerWidth))}
          style={{ width: dashboardBannerWidth, borderRadius: 18 }}
        >
          {dashboardBanners.map((banner) => <Image key={banner.label} source={banner.source} contentFit="cover" accessibilityLabel={banner.label} style={{ width: dashboardBannerWidth, height: 190, borderRadius: 18, backgroundColor: '#EAF0F7' }} />)}
        </ScrollView>
        <View style={styles.dashboardBannerDots}>
          {dashboardBanners.map((banner, index) => <View key={banner.label} style={[styles.dashboardBannerDot, index === dashboardBannerIndex && styles.dashboardBannerDotActive]} />)}
        </View>
      </View>

      <View style={styles.attendancePromoRow}>
        <View style={styles.attendanceCard}>
          <View style={styles.attendanceTopRow}>
            <SymbolView name={{ ios: 'checkmark.circle', android: 'task_alt', web: 'task_alt' }} tintColor="#101F42" size={32} />
            <View style={styles.attendanceCopy}>
              <AppText numberOfLines={1} adjustsFontSizeToFit style={styles.attendanceTitle}>{todayAttendance ? 'Attendance Marked' : 'Attendance'}</AppText>
              {attendanceActionError ? <AppText numberOfLines={2} style={styles.attendanceError}>{attendanceActionError.message}</AppText> : null}
            </View>
          </View>
          <View style={styles.attendanceBottomRow}>
          <AppText numberOfLines={1} adjustsFontSizeToFit style={styles.attendanceSummary}>{todayAttendance ? `${formatAttendanceTime(todayAttendance.check_in_at)} • ${formatAttendanceDuration(workedSeconds ?? 0)}` : attendanceLoading ? 'Loading...' : 'Not checked in'}</AppText>
          {attendanceLoading ? <ActivityIndicator size="small" color="#101F42" /> : attendanceLoadError
            ? <Pressable accessibilityRole="button" onPress={() => void refetchAttendance()} style={styles.attendanceButton}><AppText style={styles.attendanceButtonText}>Retry</AppText></Pressable>
            : todayAttendance?.check_out_at
              ? <Pressable accessibilityRole="button" accessibilityLabel="View all attendance" onPress={() => router.push('/(driver)/(tabs)/attendance')} style={styles.attendanceButton}><AppText style={styles.attendanceButtonText}>View All</AppText><SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor="#80561C" size={12} /></Pressable>
              : <Pressable accessibilityRole="button" disabled={attendanceBusy} onPress={() => todayAttendance ? checkOutMutation.mutate() : setCheckInSheetVisible(true)} style={styles.attendanceButton}><AppText style={styles.attendanceButtonText}>{attendanceBusy ? 'Wait...' : todayAttendance ? 'Check Out' : 'Check In'}</AppText></Pressable>}
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/(tabs)/referral-earnings')} style={styles.referralCard}>
          <View style={styles.referralCopy}><AppText style={styles.referralTitle}>Refer &amp; Earn</AppText><AppText numberOfLines={2} style={styles.referralSubtitle}>Invite a driver to join the network</AppText></View>
          <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor="#97651D" size={17} />
        </Pressable>
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/(tabs)/incentives')} style={styles.milestoneCard}>
        <View style={styles.milestoneHeader}>
          <View style={styles.milestoneTitleWrap}><SymbolView name={{ ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' }} tintColor="#F1A51B" size={21} /><AppText numberOfLines={1} style={styles.milestoneTitle}>Weekly Incentive Milestone</AppText></View>
          <View style={styles.milestoneBadge}><AppText style={styles.milestoneBadgeText}>Active Target</AppText></View>
        </View>
        <AppText style={styles.milestoneValue}><AppText style={styles.milestoneAccent}>₹5,000</AppText> Incentive Target</AppText>
        <View style={styles.milestoneProgressMeta}>
          <AppText style={styles.milestoneSupporting}>{ordersLoading ? '�' : tripsThisWeek} / {weeklyTarget} Orders Completed</AppText>
          <AppText style={styles.milestonePercent}>{ordersLoading ? '�' : weeklyProgress}%</AppText>
        </View>
        <View style={styles.milestoneTimeline}>
          <View style={styles.milestoneTrack}><View style={[styles.milestoneFill, { width: `${weeklyProgress}%` }]} /></View>
          {[0, 28, 56, weeklyProgress, 100].map((position, index) => <View key={`${position}-${index}`} style={[styles.milestoneDot, { left: `${position}%` }, index < 3 || (index === 3 && weeklyProgress > 0) ? styles.milestoneDotComplete : null, index === 3 ? styles.milestoneDotCurrent : null]} />)}
          <SymbolView name={{ ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor="#F3B746" size={21} style={[styles.milestoneTruck, { left: `${weeklyProgress}%` }]} />
        </View>
        <View style={styles.milestoneLabels}>
          <AppText style={[styles.milestoneStepLabel, { left: '23%' }]}>5</AppText>
          <AppText style={[styles.milestoneStepLabel, { left: '51%' }]}>10</AppText>
          <AppText style={[styles.milestoneCurrentLabel, { left: `${Math.min(Math.max(weeklyProgress, 12), 82)}%` }]}>{tripsThisWeek} • Current</AppText>
          <AppText style={styles.milestoneGoalLabel}>18 • Goal</AppText>
        </View>
        <AppText numberOfLines={2} style={styles.milestoneFooter}>{ordersLoading ? 'Updating your weekly progress...' : `${remainingWeeklyOrders} more orders to unlock ₹5,000 bonus • Closes Sunday`}</AppText>
      </Pressable>

      <View style={styles.quickSection}><View style={styles.quickGrid}>
        {[
          { title: 'New Orders', icon: { ios: 'cube', android: 'deployed_code', web: 'deployed_code' }, route: '/(driver)/(tabs)/trips' },
          { title: 'Leaves', icon: { ios: 'calendar.badge.clock', android: 'event_available', web: 'event_available' }, route: '/(driver)/(tabs)/leaves' },
          { title: 'Support', icon: { ios: 'lifepreserver', android: 'support_agent', web: 'support_agent' }, route: '/(driver)/(tabs)/support' },
          { title: 'More', icon: { ios: 'ellipsis.circle', android: 'more_horiz', web: 'more_horiz' }, route: '/(driver)/(tabs)/others' },
        ].map((action, index) => (
          <ScreenEntry key={action.title} index={index} style={{ flex: 1 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.title === 'New Orders' ? `New Orders, ${newAssignedCount} assigned` : action.title}
            onPress={() => router.push(action.route as Href)}
            style={({ pressed }) => [styles.quickAction, pressed && styles.quickActionPressed]}
          >
            {({ pressed }) => (
              <>
                <View style={styles.quickIconWrap}>
                  <SymbolView name={action.icon} tintColor={'#101F42'} size={action.title === 'New Orders' ? 32 : 25} />
                  {action.title === 'New Orders' && newAssignedCount > 0 ? (
                    <View style={styles.newOrderBadgeWrap}>
                      <Animated.View
                        style={[
                          styles.newOrderBadgePulse,
                          {
                            opacity: newOrderBadgePulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
                            transform: [{ scale: newOrderBadgePulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.9] }) }],
                          },
                        ]}
                      />
                      <View style={styles.newOrderBadge}>
                        <AppText numberOfLines={1} style={styles.newOrderBadgeText}>{newAssignedCount}</AppText>
                      </View>
                    </View>
                  ) : null}
                </View>
                <AppText numberOfLines={1} style={[styles.quickLabel, pressed && styles.quickLabelPressed]}>{action.title}</AppText>
              </>
            )}
          </Pressable>
          </ScreenEntry>
        ))}
      </View></View>

      <View style={styles.sectionHeading}><AppText style={styles.sectionTitle}>Recent History</AppText><Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/(tabs)/trips')} style={styles.viewAllButton}><AppText style={styles.viewAll}>View All →</AppText></Pressable></View>
      <View style={styles.recentList}>
        {assignedOrders.slice(0, 4).map((order, index) => <ScreenEntry key={order._id} index={index}><Pressable accessibilityRole="button" onPress={() => openOrder(order)} style={[styles.recentRow, index < Math.min(assignedOrders.length, 4) - 1 && styles.recentRowBorder]}>
          <View style={[styles.recentIcon, order.tracking_status === 'COMPLETED' && styles.recentIconComplete]}><SymbolView name={{ ios: order.tracking_status === 'COMPLETED' ? 'checkmark' : 'cube.box', android: order.tracking_status === 'COMPLETED' ? 'check' : 'view_in_ar', web: order.tracking_status === 'COMPLETED' ? 'check' : 'view_in_ar' }} tintColor={order.tracking_status === 'COMPLETED' ? colors.white : colors.primaryDark} size={19} /></View>
          <View style={styles.recentCopy}><AppText numberOfLines={1} style={styles.recentOrder}>Order {order.external_order_id || order.order_id}</AppText><AppText numberOfLines={1} style={styles.recentMeta}>{order.pickup_location || 'Pickup'} ? {order.drop_location || 'Destination'}</AppText></View>
          <AppText style={[styles.recentStatus, order.tracking_status === 'COMPLETED' && styles.recentStatusComplete]}>{order.tracking_status === 'COMPLETED' ? 'Completed' : order.tracking_status === 'ACTIVE' ? 'In progress' : 'Assigned'}</AppText>
        </Pressable></ScreenEntry>)}
        {!assignedOrders.length ? <View style={styles.emptyState}><AppText style={styles.emptyOrderText}>{ordersLoading ? 'Loading order history...' : 'No recent orders yet.'}</AppText></View> : null}
      </View>


      <Modal visible={menuOpen} transparent animationType="none" onRequestClose={() => closeDrawer()}>
        <View style={styles.drawerRoot}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => closeDrawer()} style={styles.drawerBackdrop} />
          <Animated.View style={[styles.drawer, { width: drawerWidth, transform: [{ translateX: drawerTranslateX }] }]}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerBrandRow}>
                <View style={styles.drawerBrandIdentity}>
                  <Image source={require('../../assets/images/AppIcon.png')} contentFit="contain" accessibilityLabel="Srirangam app icon" style={styles.drawerBrandIcon} />
                  <AppText numberOfLines={1} style={styles.drawerBrandName}>Srirangam</AppText>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => closeDrawer()} style={styles.drawerClose}>
                  <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={colors.white} size={18} />
                </Pressable>
              </View>
            </View>
            <View style={styles.drawerMenu}>
              <View style={styles.drawerDriver}>
                <View style={styles.drawerAvatar}>
                  {profilePhotoUrl ? <Image source={{ uri: profilePhotoUrl }} contentFit="cover" style={styles.avatarImage} /> : <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor={'#F2A51A'} size={22} />}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText variant="label" numberOfLines={1} style={{ color: '#101F42', fontWeight: '700' }}>{driverName}</AppText>
                  <AppText variant="caption" style={{ color: '#73798A' }}>Driver partner</AppText>
                  <AppText variant="caption" numberOfLines={1} style={{ color: '#73798A' }}>Driver ID: {driverProfile?.user.user_code || '—'}</AppText>
                </View>
              </View>
              {menuItems.map((item) => (
                <Pressable key={item.title} accessibilityRole="button" onPress={() => closeDrawer(item.route)} style={({ pressed }) => [styles.drawerMenuItem, pressed && styles.drawerMenuItemPressed]}>
                  <View style={styles.drawerMenuIcon}><SymbolView name={item.icon} tintColor={'#F2A51A'} size={20} /></View>
                  <AppText variant="label" style={{ color: '#101F42', fontSize: 14, fontWeight: '600' }}>{item.title}</AppText>
                </Pressable>
              ))}
              <View style={styles.drawerDivider} />
              <Pressable accessibilityRole="button" onPress={() => void logout()} style={({ pressed }) => [styles.drawerMenuItem, styles.drawerLogoutItem, pressed && styles.drawerMenuItemPressed]}>
                <View style={styles.drawerLogoutIcon}><SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor={'#F2A51A'} size={19} /></View>
                <AppText variant="label" style={{ color: '#101F42', fontSize: 15, fontWeight: '700', letterSpacing: 1.1 }}>Logout</AppText>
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
              <AppText variant="caption" muted>Take a photo with your face visible before checking in.</AppText>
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
            <Pressable accessibilityRole="button" disabled={photoPickerBusy} onPress={() => void takeOfficePickupPhoto()} style={{ width: '82%', minHeight: 46, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 24, borderWidth: 1.5, borderColor: colors.yellow, backgroundColor: colors.white }}>
              <SymbolView name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }} tintColor={colors.orange} size={17} />
              <AppText style={{ color: colors.orange, fontSize: 12, fontWeight: '700' }}>Take photo</AppText>
            </Pressable>
            {photoPickerBusy ? <AppText variant="caption" muted style={{ textAlign: 'center' }}>Taking and checking photo...</AppText> : null}
            {photoPickerError ? <AppText style={{ color: colors.danger, fontSize: 12 }}>{photoPickerError}</AppText> : null}
            {checkInMutation.error ? <AppText style={{ color: colors.danger, fontSize: 12 }}>{checkInMutation.error.message}</AppText> : null}
            {!officePickupPhoto ? <AppText variant="caption" muted style={{ textAlign: 'center' }}>Take a photo to enable check-in.</AppText> : null}
            <Pressable accessibilityRole="button" disabled={!officePickupPhoto || attendanceBusy} onPress={() => officePickupPhoto && checkInMutation.mutate({ uri: officePickupPhoto.uri, name: officePickupPhoto.fileName || 'office-pickup-photo.jpg' })} style={({ pressed }) => ({ minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 26, backgroundColor: !officePickupPhoto || attendanceBusy ? '#D7D9E0' : colors.navy, opacity: pressed ? 0.88 : 1 })}>
              {attendanceBusy ? <ActivityIndicator color={colors.white} /> : <AppText style={{ color: colors.white, fontSize: 14, fontWeight: '800' }}>Check In</AppText>}
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setCheckInSheetVisible(false)} style={{ alignItems: 'center', paddingVertical: spacing.xs }}>
              <AppText style={{ color: '#687084', fontSize: 13, fontWeight: '700' }}>Cancel</AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal visible={checkInSuccessVisible} transparent animationType="none" onRequestClose={() => setCheckInSuccessVisible(false)}>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss check-in success message" onPress={() => setCheckInSuccessVisible(false)} style={styles.checkInSuccessBackdrop}>
          <View style={styles.checkInSuccessStage} pointerEvents="none">
            {checkInConfetti.map((piece, index) => {
              const progress = checkInConfettiProgress[index];
              return <Animated.View key={`checkin-confetti-${index}`} style={[styles.checkInConfettiPiece, { left: piece.left, top: piece.top, backgroundColor: piece.color, opacity: progress.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -54] }) }, { rotate: piece.rotate }] }]} />;
            })}
            <Animated.View style={[styles.checkInSuccessCard, { opacity: checkInSuccessOpacity, transform: [{ scale: checkInSuccessScale }] }]}>
              <View style={styles.checkInSuccessIcon}><SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor="#101F42" size={22} /></View>
              <AppText style={styles.checkInSuccessTitle}>Today&apos;s Check-in</AppText>
              <AppText style={styles.checkInSuccessSubtitle}>Successful!</AppText>
            </Animated.View>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = {
  scrollContent: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 26, backgroundColor: '#F4F7FB' },
  content: { flex: 1, maxWidth: 600, gap: 0, paddingBottom: 20 },
  avatar: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: '#E8EAF0', alignItems: 'center' as const, justifyContent: 'center' as const, overflow: 'hidden' as const, backgroundColor: colors.white },
  avatarImage: { width: '100%' as const, height: '100%' as const },
  greeting: { marginHorizontal: 15, marginTop: 7, marginBottom: 14, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 1 },
  driverGreeting: { minHeight: 64, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  greetingAvatar: { width: 50, height: 50, alignItems: 'center' as const, justifyContent: 'center' as const, overflow: 'hidden' as const, borderRadius: 25, backgroundColor: '#E8ECF3' },
  greetingAvatarImage: { width: '100%' as const, height: '100%' as const },
  greetingCopy: { flex: 1, minWidth: 0, gap: 2 },
  greetingTitle: { color: '#101F42', fontSize: 18, lineHeight: 23, fontWeight: '700' as const },
  greetingSubtitle: { color: '#555D6B', fontSize: 12, lineHeight: 17 },
  dutyPill: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 18, borderWidth: 1 },
  dutyOn: { borderColor: '#9DDCB8', backgroundColor: '#EBF8F0' },
  dutyOff: { borderColor: '#D9DDE5', backgroundColor: '#F5F6F8' },
  dutyDot: { width: 8, height: 8, borderRadius: 4 },
  dutyDotOn: { backgroundColor: '#27935B' },
  dutyDotOff: { backgroundColor: '#8790A0' },
  dutyText: { fontSize: 11, lineHeight: 15, fontWeight: '600' as const },
  dutyTextOn: { color: '#21834D' },
  dutyTextOff: { color: '#697282' },
  summaryCards: { flexDirection: 'row' as const, gap: 9, marginHorizontal: 15, marginBottom: 4 },
  summaryCard: { flex: 1, minHeight: 118, justifyContent: 'center' as const, gap: 5, paddingHorizontal: 11, paddingVertical: 12, borderRadius: 17, borderWidth: 1, borderColor: '#DDE1E8', backgroundColor: colors.white, elevation: 1 },
  summaryLabel: { color: '#606979', fontSize: 11, lineHeight: 15 },
  summaryValue: { color: '#101F42', fontSize: 20, lineHeight: 25, fontWeight: '700' as const },
  assignedHeading: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 8, marginHorizontal: 16, marginTop: 5 },
  assignedTitle: { flex: 1, color: '#101F42', fontSize: 19, lineHeight: 25, fontWeight: '600' as const },
  acceptanceBadge: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 9, backgroundColor: '#FFF1D8' },
  acceptanceBadgeText: { color: '#986415', fontSize: 9, lineHeight: 12, fontWeight: '700' as const },
  assignedOrderCard: { marginHorizontal: 15, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: '#DDE1E8', backgroundColor: colors.white, elevation: 2, shadowColor: '#101F42', shadowOpacity: 0.07, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  managerRow: { minHeight: 58, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  managerIcon: { width: 38, height: 38, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 13, backgroundColor: '#EEF1F7' },
  assignedCopy: { flex: 1, minWidth: 0, gap: 2 },
  assignedName: { color: '#172139', fontSize: 14, lineHeight: 19, fontWeight: '600' as const },
  assignedMeta: { color: '#687080', fontSize: 12, lineHeight: 17 },
  callBadge: { width: 40, height: 40, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 13, borderWidth: 1, borderColor: '#E5E8EF', backgroundColor: '#FAFBFC' },
  cardDivider: { height: 1, marginVertical: 9, backgroundColor: '#E6E9EF' },
  orderDetailRow: { minHeight: 40, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  detailText: { flex: 1, color: '#4F5868', fontSize: 12, lineHeight: 18 },
  emptyOrderText: { paddingVertical: 12, color: '#687080', fontSize: 13, lineHeight: 20 },
  acceptOrderButton: { minHeight: 54, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 10, marginHorizontal: 15, marginTop: 2, borderRadius: 16, borderWidth: 2, borderColor: '#E99413', backgroundColor: '#101F42', elevation: 2 },
  acceptOrderText: { color: '#FFFFFF', fontSize: 16, lineHeight: 22, fontWeight: '700' as const },
  orderError: { marginHorizontal: 18, color: colors.danger, fontSize: 12 },
  attendancePromoRow: { flexDirection: 'row' as const, gap: 10, marginHorizontal: 15, marginTop: 3, marginBottom: 15 },
  referralCard: { flex: 1, minWidth: 0, minHeight: 78, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: '#E9C98E', backgroundColor: '#FFF4DF' },
  referralCopy: { flex: 1, minWidth: 0, gap: 5 },
  referralTitle: { color: '#80561C', fontSize: 12, lineHeight: 16, fontWeight: '700' as const },
  referralSubtitle: { color: '#72592F', fontSize: 10, lineHeight: 14 },
  milestoneCard: { marginHorizontal: 15, marginBottom: 17, paddingHorizontal: 15, paddingVertical: 15, borderRadius: 18, backgroundColor: '#101F42', elevation: 3, shadowColor: '#101F42', shadowOpacity: 0.16, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  milestoneHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 8 },
  milestoneTitleWrap: { flex: 1, minWidth: 0, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  milestoneTitle: { flex: 1, color: colors.white, fontSize: 14, lineHeight: 19, fontWeight: '700' as const },
  milestoneBadge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 14, backgroundColor: '#463C2E' },
  milestoneBadgeText: { color: '#F3B746', fontSize: 9, lineHeight: 12, fontWeight: '700' as const },
  milestoneValue: { marginTop: 13, color: colors.white, fontSize: 21, lineHeight: 28, fontWeight: '700' as const },
  milestoneAccent: { color: '#F2A51A', fontSize: 25, lineHeight: 30, fontWeight: '800' as const },
  milestoneProgressMeta: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 8, marginTop: 13 },
  milestoneSupporting: { flex: 1, color: '#D6DCE8', fontSize: 11, lineHeight: 16 },
  milestonePercent: { color: '#F3B746', fontSize: 12, lineHeight: 17, fontWeight: '700' as const },
  milestoneTimeline: { height: 22, justifyContent: 'center' as const, marginTop: 3 },
  milestoneTrack: { height: 8, overflow: 'hidden' as const, borderRadius: 5, backgroundColor: '#39445D' },
  milestoneFill: { height: '100%' as const, borderRadius: 5, backgroundColor: '#F3A51B' },
  milestoneDot: { position: 'absolute' as const, top: 0, width: 15, height: 15, marginLeft: -7, borderRadius: 8, borderWidth: 2, borderColor: '#101F42', backgroundColor: '#39445D' },
  milestoneDotComplete: { backgroundColor: '#F3A51B' },
  milestoneDotCurrent: { borderColor: '#FFFFFF', backgroundColor: '#F3A51B' },
  milestoneTruck: { position: 'absolute' as const, top: -3, marginLeft: 7, zIndex: 2, elevation: 2 },
  milestoneLabels: { position: 'relative' as const, height: 23 },
  milestoneStepLabel: { position: 'absolute' as const, top: 1, color: '#D6DCE8', fontSize: 10, lineHeight: 14, transform: [{ translateX: -3 }] },
  milestoneCurrentLabel: { position: 'absolute' as const, top: 1, marginLeft: -28, color: '#F3B746', fontSize: 10, lineHeight: 14, fontWeight: '700' as const },
  milestoneGoalLabel: { position: 'absolute' as const, top: 1, right: 0, color: '#D6DCE8', fontSize: 10, lineHeight: 14 },
  milestoneFooter: { marginTop: 5, color: '#D6DCE8', fontSize: 10, lineHeight: 15 },
  dashboardBannerWrap: { alignItems: 'center' as const, gap: 8, marginHorizontal: 15, marginBottom: 16 },
  dashboardBannerDots: { flexDirection: 'row' as const, justifyContent: 'center' as const, gap: 6 },
  dashboardBannerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#CBD2DE' },
  dashboardBannerDotActive: { width: 17, backgroundColor: '#101F42' },
  attendanceCard: { flex: 1.4, minWidth: 0, minHeight: 86, justifyContent: 'space-between' as const, gap: 7, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9' },
  attendanceTopRow: { minWidth: 0, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7 },
  attendanceBottomRow: { minHeight: 26, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 5 },
  attendanceIcon: { width: 40, height: 40, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 20, backgroundColor: '#FFF3DF' },
  attendanceCopy: { flex: 1, minWidth: 0, gap: 2 },
  attendanceTitle: { flexShrink: 1, color: '#1E2330', fontSize: 16, lineHeight: 21, fontWeight: '700' as const },
  attendanceStatusPill: { alignSelf: 'flex-start' as const, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: '#FFF3DF' },
  attendanceStatusPillText: { color: '#A76811', fontSize: 10, lineHeight: 13, fontWeight: '700' as const },
  attendanceDate: { color: '#73798A', fontSize: 10, lineHeight: 13 },
  attendanceSummary: { flex: 1, minWidth: 0, color: '#343B4B', fontSize: 12, lineHeight: 16, fontWeight: '600' as const },
  attendanceError: { flex: 1, color: colors.danger, fontSize: 9, lineHeight: 12 },
  attendanceButton: { minHeight: 27, flexShrink: 0, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 4, paddingHorizontal: 8, borderRadius: 14, borderWidth: 1, borderColor: '#D6DCE8', backgroundColor: '#E1E6EF' },
  attendanceButtonText: { color: '#101F42', fontSize: 10, fontWeight: '700' as const },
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
  quickGrid: { flexDirection: 'row' as const, gap: 8, minHeight: 82, alignItems: 'center' as const, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 2, shadowColor: '#101F42', shadowOpacity: 0.06, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  quickAction: { flex: 1, minWidth: 0, minHeight: 68, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 8, paddingHorizontal: 3, borderRadius: 12, backgroundColor: 'transparent' },
  quickActionPressed: { backgroundColor: '#EEF2F8' },
  quickIconWrap: { width: 40, height: 38, alignItems: 'center' as const, justifyContent: 'center' as const, position: 'relative' as const },
  newOrderBadgeWrap: { position: 'absolute' as const, top: -8, right: -9, minWidth: 24, height: 24, alignItems: 'center' as const, justifyContent: 'center' as const, zIndex: 2 },
  newOrderBadgePulse: { position: 'absolute' as const, width: 24, height: 24, borderRadius: 12, backgroundColor: '#F1A51B' },
  newOrderBadge: { position: 'relative' as const, zIndex: 2, elevation: 3, minWidth: 24, height: 24, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 6, borderRadius: 12, backgroundColor: '#F1A51B', borderWidth: 1, borderColor: colors.white },
  newOrderBadgeText: { color: '#101F42', fontSize: 11, lineHeight: 14, fontWeight: '800' as const },
  quickIcon: { width: 31, height: 31, borderRadius: 11, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: '#FFF0F3' },
  quickLabel: { color: '#101F42', fontSize: 12, lineHeight: 16, fontWeight: '600' as const, textAlign: 'center' as const },
  quickLabelPressed: { color: '#101F42' },
  sectionHeading: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, paddingHorizontal: 19, marginBottom: 8 },
  sectionTitle: { color: '#272D3B', fontSize: 17, lineHeight: 22, fontWeight: '800' as const },
  viewAllButton: { minWidth: 82, minHeight: 34, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 8 },
  viewAll: { color: '#E99413', fontSize: 13, fontWeight: '700' as const },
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
  recentList: { marginHorizontal: 15, marginBottom: 8, gap: 9 },
  recentRow: { minHeight: 72, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 2, shadowColor: '#101F42', shadowOpacity: 0.06, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  recentRowBorder: {},
  recentIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: '#EEF1F7' },
  recentIconComplete: { backgroundColor: '#27935B' },
  recentCopy: { flex: 1, minWidth: 0, gap: 2 },
  recentOrder: { color: '#101F42', fontSize: 16, lineHeight: 21, fontWeight: '700' as const },
  recentMeta: { color: '#555D6B', fontSize: 12, lineHeight: 17 },
  recentStatus: { color: '#34415D', fontSize: 11, lineHeight: 15, fontWeight: '700' as const },
  recentStatusComplete: { color: '#21834D' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12 },
  emptyState: { minHeight: 60, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 8, padding: 14 },
  checkInSuccessBackdrop: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: 'rgba(10,18,36,0.38)' },
  checkInSuccessStage: { width: 280, height: 190, alignItems: 'center' as const, justifyContent: 'center' as const },
  checkInConfettiPiece: { position: 'absolute' as const, width: 7, height: 12, borderRadius: 2, zIndex: 2 },
  checkInSuccessCard: { width: 238, minHeight: 144, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 4, paddingHorizontal: 18, paddingVertical: 16, borderRadius: 20, borderWidth: 1.5, borderColor: '#F3B746', backgroundColor: '#101F42', elevation: 8, shadowColor: '#101F42', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  checkInSuccessIcon: { width: 42, height: 42, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 4, borderRadius: 21, backgroundColor: '#F3B746' },
  checkInSuccessTitle: { color: '#F3B746', fontSize: 15, lineHeight: 20, fontWeight: '800' as const },
  checkInSuccessSubtitle: { color: colors.white, fontSize: 13, lineHeight: 18, fontWeight: '600' as const },
  drawerRoot: { flex: 1, flexDirection: 'row' as const },
  drawerBackdrop: { position: 'absolute' as const, top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20,24,34,0.48)' },
  drawer: { height: '100%' as const, backgroundColor: colors.white, borderTopRightRadius: 26, borderBottomRightRadius: 26, overflow: 'hidden' as const },
  drawerHeader: { paddingTop: 58, paddingHorizontal: 16, paddingBottom: 18, backgroundColor: '#101F42' },
  drawerBrandRow: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  drawerBrandIdentity: { flex: 1, minWidth: 0, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginRight: 8 },
  drawerBrandIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.white },
  drawerBrandName: { flexShrink: 1, color: colors.white, fontSize: 14, lineHeight: 18, fontWeight: '800' as const },
  drawerClose: { width: 34, height: 34, borderRadius: 11, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: '#263557' },
  drawerDriver: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11, minHeight: 68, paddingHorizontal: 8, paddingVertical: 10, marginBottom: 6, borderBottomWidth: 1, borderBottomColor: '#ECEEF3' },
  drawerAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center' as const, justifyContent: 'center' as const, overflow: 'hidden' as const, backgroundColor: '#FFF3DF' },
  drawerMenu: { paddingHorizontal: 12, paddingVertical: 10, gap: 5, backgroundColor: colors.white },
  drawerMenuItem: { minHeight: 50, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.white },
  drawerMenuItemPressed: { backgroundColor: '#F6F7FB' },
  drawerMenuIcon: { width: 34, height: 34, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 11, backgroundColor: '#FFF3DF' },
  drawerLogoutItem: { marginTop: 2 },
  drawerLogoutIcon: { width: 34, height: 34, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 11, backgroundColor: '#FFF3DF' },
  drawerDivider: { height: 1, marginVertical: 8, backgroundColor: '#DDE2E9' },
};
