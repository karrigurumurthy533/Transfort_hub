import { useState, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router, type Href } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { useAuth } from '@/core/auth/auth-provider';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type OtherOption = { title: string; icon: ComponentProps<typeof SymbolView>['name']; route: Href };

const options: OtherOption[] = [
  { title: 'Profile', icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }, route: '/(driver)/(tabs)/profile' },
  { title: 'History', icon: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' }, route: '/(driver)/(tabs)/trips' },
  { title: 'Documents', icon: { ios: 'folder.fill', android: 'folder', web: 'folder' }, route: '/(driver)/(tabs)/documents' },
  { title: 'Bank Details', icon: { ios: 'building.columns.fill', android: 'account_balance', web: 'account_balance' }, route: '/(driver)/(tabs)/bank-details' },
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
      backgroundColor={colors.white}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }} fixedHeader={<DriverHeader title="More" />}
    >
      <View style={{ flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.md, backgroundColor: '#F6F7FB', gap: spacing.md }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm }}>
          {options.map((option) => (
            <Pressable
              key={option.title}
              accessibilityRole="button"
              onPress={() => router.navigate(option.route)}
              style={({ pressed }) => ({
                width: '48%',
                minHeight: 96,
                justifyContent: 'space-between',
                gap: spacing.sm,
                padding: 13,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: pressed ? '#C7D0E0' : '#DDE2E9',
                backgroundColor: pressed ? '#F1F4F9' : colors.white,
                elevation: pressed ? 1 : 2,
              })}
            >
              <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFF3DF' }}>
                <SymbolView name={option.icon} tintColor="#F2A51A" size={22} />
              </View>
              <AppText variant="label" numberOfLines={1} style={{ color: '#101F42', fontSize: 14, lineHeight: 18 }}>{option.title}</AppText>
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
            borderColor: '#DDE2E9',
            backgroundColor: pressed ? '#F1F4F9' : colors.white,
            opacity: loggingOut ? 0.65 : 1,
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} tintColor="#F2A51A" size={18} />
            <AppText variant="label" style={{ color: '#101F42', fontSize: 15, fontWeight: '700', letterSpacing: 1.1 }}>Logout</AppText>
          </View>
        </Pressable>
      </View>
    </AppScreen>
  );
}
