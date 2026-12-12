import { Alert, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { StatusPill } from '@/shared/components/status-pill';
import { getDriverProfile } from '@/features/driver-profile/driver-profile-api';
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

const stats = [
  { value: '48', label: 'Total' },
  { value: '32', label: 'Done' },
  { value: '10', label: 'Active' },
  { value: '4.8', label: 'Rating' },
];

export default function ProfileScreen() {
  const { data } = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const user = data?.user;
  const name = user?.full_name || 'Driver';
  const kycStatus = user?.kyc_status || 'PENDING';
  const pillStatus = kycStatus === 'APPROVED' ? 'success' : kycStatus === 'REJECTED' || kycStatus === 'NEEDS_CORRECTION' ? 'danger' : 'warning';
  const openOption = (option: ProfileOption) => {
    if (option.route) {
      router.push(option.route);
      return;
    }
    Alert.alert(option.title, 'This section will be available soon.');
  };

  return (
    <AppScreen
      backgroundColor={colors.primaryDark}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' }}
        >
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <AppText variant="title" style={{ color: colors.white }}>My Profile</AppText>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: 20 }}>
          <View style={{ width: 76, height: 76, borderRadius: 38, overflow: 'hidden', borderWidth: 3, borderColor: colors.gold, backgroundColor: colors.primaryDark }}>
            <Image source={user?.profile_photo_url ? { uri: user.profile_photo_url } : require('../../assets/images/driver.png')} contentFit="cover" accessibilityLabel={`${name} profile photo`} style={{ width: '100%', height: '100%' }} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <AppText variant="heading" numberOfLines={1} style={{ color: colors.primaryDark, fontSize: 18 }}>{name}</AppText>
              <SymbolView name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }} tintColor={colors.accent} size={17} />
            </View>
            <AppText variant="caption" numberOfLines={1} muted>{user?.email || 'Email not provided'}</AppText>
            <AppText variant="caption" numberOfLines={1} muted>{user?.mobile_number || 'Phone not provided'}</AppText>
          </View>
          <StatusPill label={kycStatus.replaceAll('_', ' ')} status={pillStatus} />
        </SurfaceCard>

        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.xxs, borderRadius: 20, borderColor: colors.surface, elevation: 2 }}>
          {stats.map((stat, index) => (
            <View key={stat.label} style={{ flex: 1, alignItems: 'center', gap: 2, borderRightWidth: index < stats.length - 1 ? 1 : 0, borderRightColor: colors.border }}>
              <AppText variant="title" style={{ color: colors.primaryDark, fontSize: 25, lineHeight: 30 }}>{stat.value}</AppText>
              <AppText variant="caption" muted>{stat.label}</AppText>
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
                borderColor: colors.goldSoft,
                backgroundColor: pressed ? colors.goldLight : colors.surface,
                elevation: pressed ? 1 : 2,
              })}
            >
              <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.goldLight }}>
                <SymbolView name={option.icon} tintColor={colors.primary} size={25} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="heading" style={{ color: colors.primaryDark, fontSize: 16 }}>{option.title}</AppText>
                <AppText variant="caption" muted>View and update</AppText>
              </View>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.primaryDark} size={17} />
            </Pressable>
          ))}
        </View>
      </View>
    </AppScreen>
  );
}
