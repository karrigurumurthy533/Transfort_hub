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
  Applied: { tint: colors.brandRed, icon: { ios: 'doc.text.fill', android: 'description', web: 'description' } },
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
    <AppScreen backgroundColor={colors.brandRed} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F5F6F8' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F6F8' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.brandRed }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="title" style={{ color: colors.white }}>Leaves</AppText>
          <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.82)' }}>Manage your leave requests</AppText>
        </View>
        <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <SymbolView name={{ ios: 'calendar.badge.clock', android: 'event_available', web: 'event_available' }} tintColor={colors.white} size={23} />
        </View>
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#F5F6F8', gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xxs, borderRadius: 18, borderColor: '#E7E9EE', backgroundColor: colors.white, elevation: 2 }}>
          {stats.map((item, index) => (
            <View key={item.label} style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: spacing.xxs, borderRightWidth: index < stats.length - 1 ? 1 : 0, borderRightColor: colors.border }}>
              <SymbolView name={item.icon} tintColor={item.tint} size={17} />
              <AppText variant="heading" style={{ color: '#111827', fontSize: 21 }}>{item.value}</AppText>
              <AppText variant="caption" muted style={{ fontSize: 9, textAlign: 'center' }}>{item.label}</AppText>
            </View>
          ))}
        </SurfaceCard>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/(tabs)/add-leave')} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: 16, backgroundColor: pressed ? colors.brandRedDark : colors.brandRed })}>
          <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor={colors.white} size={20} />
          <AppText variant="label" style={{ color: colors.white }}>Add Leave</AppText>
        </Pressable>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: '#202330' }}>Recent leave requests</AppText>
          <AppText variant="caption" muted>Overview of your submitted leave applications.</AppText>
        </View>
        {leaves.map((item) => {
          const status = item.status.charAt(0).toUpperCase() + item.status.slice(1);
          const dates = item.start_date === item.end_date ? displayDate(item.start_date) : `${displayDate(item.start_date)} – ${displayDate(item.end_date)}`;
          return <SurfaceCard key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderColor: '#E7E9EE', backgroundColor: colors.white }}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF0F3' }}>
              <SymbolView name={{ ios: 'calendar', android: 'event', web: 'event' }} tintColor={colors.brandRed} size={21} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" style={{ color: '#252A38' }}>{item.leave_type} leave</AppText>
              <AppText variant="caption" muted>{dates}</AppText>
            </View>
            <StatusPill label={status} status={status === 'Approved' ? 'success' : status === 'Rejected' ? 'danger' : 'warning'} />
          </SurfaceCard>
        })}
        {isLoading ? <AppText variant="caption" muted>Loading leave requests…</AppText> : null}
        {isError ? <View style={{ gap: spacing.sm }}><AppText style={{ color: colors.danger }}>{error instanceof Error ? error.message : 'Could not load leave requests.'}</AppText><Pressable accessibilityRole="button" onPress={() => void refetch()}><AppText variant="label" style={{ color: colors.brandRed }}>Retry</AppText></Pressable></View> : null}
      </View>
    </AppScreen>
  );
}
