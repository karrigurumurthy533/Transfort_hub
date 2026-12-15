import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const incentives = [
  { id: 'weekly-orders', title: 'Weekly delivery goal', subtitle: 'Complete 20 deliveries this week', completed: 14, target: 20, reward: 'Rs. 1,500', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }, tint: colors.brandRed },
  { id: 'on-time-streak', title: 'On-time streak', subtitle: 'Complete 10 deliveries on time', completed: 7, target: 10, reward: 'Rs. 500', icon: { ios: 'bolt.fill', android: 'bolt', web: 'bolt' }, tint: colors.warning },
] as const;

function IncentiveCard({ incentive }: { incentive: (typeof incentives)[number] }) {
  const progress = Math.round((incentive.completed / incentive.target) * 100);
  return (
    <SurfaceCard style={{ gap: spacing.md, padding: spacing.md, backgroundColor: colors.white, borderColor: '#E7E9EE' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: '#FFF0F3' }}>
          <SymbolView name={incentive.icon} tintColor={incentive.tint} size={22} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label" style={{ color: '#252A38' }}>{incentive.title}</AppText>
          <AppText variant="caption" muted>{incentive.subtitle}</AppText>
        </View>
        <StatusPill label="Active" status="success" />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AppText variant="caption" muted>Progress</AppText>
        <AppText variant="caption" style={{ color: '#252A38', fontWeight: '700' }}>{incentive.completed} / {incentive.target}</AppText>
      </View>
      <View style={{ height: 8, overflow: 'hidden', borderRadius: 999, backgroundColor: '#F2D8DC' }}>
        <View style={{ width: String(progress) + '%', height: '100%', borderRadius: 999, backgroundColor: incentive.tint }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
          <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' }} tintColor={colors.brandRed} size={16} />
          <AppText variant="caption" muted>Reward</AppText>
        </View>
        <AppText variant="label" style={{ color: colors.brandRedDark }}>{incentive.reward}</AppText>
      </View>
    </SurfaceCard>
  );
}

export default function IncentivesScreen() {
  return (
    <AppScreen backgroundColor={colors.brandRed} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F5F6F8' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F6F8' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.brandRed }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="title" style={{ color: colors.white }}>Incentives</AppText>
          <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.82)' }}>Rewards for your delivery progress</AppText>
        </View>
        <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' }} tintColor={colors.white} size={23} />
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#F5F6F8', gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.white, borderColor: '#E7E9EE' }}>
          <View style={{ width: 50, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: '#FFF0F3' }}>
            <SymbolView name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }} tintColor={colors.brandRed} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: '#252A38' }}>Your active rewards</AppText>
            <AppText variant="caption" muted>Complete the targets to earn rewards.</AppText>
          </View>
          <StatusPill label="2 active" status="success" />
        </SurfaceCard>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: '#202330' }}>Available incentives</AppText>
          <AppText variant="caption" muted>Track your progress toward each reward.</AppText>
        </View>
        {incentives.map((incentive) => <IncentiveCard key={incentive.id} incentive={incentive} />)}
      </View>
    </AppScreen>
  );
}
