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
      backgroundColor={colors.primaryDark}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
    >
      <View style={{ backgroundColor: colors.primaryDark, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
            <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
          </Pressable>
          <View>
            <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>DRIVER SPACE</AppText>
            <AppText variant="title" style={{ color: colors.white, marginTop: spacing.xxs }}>Others</AppText>
          </View>
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.xs }}>
          {options.map((option) => (
            <Pressable
              key={option.title}
              accessibilityRole="button"
              onPress={() => router.navigate(option.route)}
              style={({ pressed }) => ({
                width: '47%',
                minHeight: 108,
                alignItems: 'center',
                justifyContent: 'center',
                gap: spacing.xs,
                padding: spacing.xs,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: colors.goldSoft,
                backgroundColor: pressed ? colors.goldLight : colors.surface,
                elevation: pressed ? 1 : 2,
              })}
            >
              <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
                <SymbolView name={option.icon} tintColor={colors.primary} size={24} />
              </View>
              <AppText variant="label" style={{ color: colors.primaryDark, textAlign: 'center', fontSize: 15, lineHeight: 20 }}>{option.title}</AppText>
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
            borderWidth: 2,
            borderColor: colors.danger,
            backgroundColor: pressed ? colors.goldLight : colors.surface,
            opacity: loggingOut ? 0.65 : 1,
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor={colors.danger} size={18} />
            <AppText variant="label" style={{ color: colors.danger }}>Log out</AppText>
          </View>
        </Pressable>
      </View>
    </AppScreen>
  );
}
