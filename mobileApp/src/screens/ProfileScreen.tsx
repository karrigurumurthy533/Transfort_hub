import { Alert, Pressable, View } from 'react-native';
import { useState } from 'react';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/core/auth/auth-provider';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { listAssignedDriverOrders } from '@/features/tracking/driver-orders-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type ProfileOption = { title: string; icon: ComponentProps<typeof SymbolView>['name']; route?: Href };

const profileOptions: ProfileOption[] = [
  { title: 'Personal Information', icon: { ios: 'person.text.rectangle.fill', android: 'account_box', web: 'account_box' }, route: '/(driver)/personal-information' },
  { title: 'Skills & Services', icon: { ios: 'wrench.and.screwdriver.fill', android: 'handyman', web: 'handyman' }, route: '/(driver)/skills-services' },
  { title: 'Bank & Payout Details', icon: { ios: 'building.columns.fill', android: 'account_balance', web: 'account_balance' }, route: '/(driver)/bank-details' },
  { title: 'Ratings & Reviews', icon: { ios: 'star.fill', android: 'star', web: 'star' }, route: '/(driver)/ratings-reviews' },
  { title: 'Notification Preferences', icon: { ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }, route: '/(driver)/notifications' },
];

export default function ProfileScreen() {
  const { clearToken } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const { data } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const { data: orders = [], isLoading: ordersLoading } = useQuery({ queryKey: ['driver-orders'], queryFn: listAssignedDriverOrders });
  const user = data?.user;
  const name = user?.full_name || 'Driver';
  const kycStatus = user?.kyc_status || 'PENDING';
  const pillTheme = kycStatus === 'APPROVED' ? { background: colors.brandRedPale, foreground: colors.brandRedDark } : kycStatus === 'REJECTED' || kycStatus === 'NEEDS_CORRECTION' ? { background: '#FDECEC', foreground: colors.danger } : { background: '#FFF3DC', foreground: '#A76811' };
  const stats = [
    { value: ordersLoading ? '—' : String(orders.length), label: 'Total Orders' },
    { value: ordersLoading ? '—' : String(orders.filter((order) => order.tracking_status === 'ACTIVE').length), label: 'In Transit' },
    { value: ordersLoading ? '—' : String(orders.filter((order) => order.tracking_status === 'COMPLETED').length), label: 'Completed' },
    { value: '4.8', label: 'Rating' },
  ];
  const logout = async () => {
    setLoggingOut(true);
    try {
      await clearToken();
      router.replace('/(auth)/login');
    } catch {
      Alert.alert('Could not log out', 'Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };
  const openOption = (option: ProfileOption) => {
    if (option.route) {
      router.push(option.route);
      return;
    }
    Alert.alert(option.title, 'This section will be available soon.');
  };

  return (
    <AppScreen
      backgroundColor={colors.white}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, backgroundColor: colors.white }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F6F9', borderWidth: 1, borderColor: '#ECEEF3' }}
        >
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.text} size={20} />
        </Pressable>
        <AppText variant="title" style={{ color: '#1E2330', fontSize: 20 }}>My Profile</AppText>
      </View>

      <View style={{ flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.white, gap: spacing.md }}>
        <SurfaceCard style={{ marginTop: -10, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: 18, borderColor: '#ECEEF3', backgroundColor: colors.white, elevation: 1 }}>
          <View style={{ width: 76, height: 76, borderRadius: 38, overflow: 'hidden', borderWidth: 3, borderColor: '#F8D8DE', backgroundColor: '#FFF0F3' }}>
            <Image source={user?.profile_photo_url ? { uri: user.profile_photo_url } : require('../../assets/images/STARTED.png')} contentFit="cover" accessibilityLabel={`${name} profile photo`} style={{ width: '100%', height: '100%' }} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <AppText variant="heading" numberOfLines={1} style={{ color: '#1E2330', fontSize: 18 }}>{name}</AppText>
              <SymbolView name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }} tintColor={colors.brandRed} size={17} />
              <View style={{ paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12, backgroundColor: pillTheme.background }}><AppText variant="caption" numberOfLines={1} style={{ color: pillTheme.foreground, fontSize: 10, fontWeight: '700' }}>{kycStatus.replaceAll('_', ' ')}</AppText></View>
            </View>
            <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.62} ellipsizeMode="clip" muted style={{ flexShrink: 1 }}>{user?.email || 'Email not provided'}</AppText>
            <AppText variant="caption" numberOfLines={1} muted>{user?.mobile_number || 'Phone not provided'}</AppText>
          </View>
        </SurfaceCard>

        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.xxs, borderRadius: 18, borderColor: '#ECEEF3', elevation: 1 }}>
          {stats.map((stat, index) => (
            <View key={stat.label} style={{ flex: 1, alignItems: 'center', gap: 2, borderRightWidth: index < stats.length - 1 ? 1 : 0, borderRightColor: colors.border }}>
              <AppText variant="caption" muted numberOfLines={1} adjustsFontSizeToFit>{stat.label}</AppText>
              <AppText variant="title" style={{ color: '#111827', fontSize: 18, lineHeight: 22 }}>{stat.value}</AppText>
            </View>
          ))}
        </SurfaceCard>

        <View style={{ gap: spacing.sm }}>
          {profileOptions.map((option) => (
            <Pressable
              key={option.title}
              accessibilityRole="button"
              onPress={() => openOption(option)}
              style={({ pressed }) => ({
                minHeight: 86,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.sm,
                borderRadius: 19,
                borderWidth: 1,
                borderColor: '#ECEEF3',
                backgroundColor: pressed ? '#FFF1F3' : colors.white,
                elevation: pressed ? 0 : 1,
              })}
            >
              <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#FFF0F3' }}>
                <SymbolView name={option.icon} tintColor={colors.brandRed} size={25} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="heading" style={{ color: '#1E2330', fontSize: 15 }}>{option.title}</AppText>
                <AppText variant="caption" muted style={{ fontSize: 13 }}>View and update</AppText>
              </View>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={'#73798A'} size={18} />
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: loggingOut }}
          disabled={loggingOut}
          onPress={() => void logout()}
          style={({ pressed }) => ({
            minHeight: 56,
            marginTop: -6,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingHorizontal: spacing.sm,
            paddingVertical: 6,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.brandRed,
            backgroundColor: pressed ? colors.brandRedDark : colors.brandRed,
            elevation: pressed ? 0 : 1,
            opacity: loggingOut ? 0.65 : 1,
          })}
        >
          <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.18)' }}>
            <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor={colors.white} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="heading" style={{ color: colors.white, fontSize: 15 }}>{loggingOut ? 'Please wait...' : 'Log out'}</AppText>
          </View>
          <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.white} size={18} />
        </Pressable>
      </View>
    </AppScreen>
  );
}
