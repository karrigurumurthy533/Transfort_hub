import { useState, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router, type Href } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { useAuth } from '@/core/auth/auth-provider';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type OtherOption = { title: string; icon: ComponentProps<typeof SymbolView>['name']; route: Href };

const options: OtherOption[] = [
  { title: 'Profile', icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }, route: '/(driver)/(tabs)/profile' },
  { title: 'History', icon: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' }, route: '/(driver)/(tabs)/trips' },
  { title: 'Documents', icon: { ios: 'folder.fill', android: 'folder', web: 'folder' }, route: '/(driver)/(tabs)/documents' },
  { title: 'Bank Details', icon: { ios: 'building.columns.fill', android: 'account_balance', web: 'account_balance' }, route: '/(driver)/bank-details' },
  { title: 'Issues', icon: { ios: 'exclamationmark.bubble.fill', android: 'feedback', web: 'feedback' }, route: '/(driver)/complaints' },
  { title: 'Wallet', icon: { ios: 'wallet.bifold.fill', android: 'account_balance_wallet', web: 'account_balance_wallet' }, route: '/(driver)/(tabs)/earnings' },
  { title: 'Settings', icon: { ios: 'gearshape.fill', android: 'settings', web: 'settings' }, route: '/(driver)/(tabs)/settings' },
  { title: 'Leaves', icon: { ios: 'calendar.badge.clock', android: 'event_available', web: 'event_available' }, route: '/(driver)/(tabs)/leaves' },
  { title: 'Incentives', icon: { ios: 'gift.fill', android: 'redeem', web: 'redeem' }, route: '/(driver)/(tabs)/incentives' },
  { title: 'Referral & Earnings', icon: { ios: 'person.2.fill', android: 'group', web: 'group' }, route: '/(driver)/(tabs)/referral-earnings' },
];

export default function OthersScreen() {
  const { clearToken } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);


  const logout = async () => {
    setLoggingOut(true);
    try {
      await clearToken();
      router.replace('/(auth)/login');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <AppScreen
      backgroundColor={colors.brandRed}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F5F6F8' }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F6F8' }}
    >
      <View style={{ backgroundColor: colors.brandRed, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)' }}>
            <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText variant="title" style={{ color: colors.white }}>More</AppText>
          </View>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)' }}>
            <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }} tintColor={colors.white} size={26} />
          </View>
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.md, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#F5F6F8', gap: spacing.md }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm }}>
          {options.map((option) => (
            <Pressable
              key={option.title}
              accessibilityRole="button"
              onPress={() => router.navigate(option.route)}
              style={({ pressed }) => ({
                width: '48%',
                minHeight: 108,
                justifyContent: 'space-between',
                gap: spacing.sm,
                padding: spacing.md,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: pressed ? '#F1B3BA' : '#E7E9EE',
                backgroundColor: pressed ? '#FFF7F8' : colors.white,
                elevation: pressed ? 1 : 2,
              })}
            >
              <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF0F3' }}>
                <SymbolView name={option.icon} tintColor={colors.brandRed} size={22} />
              </View>
              <AppText variant="label" numberOfLines={1} style={{ color: '#252A38', fontSize: 13, lineHeight: 17 }}>{option.title}</AppText>
            </Pressable>
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: loggingOut }}
          disabled={loggingOut}
          onPress={() => void logout()}
          style={({ pressed }) => ({
            minHeight: 50,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#F0C5CA',
            backgroundColor: pressed ? '#FFF7F8' : colors.white,
            opacity: loggingOut ? 0.65 : 1,
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor={colors.brandRed} size={18} />
            <AppText variant="label" style={{ color: colors.brandRedDark }}>Log out</AppText>
          </View>
        </Pressable>
      </View>
    </AppScreen>
  );
}
