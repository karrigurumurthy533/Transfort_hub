import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Alert, Animated, Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { SymbolView } from 'expo-symbols';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import type { RootState } from '@/store';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { StatusPill } from '@/shared/components/status-pill';
import { useAuth } from '@/core/auth/auth-provider';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const menuItems = [
  { title: 'Home', route: '/(driver)/(tabs)', icon: { ios: 'house.fill', android: 'home', web: 'home' } },
  { title: 'Earnings', route: '/(driver)/(tabs)/earnings', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' } },
  { title: 'Attendance', route: '/(driver)/(tabs)/attendance', icon: { ios: 'calendar', android: 'event_available', web: 'event_available' } },
  { title: 'Expenses', route: '/(driver)/(tabs)/expenses', icon: { ios: 'creditcard.fill', android: 'receipt_long', web: 'receipt_long' } },
  { title: 'Others', route: '/(driver)/(tabs)/others', icon: { ios: 'ellipsis.circle.fill', android: 'more_horiz', web: 'more_horiz' } },
  { title: 'Profile', route: '/(driver)/(tabs)/profile', icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' } },
] as const;

const todayOrders = [
  { time: '10:30 AM', id: 'ZP78456321', address: '42, Green Park, Hyderabad', status: 'In Progress', tone: 'warning' },
  { time: '11:45 AM', id: 'ZP78456339', address: 'Central Market, Hyderabad', status: 'Upcoming', tone: 'neutral' },
  { time: '01:15 PM', id: 'ZP78456352', address: 'Jubilee Hills, Hyderabad', status: 'Upcoming', tone: 'neutral' },
] as const;

const recentActivity = [
  { title: 'New order assigned', detail: 'Order #ZP78456321 - 09:45 AM', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }, tint: colors.primary },
  { title: 'Payout received', detail: 'Rs. 1,200 - Yesterday', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' }, tint: colors.primary },
  { title: 'Delivery completed', detail: 'Order #ZP78456299 - Yesterday', icon: { ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' }, tint: colors.primary },
] as const;
function Metric({ label, value, tint, icon, flex = 1 }: { label: string; value: string; tint: string; icon: ComponentProps<typeof SymbolView>['name']; flex?: number }) {
  return (
    <View style={{ flex, minWidth: 0, alignItems: 'center', gap: 2, paddingVertical: spacing.xxs, paddingHorizontal: 1, borderRadius: 10, backgroundColor: colors.surfaceMuted }}>
      <SymbolView name={icon} tintColor={tint} size={13} />
      <AppText variant="label" style={{ color: tint, fontSize: 22, lineHeight: 26, fontWeight: '800' }}>{value}</AppText>
      <AppText variant="caption" muted style={{ fontSize: 10, lineHeight: 13 }}>{label}</AppText>
    </View>
  );
}

export default function DashboardScreen() {
  const { demoDriverName, clearToken } = useAuth();
  const { data: driverProfile } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const driverName = driverProfile?.user.full_name || demoDriverName || 'Driver';
  const profilePhotoUrl = driverProfile?.user.profile_photo_url;
  const orderStatuses = useSelector((state: RootState) => state.orderFlow.statuses);
  const [menuOpen, setMenuOpen] = useState(false);
  const firstName = driverName.trim().split(/\s+/)[0];
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.84, 320);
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

  return (
    <AppScreen
      backgroundColor={colors.primaryDark}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
    >
            <View style={{ backgroundColor: colors.primaryDark, paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.sm, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Open dashboard menu" onPress={() => setMenuOpen(true)} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.12)' }}>
            <SymbolView name={{ ios: 'line.3.horizontal', android: 'menu', web: 'menu' }} tintColor={colors.white} size={21} />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Open notifications" onPress={() => router.push('/(driver)/notifications')} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.12)' }}>
              <SymbolView name={{ ios: 'bell.badge.fill', android: 'notifications', web: 'notifications' }} tintColor={colors.white} size={20} />
              <View style={{ position: 'absolute', top: 8, right: 9, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.danger, borderWidth: 1, borderColor: colors.primaryDark }} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => router.navigate('/(driver)/(tabs)/profile')} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: colors.gold, padding: 2, backgroundColor: colors.primaryDark, overflow: 'hidden', elevation: 2 }}>
              {profilePhotoUrl ? <Image source={{ uri: profilePhotoUrl }} contentFit="cover" accessibilityLabel={`${driverName} profile photo`} style={{ width: '100%', height: '100%', borderRadius: 18, backgroundColor: colors.primaryDark }} /> : <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor={colors.goldSoft} size={22} />}
            </Pressable>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <View style={{ flex: 1, gap: spacing.xxs }}>
            <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>TRANSPORTHUB DRIVER</AppText>
            <AppText variant="title" style={{ color: colors.white, fontSize: 22, lineHeight: 27 }}>{firstName ? 'Welcome, ' + firstName : 'Your dashboard'}</AppText>
            <AppText style={{ color: colors.goldSoft }}>Your daily work, all in one place.</AppText>
          </View>
          <Image source={require('../../assets/images/driver-rider.png')} contentFit="contain" accessibilityLabel="TransportHub delivery rider" style={{ width: 108, height: 120, marginRight: -spacing.xxs }} />
        </View>
        <SurfaceCard style={{ padding: spacing.xs, marginHorizontal: -spacing.md, marginBottom: -40, zIndex: 2, elevation: 4 }}>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            <Metric label="Assigned" value="8" tint={colors.primaryDark} flex={1} icon={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} />
            <Metric label="Pending" value="3" tint={colors.warning} flex={1} icon={{ ios: 'clock.fill', android: 'schedule', web: 'schedule' }} />
            <Metric label="Completed" value="5" tint={colors.success} flex={1} icon={{ ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' }} />
            <Metric label="Cancelled" value="2" tint={colors.danger} flex={1} icon={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }} />
          </View>
        </SurfaceCard>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
                <View style={{ height: 172, marginTop: spacing.lg, marginHorizontal: -spacing.md, overflow: 'hidden', borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: '#F2F4EE' }}>
          <Svg width="100%" height="100%" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice">
            <Rect x="0" y="0" width="360" height="180" fill="#F2F4EE" />
            <Path d="M0 0H105L86 42H0ZM268 0H360V48L315 55L285 34ZM0 128L42 119L66 180H0ZM292 133L360 117V180H276Z" fill="#DCEBCF" />
            <Path d="M-12 45C48 24 91 59 147 47S258 17 373 48M-14 102C47 83 98 113 157 101S272 77 373 108M48 -12C60 37 41 83 59 196M132 -12C119 30 143 69 129 193M218 -10C203 35 227 76 213 193M303 -10C285 34 315 77 295 193" fill="none" stroke="#D8DDD4" strokeWidth="20" strokeLinecap="round" />
            <Path d="M-12 45C48 24 91 59 147 47S258 17 373 48M-14 102C47 83 98 113 157 101S272 77 373 108M48 -12C60 37 41 83 59 196M132 -12C119 30 143 69 129 193M218 -10C203 35 227 76 213 193M303 -10C285 34 315 77 295 193" fill="none" stroke="#FFFFFF" strokeWidth="15" strokeLinecap="round" />
            <Rect x="17" y="17" width="31" height="13" rx="3" fill="#E8EAE4" />
            <Rect x="94" y="12" width="24" height="17" rx="3" fill="#E8EAE4" />
            <Rect x="159" y="18" width="34" height="15" rx="3" fill="#E8EAE4" />
            <Rect x="239" y="17" width="27" height="15" rx="3" fill="#E8EAE4" />
            <Rect x="72" y="63" width="28" height="14" rx="3" fill="#E8EAE4" />
            <Rect x="154" y="62" width="32" height="17" rx="3" fill="#E8EAE4" />
            <Rect x="243" y="61" width="29" height="14" rx="3" fill="#E8EAE4" />
            <Rect x="18" y="91" width="25" height="15" rx="3" fill="#E8EAE4" />
            <Rect x="171" y="121" width="29" height="14" rx="3" fill="#E8EAE4" />
            <Rect x="230" y="129" width="34" height="16" rx="3" fill="#E8EAE4" />
            <Path d="M55 151C83 131 103 126 132 131S177 113 196 112S243 68 296 38" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M55 151C83 131 103 126 132 131S177 113 196 112S243 68 296 38" fill="none" stroke="#4A5D2C" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="55" cy="151" r="8" fill="#4A5D2C" stroke="#FFFFFF" strokeWidth="3" />
            <Circle cx="296" cy="38" r="9" fill="#34431F" stroke="#FFFFFF" strokeWidth="3" />
          </Svg>
          <View accessibilityLabel="Route starting point" style={{ position: 'absolute', left: '11%', bottom: 5, width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.primary, elevation: 3 }}>
            <SymbolView name={{ ios: 'location.north.fill', android: 'navigation', web: 'navigation' }} tintColor={colors.white} size={13} />
          </View>
          <View accessibilityLabel="Delivery destination" style={{ position: 'absolute', right: '14%', top: 25, width: 27, height: 27, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.primaryDark, elevation: 3 }}>
            <SymbolView name={{ ios: 'flag.fill', android: 'flag', web: 'flag' }} tintColor={colors.goldSoft} size={13} />
          </View>
          <View style={{ position: 'absolute', left: '45%', bottom: spacing.sm, width: 76, height: 92 }}>
            <Image source={require('../../assets/images/start.png')} contentFit="contain" accessibilityLabel="Delivery rider on the route" style={{ width: '100%', height: '100%' }} />
          </View>
          <View style={{ position: 'absolute', left: spacing.sm, top: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.96)', elevation: 2 }}>
            <SymbolView name={{ ios: 'location.north.fill', android: 'near_me', web: 'near_me' }} tintColor={colors.primary} size={13} />
            <AppText variant="caption" style={{ color: colors.primaryDark, fontSize: 12, fontWeight: '700' }}>Next Delivery · 2.8 km</AppText>
          </View>
        </View>
                <SurfaceCard style={{ gap: spacing.sm, padding: spacing.sm, borderRadius: 18, marginHorizontal: -spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.goldLight }}>
              <SymbolView name={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }} tintColor={colors.primary} size={22} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" style={{ color: colors.primaryDark, fontSize: 15, fontWeight: '700' }}>Deliver Order #ZP78456321</AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <SymbolView name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} tintColor={colors.primary} size={13} />
                <AppText variant="caption" muted numberOfLines={1} style={{ fontSize: 13, fontWeight: '700' }}>To: 42, Green Park, Hyderabad</AppText>
              </View>
            </View>
            <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.primaryDark} size={18} />
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/(driver)/(tabs)/trip-details', params: { tripId: 'ZP78456321' } })} style={({ pressed }) => ({ minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 12, backgroundColor: pressed ? colors.primaryDark : colors.primary })}>
            <SymbolView name={{ ios: 'location.north.fill', android: 'navigation', web: 'navigation' }} tintColor={colors.white} size={16} />
            <AppText variant="label" style={{ color: colors.white, fontSize: 14, fontWeight: '700' }}>Start Navigation</AppText>
          </Pressable>
        </SurfaceCard>
                <SurfaceCard style={{ gap: spacing.sm, padding: spacing.sm, borderRadius: 18, marginHorizontal: -spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark, fontSize: 20, fontWeight: "800" }}>Quick Actions</AppText>
          <Pressable accessibilityRole="button" onPress={() => router.navigate('/(driver)/(tabs)/others')} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <AppText variant="caption" style={{ color: colors.primaryDark, fontSize: 13, fontWeight: '700' }}>See All</AppText>
            <SymbolView name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }} tintColor={colors.primaryDark} size={14} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {([
            { title: 'My Earnings', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' }, route: '/(driver)/(tabs)/earnings' },
            { title: 'Wallet', icon: { ios: 'wallet.bifold.fill', android: 'account_balance_wallet', web: 'account_balance_wallet' }, route: '/(driver)/(tabs)/earnings' },
            { title: 'Offers', icon: { ios: 'gift.fill', android: 'redeem', web: 'redeem' }, route: '/(driver)/(tabs)/incentives' },
            { title: 'Complaints', icon: { ios: 'exclamationmark.bubble.fill', android: 'feedback', web: 'feedback' }, route: '/(driver)/complaints' },
          ] as const).map((action) => (
            <Pressable key={action.title} accessibilityRole="button" onPress={() => action.route ? router.navigate(action.route as Href) : Alert.alert(action.title, action.title + ' information will be available here.')} style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, paddingHorizontal: 2, borderRadius: 14, borderWidth: 1, borderColor: colors.goldSoft, backgroundColor: pressed ? colors.goldSoft : '#D6DFC5' })}>
              <SymbolView name={action.icon} tintColor={colors.primary} size={18} />
              <AppText variant="caption" numberOfLines={1} style={{ color: colors.primaryDark, fontSize: 11, fontWeight: '700' }}>{action.title}</AppText>
            </Pressable>
          ))}
        </View>
        </SurfaceCard>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs }}>
          <View style={{ gap: 2 }}>
            <AppText variant="subtitle" style={{ color: colors.primaryDark, fontSize: 20, fontWeight: "800" }}>Today's Schedule</AppText>
          </View>
          <View style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: 999, backgroundColor: colors.goldLight }}>
            <AppText variant="caption" style={{ color: colors.primaryDark, fontSize: 13, fontWeight: '700' }}>02 Dec</AppText>
          </View>
        </View>
        <SurfaceCard style={{ padding: 0, overflow: 'hidden', marginHorizontal: -spacing.md }}>
          {todayOrders.map((order, index) => (
            <Pressable key={order.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/(driver)/(tabs)/trip-details', params: { tripId: order.id } })} style={({ pressed }) => ({ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderBottomWidth: index < todayOrders.length - 1 ? 1 : 0, borderBottomColor: colors.border, backgroundColor: pressed ? colors.goldLight : colors.surface })}>
              <View style={{ width: 56, alignItems: 'center', gap: 2 }}>
                <AppText variant="caption" style={{ color: colors.primaryDark, fontSize: 11, fontWeight: '700' }}>{order.time}</AppText>
                <View style={{ width: 1, height: 17, backgroundColor: colors.border }} />
                <SymbolView name={{ ios: 'circle.fill', android: 'fiber_manual_record', web: 'fiber_manual_record' }} tintColor={index === 0 ? colors.success : colors.gold} size={8} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <AppText variant="label" style={{ color: colors.primaryDark, fontSize: 14, fontWeight: '700' }}>Order #{order.id}</AppText>
                <AppText variant="caption" muted numberOfLines={1} style={{ fontSize: 13, fontWeight: '700' }}>{order.address}</AppText>
              </View>
              <StatusPill label={orderStatuses[order.id] ?? order.status} status={orderStatuses[order.id] === 'Completed' ? 'success' : orderStatuses[order.id] ? 'warning' : order.tone} />
            </Pressable>
          ))}
        </SurfaceCard>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs }}>
          <View style={{ gap: 2 }}>
            <AppText variant="subtitle" style={{ color: colors.primaryDark, fontSize: 20, fontWeight: "800" }}>Recent Activity</AppText>
          </View>
          <SymbolView name={{ ios: 'clock.arrow.circlepath', android: 'history', web: 'history' }} tintColor={colors.primary} size={20} />
        </View>
        <SurfaceCard style={{ padding: 0, overflow: 'hidden', marginHorizontal: -spacing.md }}>
          {recentActivity.map((activity, index) => (
            <View key={activity.title} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderBottomWidth: index < recentActivity.length - 1 ? 1 : 0, borderBottomColor: colors.border }}>
              <View style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.goldLight }}>
                <SymbolView name={activity.icon} tintColor={activity.tint} size={19} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: colors.primaryDark, fontSize: 14, fontWeight: '700' }}>{activity.title}</AppText>
                <AppText variant="caption" muted style={{ fontSize: 13, fontWeight: '700' }}>{activity.detail}</AppText>
              </View>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.textMuted} size={15} />
            </View>
          ))}
        </SurfaceCard>
      </View>

      <Modal visible={menuOpen} transparent animationType="none" onRequestClose={() => closeDrawer()}>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => closeDrawer()} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(15,20,10,0.55)' }} />
          <Animated.View style={{ width: drawerWidth, height: '100%', backgroundColor: colors.surface, transform: [{ translateX: drawerTranslateX }] }}>
            <View style={{ backgroundColor: colors.primaryDark, paddingTop: spacing.xxl, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>TRANSPORTHUB</AppText>
                <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => closeDrawer()} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)' }}>
                  <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={colors.white} size={18} />
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ width: 48, height: 48, borderRadius: 24, overflow: 'hidden', borderWidth: 2, borderColor: colors.gold, backgroundColor: colors.primaryDark }}>
                  {profilePhotoUrl ? <Image source={{ uri: profilePhotoUrl }} contentFit="cover" accessibilityLabel={`${driverName} profile photo`} style={{ width: '100%', height: '100%' }} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor={colors.goldSoft} size={25} /></View>}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" style={{ color: colors.white }}>{driverName}</AppText>
                  <AppText variant="caption" style={{ color: colors.goldSoft }}>Driver partner</AppText>
                </View>
              </View>
            </View>
            <View style={{ padding: spacing.md, gap: spacing.xs }}>
              {menuItems.map((item) => (
                <Pressable key={item.title} accessibilityRole="button" onPress={() => closeDrawer(item.route)} style={({ pressed }) => ({ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.sm, borderRadius: 14, backgroundColor: pressed ? colors.goldLight : colors.surface })}>
                  <SymbolView name={item.icon} tintColor={colors.primary} size={21} />
                  <AppText variant="label" style={{ color: colors.primaryDark }}>{item.title}</AppText>
                </Pressable>
              ))}
              <View style={{ height: 1, marginVertical: spacing.xs, backgroundColor: colors.border }} />
              <Pressable accessibilityRole="button" onPress={() => void logout()} style={({ pressed }) => ({ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.sm, borderRadius: 14, backgroundColor: pressed ? '#FDE3E3' : colors.surface })}>
                <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor={colors.danger} size={21} />
                <AppText variant="label" style={{ color: colors.danger }}>Log out</AppText>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </AppScreen>
  );
}











