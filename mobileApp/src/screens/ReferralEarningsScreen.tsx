import { Alert, Pressable, Share, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const summary = [
  { value: '12', label: 'Referrals', tint: colors.brandRed, icon: { ios: 'person.2.fill', android: 'group', web: 'group' } },
  { value: '8', label: 'Successful', tint: colors.success, icon: { ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' } },
  { value: '12.5K', label: 'Earned', tint: colors.brandRed, icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' } },
] as const;

const referrals = [
  { name: 'Ravi Kumar', initials: 'RK', detail: 'Driver joined', amount: '1,500', status: 'Qualified' },
  { name: 'Sandeep Perera', initials: 'SP', detail: 'Profile in review', amount: '0', status: 'Pending' },
  { name: 'Meena Silva', initials: 'MS', detail: 'Driver joined', amount: '2,000', status: 'Qualified' },
] as const;

export default function ReferralEarningsScreen() {
  const shareReferralLink = async () => {
    const code = 'TFH-4829';
    const link = `mobileapp://invite/${code}`;
    try {
      await Share.share(
        {
          title: 'Invite to Srirangam Logistics',
          message: `Join me on Srirangam Logistics. Use my referral code ${code}: ${link}`,
        },
        { dialogTitle: 'Send referral link' },
      );
    } catch {
      Alert.alert('Unable to share', 'Please try sharing the referral link again.');
    }
  };

  return (
    <AppScreen
      backgroundColor={colors.brandRed}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F5F6F8' }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F6F8' }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.brandRed }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="title" style={{ color: colors.white }}>Referral & Earnings</AppText>
          <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.82)' }}>Invite friends and track rewards</AppText>
        </View>
        <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' }} tintColor={colors.white} size={23} />
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#F5F6F8', gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
          <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.surface }}>
            <SymbolView name={{ ios: 'person.2.fill', android: 'group', web: 'group' }} tintColor={colors.brandRed} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" muted>Your referral code</AppText>
            <AppText variant="heading" style={{ color: '#252A38', letterSpacing: 1 }}>TFH-4829</AppText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: 999, backgroundColor: colors.surface }}>
            <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} tintColor={colors.success} size={14} />
            <AppText variant="caption" style={{ color: colors.success, fontWeight: '700' }}>Active</AppText>
          </View>
        </SurfaceCard>

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {summary.map((item) => (
            <SurfaceCard key={item.label} style={{ flex: 1, alignItems: 'center', gap: spacing.xxs, padding: spacing.sm, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
              <SymbolView name={item.icon} tintColor={item.tint} size={20} />
              <AppText variant="subtitle" style={{ color: item.tint, textAlign: 'center', fontSize: 18 }}>{item.value}</AppText>
              <AppText variant="caption" muted style={{ textAlign: 'center', fontSize: 10 }}>{item.label}</AppText>
            </SurfaceCard>
          ))}
        </View>

        <SurfaceCard style={{ padding: 0, overflow: 'hidden', borderColor: '#E7E9EE', backgroundColor: colors.white }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <SymbolView name={{ ios: 'person.3.fill', android: 'groups', web: 'groups' }} tintColor={colors.brandRed} size={20} />
            <AppText variant="subtitle" style={{ color: '#202330' }}>Recent referrals</AppText>
          </View>
          {referrals.map((referral, index) => (
            <View key={referral.initials} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderBottomWidth: index < referrals.length - 1 ? 1 : 0, borderBottomColor: colors.border }}>
              <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF0F3' }}>
                <AppText variant="caption" style={{ color: colors.brandRed, fontWeight: '700' }}>{referral.initials}</AppText>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: '#252A38' }}>{referral.name}</AppText>
                <AppText variant="caption" muted>{referral.detail}</AppText>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <AppText variant="caption" style={{ color: '#252A38', fontWeight: '700' }}>{referral.amount}</AppText>
                <StatusPill label={referral.status} status={referral.status === 'Qualified' ? 'success' : 'warning'} />
              </View>
            </View>
          ))}
        </SurfaceCard>

        <Pressable
          accessibilityRole="button"
          onPress={() => void shareReferralLink()}
          style={({ pressed }) => ({
            minHeight: 52,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            borderRadius: 16,
            backgroundColor: pressed ? colors.brandRedDark : colors.brandRed,
          })}
        >
          <SymbolView name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }} tintColor={colors.white} size={19} />
          <AppText variant="label" style={{ color: colors.white }}>Send referral link to a friend</AppText>
        </Pressable>

        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
          <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF0F3' }}>
            <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' }} tintColor={colors.brandRed} size={23} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: '#252A38' }}>Refer a friend</AppText>
            <AppText variant="caption" muted>Get rewarded for sharing Srirangam Logistics</AppText>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 1 }}>
            <AppText variant="caption" muted>Reward</AppText>
            <AppText variant="heading" style={{ color: colors.brandRed, fontSize: 20 }}>{String.fromCharCode(0x20B9)}200</AppText>
          </View>
        </SurfaceCard>
      </View>
    </AppScreen>
  );
}
