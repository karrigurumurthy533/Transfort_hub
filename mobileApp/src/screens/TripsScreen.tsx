import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { SymbolView } from 'expo-symbols';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { useAuth } from '@/core/auth/auth-provider';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { listAssignedDriverOrders } from '@/features/tracking/driver-orders-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const filters = ['All Orders', 'Assigned', 'In Transit', 'Delivered', 'Cancelled'] as const;
type HistoryFilter = (typeof filters)[number];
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

type TripOrder = {
  key: string;
  id: string;
  date: string;
  time: string;
  items: number;
  status: 'Delivered' | 'In Transit' | 'Assigned' | 'Cancelled';
  icon: 'local_shipping' | 'inventory_2' | 'watch' | 'shopping_bag';
};

function ProductImage({ type }: { type: TripOrder['icon'] }) {
  return (
    <View style={{ width: 52, height: 48, borderRadius: 9, backgroundColor: '#F3F6FC', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Svg width={48} height={42} viewBox="0 0 96 84">
        {type === 'local_shipping' ? <>
          <Rect x="9" y="18" width="48" height="39" rx="4" fill="#FFF" stroke="#D8DDE8" strokeWidth="2" />
          <Rect x="14" y="23" width="38" height="24" rx="2" fill="#DCEBFA" />
          <Path d="M14 42h38v5H14z" fill="#CC2431" />
          <Path d="M57 31h17l11 13v13H57z" fill="#D91E2B" />
          <Path d="M62 35h10l7 9H62z" fill="#BFE2F7" />
          <Circle cx="29" cy="59" r="7" fill="#343A4B" /><Circle cx="70" cy="59" r="7" fill="#343A4B" />
          <Circle cx="29" cy="59" r="3" fill="#E8EAF0" /><Circle cx="70" cy="59" r="3" fill="#E8EAF0" />
          <Path d="M10 64h76" stroke="#C7CEDB" strokeWidth="2" strokeLinecap="round" />
        </> : type === 'watch' ? <>
          <Path d="M38 8h20l4 17H34zM34 59h28l-4 17H38z" fill="#283143" />
          <Rect x="27" y="22" width="42" height="42" rx="12" fill="#171B26" stroke="#41495A" strokeWidth="3" />
          <Rect x="33" y="28" width="30" height="30" rx="8" fill="#071D20" />
          <Path d="M47 31v12l9 5" stroke="#38D6A0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="47" cy="43" r="2.5" fill="#38D6A0" />
        </> : <>
          <Ellipse cx="48" cy="67" rx="30" ry="5" fill="#E2D4C4" />
          <Rect x="19" y="35" width="31" height="30" rx="2" fill="#C98A4A" />
          <Path d="M19 42h31M34.5 35v30" stroke="#A96E34" strokeWidth="2" />
          <Rect x="48" y="24" width="29" height="41" rx="2" fill="#D79A5A" />
          <Path d="M48 33h29M62.5 24v41" stroke="#B47C43" strokeWidth="2" />
          <Rect x="37" y="15" width="20" height="20" rx="2" fill="#E1AA6B" />
          <Path d="M37 21h20M47 15v20" stroke="#BD8751" strokeWidth="1.5" />
        </>}
      </Svg>
    </View>
  );
}

function orderFilter(status: string): HistoryFilter {
  if (status === 'Assigned') return 'Assigned';
  if (status === 'Delivered') return 'Delivered';
  if (status === 'Cancelled') return 'Cancelled';
  return 'In Transit';
}

function statusTone(status: string): 'success' | 'warning' | 'danger' {
  if (status === 'Delivered') return 'success';
  if (status === 'Cancelled') return 'danger';
  return 'warning';
}

export default function TripsScreen() {
  const { demoDriverName, clearToken, accessToken } = useAuth();
  const { data: driverProfile } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const { data: assignedOrders = [], isLoading: ordersLoading, isError: ordersError, refetch } = useQuery({
    queryKey: ['driver-orders'],
    queryFn: listAssignedDriverOrders,
    enabled: Boolean(accessToken),
    refetchInterval: 10_000,
  });
  const [selected, setSelected] = useState<HistoryFilter>('All Orders');
  const [menuOpen, setMenuOpen] = useState(false);
  const orders: TripOrder[] = assignedOrders
    .filter((order) => Boolean(order && typeof order === 'object' && (order.external_order_id || order.order_id || order._id)))
    .map((order, index) => {
      const status = order.tracking_status === 'COMPLETED' ? 'Delivered'
        : order.tracking_status === 'CANCELLED' ? 'Cancelled'
        : order.tracking_status === 'ACTIVE' ? 'In Transit' : 'Assigned';
      const assignedAt = order.approved_at ? new Date(order.approved_at) : null;
      const validDate = assignedAt !== null && !Number.isNaN(assignedAt.getTime());
      return {
        key: String(order._id || `${order.external_order_id || order.order_id}-${index}`),
        id: String(order.external_order_id || order.order_id || order._id),
        date: validDate && assignedAt ? assignedAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recently assigned',
        time: validDate && assignedAt ? assignedAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '',
        items: Array.isArray(order.items) ? order.items.length : 0,
        status,
        icon: 'local_shipping',
      };
    });
  const visibleOrders = selected === 'All Orders' ? orders : orders.filter((order) => orderFilter(order.status) === selected);
  const driverName = driverProfile?.user.full_name || demoDriverName || 'Driver';
  const profilePhotoUrl = driverProfile?.user.profile_photo_url;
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

  return (
    <AppScreen backgroundColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.md, backgroundColor: colors.white, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Open menu" onPress={() => setMenuOpen(true)} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: colors.white }}>
            <SymbolView name={{ ios: 'line.3.horizontal', android: 'menu', web: 'menu' }} tintColor={colors.text} size={21} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Open notifications" onPress={() => router.push('/(driver)/notifications')} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: colors.white }}>
            <SymbolView name={{ ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }} tintColor="#111827" size={21} />
            <View style={{ position: 'absolute', top: 2, right: 3, width: 8, height: 8, borderRadius: 4, backgroundColor: '#E50918', borderWidth: 1, borderColor: colors.white }} />
          </Pressable>
        </View>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <AppText variant="title" style={{ color: '#20243A', fontSize: 20, lineHeight: 24 }}>Orders </AppText>
            <AppText style={{ color: '#E50918', fontSize: 20, lineHeight: 24, fontWeight: '800' }}>History</AppText>
          </View>
          <AppText variant="caption" style={{ color: '#687084', fontSize: 13 }}>Your assigned and completed orders</AppText>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md, gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', padding: 4, borderRadius: 15, backgroundColor: '#ECEEF5', gap: 3 }}>
          {filters.map((filter) => (
            <Pressable key={filter} accessibilityRole="button" accessibilityState={{ selected: selected === filter }} onPress={() => setSelected(filter)} style={{ flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: selected === filter ? '#E50918' : 'transparent' }}>
              <AppText numberOfLines={1} style={{ color: selected === filter ? colors.white : '#5F6679', fontSize: 9, fontWeight: '700' }}>{filter} ({filter === 'All Orders' ? orders.length : orders.filter((order) => orderFilter(order.status) === filter).length})</AppText>
            </Pressable>
          ))}
        </View>

        {ordersError ? <Pressable accessibilityRole="button" onPress={() => void refetch()} style={{ padding: spacing.md, alignItems: 'center' }}><AppText style={{ color: '#C62836', fontSize: 12 }}>Could not load orders. Tap to retry.</AppText></Pressable> : null}
        {ordersLoading && orders.length === 0 ? <View style={{ paddingVertical: spacing.xl, alignItems: 'center' }}><AppText style={{ color: '#687084', fontSize: 12 }}>Loading your orders…</AppText></View> : null}
        {visibleOrders.map((order) => (
          <View key={order.key} style={{ padding: spacing.sm, gap: spacing.xs, borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: '#E8EAF0', elevation: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <ProductImage type={order.icon} />
              <View style={{ flex: 1, gap: 3 }}>
                <AppText style={{ color: '#252A40', fontSize: 15, fontWeight: '700' }}>Order {order.id}</AppText>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} tintColor="#778095" size={12} />
                  <AppText style={{ color: '#687084', fontSize: 12 }}>{order.date} · {order.time}</AppText>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 20, backgroundColor: statusTone(order.status) === 'success' ? '#DDF5E7' : statusTone(order.status) === 'danger' ? '#FCE6E8' : '#E7EDFF' }}>
                  <SymbolView name={{ ios: order.status === 'Delivered' ? 'checkmark.circle.fill' : order.status === 'Cancelled' ? 'xmark.circle.fill' : 'truck.box.fill', android: order.status === 'Delivered' ? 'check_circle' : order.status === 'Cancelled' ? 'cancel' : 'local_shipping', web: order.status === 'Delivered' ? 'check_circle' : order.status === 'Cancelled' ? 'cancel' : 'local_shipping' }} tintColor={statusTone(order.status) === 'success' ? '#168447' : statusTone(order.status) === 'danger' ? '#C62836' : '#365FB5'} size={11} />
                  <AppText style={{ color: statusTone(order.status) === 'success' ? '#168447' : statusTone(order.status) === 'danger' ? '#C62836' : '#365FB5', fontSize: 11, lineHeight: 14, fontWeight: '700' }}>{order.status}</AppText>
                </View>
              </View>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor="#303750" size={17} />
            </View>
            <View style={{ borderTopWidth: 1, borderTopColor: '#ECEEF3', paddingTop: spacing.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <SymbolView name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }} tintColor="#737B8E" size={12} />
                <AppText style={{ color: '#51596D', fontSize: 12 }}>Items: {order.items}</AppText>
              </View>
              <AppText style={{ color: '#252A40', fontSize: 12, fontWeight: '700' }}>{order.status === 'Assigned' ? 'Ready for pickup' : order.status}</AppText>
            </View>
          </View>
        ))}

        {visibleOrders.length === 0 ? <View style={{ alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.xs }}><AppText style={{ color: '#252A40', fontWeight: '700' }}>No orders in this filter</AppText><AppText style={{ color: '#687084', fontSize: 12 }}>Try a different order status.</AppText></View> : null}
      </View>
      <Modal visible={menuOpen} transparent animationType="none" onRequestClose={() => closeDrawer()}>
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => closeDrawer()} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20,24,34,0.48)' }} />
          <Animated.View style={{ width: drawerWidth, height: '100%', backgroundColor: colors.white, borderTopRightRadius: 26, borderBottomRightRadius: 26, overflow: 'hidden', transform: [{ translateX: drawerTranslateX }] }}>
            <View style={{ paddingTop: 58, paddingHorizontal: 16, paddingBottom: 18, backgroundColor: colors.brandRed }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 8 }}>
                  <Image source={require('../../assets/images/AppIcon.png')} contentFit="contain" accessibilityLabel="Srirangam Logistics app icon" style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.white }} />
                  <AppText numberOfLines={1} style={{ flexShrink: 1, color: colors.white, fontSize: 14, lineHeight: 18, fontWeight: '800' }}>Srirangam Logistics</AppText>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => closeDrawer()} style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF30' }}>
                  <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={colors.white} size={18} />
                </Pressable>
              </View>
            </View>
            <View style={{ paddingHorizontal: 12, paddingVertical: 10, gap: 5, backgroundColor: colors.white }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 68, paddingHorizontal: 8, paddingVertical: 10, marginBottom: 6, borderBottomWidth: 1, borderBottomColor: '#ECEEF3' }}>
                <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#FFF0F3' }}>
                  {profilePhotoUrl ? <Image source={{ uri: profilePhotoUrl }} contentFit="cover" style={{ width: '100%', height: '100%' }} /> : <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor={colors.brandRed} size={22} />}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText variant="label" numberOfLines={1} style={{ color: '#1E2330' }}>{driverName}</AppText>
                  <AppText variant="caption" style={{ color: '#73798A' }}>Driver partner</AppText>
                  <AppText variant="caption" numberOfLines={1} style={{ color: '#73798A' }}>Driver ID: {driverProfile?.user.user_code || '—'}</AppText>
                </View>
              </View>
              {menuItems.map((item) => (
                <Pressable key={item.title} accessibilityRole="button" onPress={() => closeDrawer(item.route)} style={({ pressed }) => ({ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 14, backgroundColor: pressed ? '#FFF1F3' : colors.white })}>
                  <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: '#FFF0F3' }}><SymbolView name={item.icon} tintColor={colors.brandRed} size={20} /></View>
                  <AppText variant="label">{item.title}</AppText>
                </Pressable>
              ))}
              <View style={{ height: 1, marginVertical: 8, backgroundColor: '#ECEEF3' }} />
              <Pressable accessibilityRole="button" onPress={() => void logout()} style={({ pressed }) => ({ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 14, backgroundColor: pressed ? '#FFF1F3' : colors.white })}>
                <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: '#FDECEC' }}><SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor={colors.danger} size={19} /></View>
                <AppText variant="label" style={{ color: colors.danger }}>Log out</AppText>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </AppScreen>
  );
}
