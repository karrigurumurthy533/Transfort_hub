import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const categories = [
  { label: 'Fuel', detail: '4 entries', amount: 'Rs. 2,300', icon: { ios: 'fuelpump.fill', android: 'local_gas_station', web: 'local_gas_station' }, tint: colors.warning },
  { label: 'Vehicle maintenance', detail: '1 entry', amount: 'Rs. 900', icon: { ios: 'wrench.fill', android: 'build', web: 'build' }, tint: colors.primary },
  { label: 'Tolls and parking', detail: '3 entries', amount: 'Rs. 450', icon: { ios: 'parkingsign.circle.fill', android: 'local_parking', web: 'local_parking' }, tint: colors.success },
] as const;

const recentExpenses = [
  { title: 'Fuel refill', date: '02 Dec 2026 · 08:35 AM', amount: 'Rs. 800', status: 'Approved' },
  { title: 'City toll', date: '01 Dec 2026 · 04:10 PM', amount: 'Rs. 150', status: 'Pending' },
  { title: 'Tyre service', date: '29 Nov 2026 · 11:20 AM', amount: 'Rs. 900', status: 'Approved' },
] as const;

export default function ExpensesScreen() {
  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>DRIVER SPENDING</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Expenses</AppText>
          <AppText variant="caption" style={{ color: colors.goldSoft }}>Monthly overview · December 2026</AppText>
        </View>
        <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'creditcard.fill', android: 'receipt_long', web: 'receipt_long' }} tintColor={colors.goldSoft} size={24} />
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
          <View style={{ width: 50, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.primaryDark }}>
            <SymbolView name={{ ios: 'creditcard.fill', android: 'receipt_long', web: 'receipt_long' }} tintColor={colors.goldSoft} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" muted>Total expenses this month</AppText>
            <AppText variant="title" style={{ color: colors.primaryDark, fontSize: 25 }}>Rs. 3,650</AppText>
          </View>
          <StatusPill label="4 pending" status="warning" />
        </SurfaceCard>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>By category</AppText>
          <AppText variant="caption" muted>Expense totals for December.</AppText>
        </View>
        {categories.map((item) => (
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
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Recent expenses</AppText>
          <AppText variant="caption" muted>Review the latest submitted expenses.</AppText>
        </View>
        {recentExpenses.map((expense) => (
          <SurfaceCard key={expense.title} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm }}>
            <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
              <SymbolView name={{ ios: 'receipt.fill', android: 'receipt', web: 'receipt' }} tintColor={colors.primary} size={20} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" style={{ color: colors.primaryDark }}>{expense.title}</AppText>
              <AppText variant="caption" muted>{expense.date}</AppText>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <AppText variant="label" style={{ color: colors.primaryDark }}>{expense.amount}</AppText>
              <StatusPill label={expense.status} status={expense.status === 'Approved' ? 'success' : 'warning'} />
            </View>
          </SurfaceCard>
        ))}
      </View>
    </AppScreen>
  );
}
