import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/core/auth/auth-provider';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
import { listAssignedDriverOrders } from '@/features/tracking/driver-orders-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type ProfileOption = { title: string; icon: ComponentProps<typeof SymbolView>['name']; route?: Href };

const profileOptions: ProfileOption[] = [
  { title: 'Personal Information', icon: { ios: 'person.text.rectangle.fill', android: 'account_box', web: 'account_box' }, route: '/(driver)/(tabs)/personal-information' },
  { title: 'Skills & Services', icon: { ios: 'wrench.and.screwdriver.fill', android: 'handyman', web: 'handyman' }, route: '/(driver)/(tabs)/skills-services' },
  { title: 'Bank & Payout Details', icon: { ios: 'building.columns.fill', android: 'account_balance', web: 'account_balance' }, route: '/(driver)/(tabs)/bank-details' },
  { title: 'Ratings & Reviews', icon: { ios: 'star.fill', android: 'star', web: 'star' }, route: '/(driver)/(tabs)/ratings-reviews' },
  { title: 'Notification Preferences', icon: { ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }, route: '/(driver)/(tabs)/notifications' },
];

export default function ProfileScreen() {
  const { clearToken } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const { data } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const { data: orders = [], isLoading: ordersLoading } = useQuery({ queryKey: ['driver-orders'], queryFn: listAssignedDriverOrders });
  const user = data?.user;
  const name = user?.full_name || 'Driver';
  const kycStatus = user?.kyc_status || 'PENDING';
  const pillTheme = kycStatus === 'APPROVED' ? { background: '#FFF3DF', foreground: '#A76811' } : kycStatus === 'REJECTED' || kycStatus === 'NEEDS_CORRECTION' ? { background: '#FDECEC', foreground: colors.danger } : { background: '#FFF3DC', foreground: '#A76811' };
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
    <AppScreen backgroundColor="#F7F8FC" safeAreaColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={styles.scroll} contentStyle={styles.screen} fixedHeader={<DriverHeader title="Profile" />}>
      <View style={styles.content}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Image source={user?.profile_photo_url ? { uri: user.profile_photo_url } : require('../../assets/images/STARTED.png')} contentFit="cover" accessibilityLabel={`${name} profile photo`} style={styles.avatarImage} />
          </View>
          <View style={styles.profileDetails}>
            <View style={styles.nameRow}>
              <AppText numberOfLines={1} style={styles.name}>{name}</AppText>
              <SymbolView name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }} tintColor="#FFFFFF" size={16} />
            </View>
            <AppText style={styles.role}>Driver</AppText>
            <AppText numberOfLines={1} style={styles.contact}>{user?.mobile_number || 'Phone not provided'}</AppText>
            <View style={[styles.statusPill, { backgroundColor: pillTheme.background }]}>
              <AppText numberOfLines={1} style={{ color: pillTheme.foreground, fontSize: 10, fontWeight: '700' }}>{kycStatus.replaceAll('_', ' ')}</AppText>
            </View>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/(tabs)/personal-information')} style={styles.editButton}>
            <SymbolView name={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }} tintColor="#101F42" size={20} />
            <AppText style={styles.editLabel}>Edit</AppText>
            <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor="#101F42" size={16} />
          </Pressable>
        </View>

        <View style={styles.statsCard}>
          {stats.map((stat, index) => (
            <View key={stat.label} style={[styles.stat, index < stats.length - 1 && styles.statBorder]}>
              <AppText numberOfLines={1} adjustsFontSizeToFit style={styles.statValue}>{stat.value}</AppText>
              <AppText numberOfLines={1} adjustsFontSizeToFit style={styles.statLabel}>{stat.label}</AppText>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <AppText style={styles.sectionTitle}>Account & Services</AppText>
          <View style={styles.optionCard}>
            {profileOptions.map((option, index) => (
              <Pressable key={option.title} accessibilityRole="button" onPress={() => openOption(option)} style={({ pressed }) => [styles.optionRow, pressed && styles.optionPressed]}>
                <View style={styles.optionIcon}><SymbolView name={option.icon} tintColor="#F2A51A" size={23} /></View>
                <View style={styles.optionCopy}>
                  <AppText style={styles.optionTitle}>{option.title}</AppText>
                  <AppText style={styles.optionDescription}>{option.title === 'Personal Information' ? 'Manage your personal details' : option.title === 'Skills & Services' ? 'Update your delivery services' : option.title === 'Bank & Payout Details' ? 'Manage your payout information' : option.title === 'Ratings & Reviews' ? 'View ratings and feedback' : 'Manage app notifications'}</AppText>
                </View>
                <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor="#747B8A" size={18} />
                {index < profileOptions.length - 1 ? <View style={styles.separator} /> : null}
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable accessibilityRole="button" accessibilityState={{ disabled: loggingOut }} disabled={loggingOut} onPress={() => void logout()} style={({ pressed }) => [styles.logout, pressed && styles.logoutPressed, loggingOut && styles.logoutDisabled]}>
          <View style={styles.logoutIcon}><SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor="#F2A51A" size={22} /></View>
          <AppText style={styles.logoutLabel}>{loggingOut ? 'Please wait...' : 'Logout'}</AppText>
          <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor="#747B8A" size={18} />
        </Pressable>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: '#F7F8FC' },
  screen: { flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F7F8FC' },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: spacing.md },
  profileCard: { minHeight: 128, marginHorizontal: -spacing.xs, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 24, backgroundColor: '#101F42' },
  avatar: { width: 76, height: 76, borderRadius: 40, overflow: 'hidden', borderWidth: 3, borderColor: colors.white, backgroundColor: '#FFFFFF' },
  avatarImage: { width: '100%', height: '100%' },
  profileDetails: { flex: 1, minWidth: 0, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { color: colors.white, fontSize: 15, lineHeight: 20, fontWeight: '600', flexShrink: 1 },
  role: { color: '#E1E6F1', fontSize: 14 },
  contact: { color: colors.white, fontSize: 13, lineHeight: 19, fontWeight: '500' },
  statusPill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginTop: 2 },
  editButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, borderRadius: 14, borderWidth: 1.5, borderColor: '#101F42', backgroundColor: colors.white },
  editLabel: { color: '#101F42', fontSize: 12, fontWeight: '600' },
  statsCard: { marginHorizontal: -spacing.xs, flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderRadius: 20, borderWidth: 1, borderColor: '#EAEBF0', backgroundColor: colors.white },
  stat: { flex: 1, alignItems: 'center', gap: 3, paddingHorizontal: 4 },
  statBorder: { borderRightWidth: 1, borderRightColor: '#ECEEF2' },
  statValue: { color: '#101F42', fontSize: 18, lineHeight: 23, fontWeight: '700' },
  statLabel: { color: '#777C87', fontSize: 10, lineHeight: 14 },
  section: { gap: 10 },
  sectionTitle: { color: '#191C27', fontSize: 17, lineHeight: 23, fontWeight: '600' },
  optionCard: { marginHorizontal: -spacing.xs, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: '#EAEBF0', backgroundColor: colors.white },
  optionRow: { minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 12, position: 'relative' },
  optionPressed: { opacity: 0.72 },
  optionIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#FFF3DF' },
  optionCopy: { flex: 1, gap: 3 },
  optionTitle: { color: '#202331', fontSize: 13, lineHeight: 18, fontWeight: '500' },
  optionDescription: { color: '#777C87', fontSize: 12, lineHeight: 17 },
  separator: { position: 'absolute', left: 60, right: 0, bottom: 0, height: 1, backgroundColor: '#ECEEF2' },
  logout: { minHeight: 62, marginHorizontal: -spacing.xs, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: '#EAEBF0', backgroundColor: colors.white },
  logoutPressed: { backgroundColor: '#FFF8ED' },
  logoutDisabled: { opacity: 0.65 },
  logoutIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF3DF' },
  logoutLabel: { flex: 1, color: '#101F42', fontSize: 15, fontWeight: '700', letterSpacing: 1.1 },
});
