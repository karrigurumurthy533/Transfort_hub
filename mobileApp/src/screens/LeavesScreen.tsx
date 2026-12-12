import { Pressable, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { listMyLeaves } from '@/features/leave/leave-api';

const leaveStatIcons = {
  Applied: { tint: colors.primary, icon: { ios: 'doc.text.fill', android: 'description', web: 'description' } },
  Approved: { tint: colors.success, icon: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' } },
  Pending: { tint: colors.warning, icon: { ios: 'clock.fill', android: 'schedule', web: 'schedule' } },
  Rejected: { tint: colors.danger, icon: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' } },
} as const;

function displayDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function LeavesScreen() {
  const { data: leaves = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['driver-leaves'], queryFn: listMyLeaves });
  const stats = [
    { label: 'Applied', value: String(leaves.length), ...leaveStatIcons.Applied },
    { label: 'Approved', value: String(leaves.filter((leave) => leave.status === 'approved').length), ...leaveStatIcons.Approved },
    { label: 'Pending', value: String(leaves.filter((leave) => leave.status === 'pending').length), ...leaveStatIcons.Pending },
    { label: 'Rejected', value: String(leaves.filter((leave) => leave.status === 'rejected').length), ...leaveStatIcons.Rejected },
  ];
  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>ACCOUNT</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Leaves</AppText>
        </View>
        <SymbolView name={{ ios: 'calendar.badge.clock', android: 'event_available', web: 'event_available' }} tintColor={colors.gold} size={23} />
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xxs, borderRadius: 20, borderColor: colors.surface, elevation: 2 }}>
          {stats.map((item, index) => (
            <View key={item.label} style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: spacing.xxs, borderRightWidth: index < stats.length - 1 ? 1 : 0, borderRightColor: colors.border }}>
              <SymbolView name={item.icon} tintColor={item.tint} size={17} />
              <AppText variant="heading" style={{ color: item.tint, fontSize: 21 }}>{item.value}</AppText>
              <AppText variant="caption" muted style={{ fontSize: 9, textAlign: 'center' }}>{item.label}</AppText>
            </View>
          ))}
        </SurfaceCard>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/(tabs)/add-leave')} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: 15, backgroundColor: pressed ? colors.primaryDark : colors.primary })}>
          <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={colors.white} size={20} />
          <AppText variant="label" style={{ color: colors.white }}>Add Leave</AppText>
        </Pressable>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Recent leave requests</AppText>
          <AppText variant="caption" muted>Overview of your submitted leave applications.</AppText>
        </View>
        {leaves.map((item) => {
          const status = item.status.charAt(0).toUpperCase() + item.status.slice(1);
          const dates = item.start_date === item.end_date ? displayDate(item.start_date) : `${displayDate(item.start_date)} – ${displayDate(item.end_date)}`;
          return <SurfaceCard key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm }}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
              <SymbolView name={{ ios: 'calendar', android: 'event', web: 'event' }} tintColor={colors.primary} size={21} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" style={{ color: colors.primaryDark }}>{item.leave_type} leave</AppText>
              <AppText variant="caption" muted>{dates}</AppText>
            </View>
            <StatusPill label={status} status={status === 'Approved' ? 'success' : status === 'Rejected' ? 'danger' : 'warning'} />
          </SurfaceCard>
        })}
        {isLoading ? <AppText variant="caption" muted>Loading leave requests…</AppText> : null}
        {isError ? <View style={{ gap: spacing.sm }}><AppText style={{ color: colors.danger }}>{error instanceof Error ? error.message : 'Could not load leave requests.'}</AppText><Pressable accessibilityRole="button" onPress={() => void refetch()}><AppText variant="label" style={{ color: colors.primary }}>Retry</AppText></Pressable></View> : null}
      </View>
    </AppScreen>
  );
}
