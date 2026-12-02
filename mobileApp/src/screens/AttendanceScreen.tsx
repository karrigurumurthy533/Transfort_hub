import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const week = [
  { day: 'M', date: '30', state: 'present' },
  { day: 'T', date: '01', state: 'present' },
  { day: 'W', date: '02', state: 'today' },
  { day: 'T', date: '03', state: 'future' },
  { day: 'F', date: '04', state: 'future' },
  { day: 'S', date: '05', state: 'future' },
  { day: 'S', date: '06', state: 'future' },
] as const;

export default function AttendanceScreen() {
  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>DRIVER ACTIVITY</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Attendance</AppText>
          <AppText variant="caption" style={{ color: colors.goldSoft }}>Wednesday, 02 December</AppText>
        </View>
        <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'calendar.badge.clock', android: 'event_available', web: 'event_available' }} tintColor={colors.goldSoft} size={24} />
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
          <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.primaryDark }}>
            <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' }} tintColor={colors.goldSoft} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: colors.primaryDark }}>Today's attendance</AppText>
            <AppText variant="caption" muted>Shift is currently in progress</AppText>
          </View>
          <StatusPill label="Present" status="success" />
        </SurfaceCard>

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <SurfaceCard style={{ flex: 1, gap: spacing.xxs, padding: spacing.md }}>
            <AppText variant="caption" muted>Check-in</AppText>
            <AppText variant="heading" style={{ color: colors.primaryDark }}>09:02 AM</AppText>
            <AppText variant="caption" style={{ color: colors.success }}>On time</AppText>
          </SurfaceCard>
          <SurfaceCard style={{ flex: 1, gap: spacing.xxs, padding: spacing.md }}>
            <AppText variant="caption" muted>Check-out</AppText>
            <AppText variant="heading" style={{ color: colors.primaryDark }}>In progress</AppText>
            <AppText variant="caption" muted>Today's shift</AppText>
          </SurfaceCard>
        </View>

        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xxs, borderColor: colors.surface, elevation: 2 }}>
          {[
            { value: '22', label: 'Working days', tint: colors.primaryDark },
            { value: '20', label: 'Present', tint: colors.success },
            { value: '2', label: 'Leave days', tint: colors.warning },
          ].map((stat, index) => (
            <View key={stat.label} style={{ flex: 1, alignItems: 'center', gap: spacing.xxs, borderRightWidth: index < 2 ? 1 : 0, borderRightColor: colors.border }}>
              <AppText variant="heading" style={{ color: stat.tint, fontSize: 21 }}>{stat.value}</AppText>
              <AppText variant="caption" muted style={{ fontSize: 10, textAlign: 'center' }}>{stat.label}</AppText>
            </View>
          ))}
        </SurfaceCard>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>This week</AppText>
          <AppText variant="caption" muted>Your daily attendance at a glance.</AppText>
        </View>
        <SurfaceCard style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.sm, paddingVertical: spacing.md }}>
          {week.map((item, index) => (
            <View key={item.day + item.date} style={{ alignItems: 'center', gap: spacing.xs }}>
              <AppText variant="caption" muted>{item.day}</AppText>
              <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: item.state === 'present' ? colors.primary : item.state === 'today' ? colors.goldLight : colors.surfaceMuted, borderWidth: item.state === 'today' ? 1 : 0, borderColor: colors.gold }}>
                {item.state === 'present' ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.white} size={15} /> : <AppText variant="caption" style={{ color: item.state === 'today' ? colors.primaryDark : colors.textMuted, fontWeight: '600' }}>{item.date}</AppText>}
              </View>
              {index === 2 ? <StatusPill label="Today" status="warning" /> : null}
            </View>
          ))}
        </SurfaceCard>
      </View>
    </AppScreen>
  );
}
