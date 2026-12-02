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
  { value: '12', label: 'Referrals', tint: colors.primaryDark, icon: { ios: 'person.2.fill', android: 'group', web: 'group' } },
  { value: '8', label: 'Successful', tint: colors.success, icon: { ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' } },
  { value: '12.5K', label: 'Earned', tint: colors.warning, icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' } },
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
          title: 'Invite to TransportHub',
          message: `Join me on TransportHub Driver. Use my referral code ${code}: ${link}`,
        },
        { dialogTitle: 'Send referral link' },
      );
    } catch {
      Alert.alert('Unable to share', 'Please try sharing the referral link again.');
    }
  };

  return (
    <AppScreen
      backgroundColor={colors.primaryDark}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>DRIVER REWARDS</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Referral & Earnings</AppText>
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
          <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.surface }}>
            <SymbolView name={{ ios: 'person.2.fill', android: 'group', web: 'group' }} tintColor={colors.primary} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" muted>Your referral code</AppText>
            <AppText variant="heading" style={{ color: colors.primaryDark, letterSpacing: 1 }}>TFH-4829</AppText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: 999, backgroundColor: colors.surface }}>
            <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} tintColor={colors.success} size={14} />
            <AppText variant="caption" style={{ color: colors.success, fontWeight: '700' }}>Active</AppText>
          </View>
        </SurfaceCard>

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {summary.map((item) => (
            <SurfaceCard key={item.label} style={{ flex: 1, alignItems: 'center', gap: spacing.xxs, padding: spacing.sm }}>
              <SymbolView name={item.icon} tintColor={item.tint} size={20} />
              <AppText variant="subtitle" style={{ color: item.tint, textAlign: 'center', fontSize: 18 }}>{item.value}</AppText>
              <AppText variant="caption" muted style={{ textAlign: 'center', fontSize: 10 }}>{item.label}</AppText>
            </SurfaceCard>
          ))}
        </View>

        <SurfaceCard style={{ padding: 0, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <SymbolView name={{ ios: 'person.3.fill', android: 'groups', web: 'groups' }} tintColor={colors.primary} size={20} />
            <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Recent referrals</AppText>
          </View>
          {referrals.map((referral, index) => (
            <View key={referral.initials} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderBottomWidth: index < referrals.length - 1 ? 1 : 0, borderBottomColor: colors.border }}>
              <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: colors.goldLight }}>
                <AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '700' }}>{referral.initials}</AppText>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: colors.primaryDark }}>{referral.name}</AppText>
                <AppText variant="caption" muted>{referral.detail}</AppText>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <AppText variant="caption" style={{ color: colors.primaryDark, fontWeight: '700' }}>{referral.amount}</AppText>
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
            backgroundColor: pressed ? colors.primaryDark : colors.primary,
          })}
        >
          <SymbolView name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }} tintColor={colors.white} size={19} />
          <AppText variant="label" style={{ color: colors.white }}>Send referral link to a friend</AppText>
        </Pressable>

        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderColor: colors.goldSoft, backgroundColor: colors.goldLight }}>
          <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.primaryDark }}>
            <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' }} tintColor={colors.goldSoft} size={23} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: colors.primaryDark }}>Refer a friend</AppText>
            <AppText variant="caption" muted>Get rewarded for sharing TransportHub</AppText>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 1 }}>
            <AppText variant="caption" muted>Reward</AppText>
            <AppText variant="heading" style={{ color: colors.primaryDark, fontSize: 20 }}>{String.fromCharCode(0x20B9)}200</AppText>
          </View>
        </SurfaceCard>
      </View>
    </AppScreen>
  );
}
