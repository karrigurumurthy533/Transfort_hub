import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const breakdown = [
  { label: 'Completed deliveries', detail: '18 trips', amount: 'Rs. 21,200', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }, tint: colors.primary },
  { label: 'Incentives', detail: '2 rewards', amount: 'Rs. 2,400', icon: { ios: 'gift.fill', android: 'redeem', web: 'redeem' }, tint: colors.warning },
  { label: 'Tips', detail: 'Customer tips', amount: 'Rs. 1,200', icon: { ios: 'heart.fill', android: 'favorite', web: 'favorite' }, tint: colors.success },
] as const;

const payouts = [
  { id: 'PO-2841', date: '01 Dec 2026', amount: 'Rs. 8,400', status: 'Paid' },
  { id: 'PO-2819', date: '28 Nov 2026', amount: 'Rs. 5,200', status: 'Processing' },
] as const;

export default function EarningsScreen() {
  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>YOUR PAYOUTS</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Earnings</AppText>
          <AppText variant="caption" style={{ color: colors.goldSoft }}>Monthly overview · December 2026</AppText>
        </View>
        <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'banknote.fill', android: 'payments', web: 'payments' }} tintColor={colors.goldSoft} size={24} />
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ gap: spacing.md, padding: spacing.md, backgroundColor: colors.primaryDark, borderColor: colors.primaryDark }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <AppText variant="caption" style={{ color: colors.goldSoft }}>Total earnings</AppText>
            <StatusPill label="This month" status="neutral" />
          </View>
          <AppText variant="title" style={{ color: colors.white, fontSize: 30 }}>Rs. 24,800</AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1, padding: spacing.sm, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.10)' }}>
              <AppText variant="caption" style={{ color: colors.goldSoft }}>Available</AppText>
              <AppText variant="label" style={{ color: colors.white, marginTop: spacing.xxs }}>Rs. 18,600</AppText>
            </View>
            <View style={{ flex: 1, padding: spacing.sm, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.10)' }}>
              <AppText variant="caption" style={{ color: colors.goldSoft }}>Processing</AppText>
              <AppText variant="label" style={{ color: colors.white, marginTop: spacing.xxs }}>Rs. 6,200</AppText>
            </View>
          </View>
        </SurfaceCard>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Earnings breakdown</AppText>
          <AppText variant="caption" muted>December income by source.</AppText>
        </View>
        {breakdown.map((item) => (
          <SurfaceCard key={item.label} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm }}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
              <SymbolView name={item.icon} tintColor={item.tint} size={21} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" style={{ color: colors.primaryDark }}>{item.label}</AppText>
              <AppText variant="caption" muted>{item.detail}</AppText>
            </View>
            <AppText variant="label" style={{ color: colors.primaryDark }}>{item.amount}</AppText>
          </SurfaceCard>
        ))}

        <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Recent payouts</AppText>
          <AppText variant="caption" muted>Your latest payout activity.</AppText>
        </View>
        {payouts.map((payout) => (
          <SurfaceCard key={payout.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm }}>
            <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
              <SymbolView name={{ ios: 'arrow.down.left', android: 'south_west', web: 'south_west' }} tintColor={colors.primary} size={20} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" style={{ color: colors.primaryDark }}>{payout.id}</AppText>
              <AppText variant="caption" muted>{payout.date}</AppText>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <AppText variant="label" style={{ color: colors.primaryDark }}>{payout.amount}</AppText>
              <StatusPill label={payout.status} status={payout.status === 'Paid' ? 'success' : 'warning'} />
            </View>
          </SurfaceCard>
        ))}
      </View>
    </AppScreen>
  );
}
