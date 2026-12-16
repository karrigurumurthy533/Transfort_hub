import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const week = [
  { day: 'MON', date: '30', state: 'present' },
  { day: 'TUE', date: '01', state: 'present' },
  { day: 'WED', date: '02', state: 'today' },
  { day: 'THU', date: '03', state: 'future' },
  { day: 'FRI', date: '04', state: 'future' },
  { day: 'SAT', date: '05', state: 'future' },
  { day: 'SUN', date: '06', state: 'future' },
] as const;

const monthOptions = Array.from({ length: 12 }, (_, index) => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - index);
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
});
const currentMonth = monthOptions[0];

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ gap: 3 }}>
      <AppText variant="subtitle" style={{ color: '#000000' }}>{title}</AppText>
      {subtitle ? <AppText variant="caption" muted>{subtitle}</AppText> : null}
    </View>
  );
}

export default function AttendanceScreen() {
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);
  return (
    <AppScreen backgroundColor={colors.canvas} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.xl }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ overflow: 'hidden', paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: 34, backgroundColor: colors.brandRedDark }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, gap: spacing.xxs }}>
            <AppText variant="eyebrow" style={{ color: colors.brandRedSoft, letterSpacing: 1.5 }}>DRIVER ACTIVITY</AppText>
            <AppText variant="title" style={{ color: colors.white, fontSize: 30 }}>Attendance</AppText>
            <AppText variant="caption" style={{ color: colors.brandRedSoft }}>Wednesday, 02 December</AppText>
          </View>
          <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
            <SymbolView name={{ ios: 'calendar.badge.clock', android: 'event_available', web: 'event_available' }} tintColor={colors.brandRedSoft} size={23} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.lg }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success }} />
          <AppText variant="caption" style={{ color: colors.brandRedSoft }}>Your attendance overview</AppText>
        </View>
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.canvas, gap: spacing.lg }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.white, borderColor: colors.border, elevation: 2 }}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.brandRedPale }}>
            <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' }} tintColor={colors.brandRed} size={23} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <AppText variant="label" style={{ color: colors.brandRedDark }}>Today's attendance</AppText>
            <AppText variant="caption" muted>Shift is currently in progress</AppText>
          </View>
          <StatusPill label="Present" status="success" />
        </SurfaceCard>

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <SurfaceCard style={{ flex: 1, minHeight: 118, justifyContent: 'space-between', gap: spacing.xxs, padding: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <AppText variant="caption" muted style={{ fontSize: 10 }}>CHECK-IN</AppText>
              <SymbolView name={{ ios: 'arrow.down.left', android: 'login', web: 'login' }} tintColor={colors.success} size={17} />
            </View>
            <AppText variant="heading" style={{ color: colors.brandRedDark, fontSize: 20 }}>09:02 AM</AppText>
            <AppText variant="caption" style={{ color: colors.success }}>On time</AppText>
          </SurfaceCard>
          <SurfaceCard style={{ flex: 1, minHeight: 118, justifyContent: 'space-between', gap: spacing.xxs, padding: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <AppText variant="caption" muted style={{ fontSize: 10 }}>CHECK-OUT</AppText>
              <SymbolView name={{ ios: 'arrow.up.right', android: 'logout', web: 'logout' }} tintColor={colors.brandRed} size={17} />
            </View>
            <AppText variant="heading" style={{ color: colors.brandRedDark, fontSize: 18 }}>In progress</AppText>
            <AppText variant="caption" muted>Today's shift</AppText>
          </SurfaceCard>
        </View>

        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
            <SectionHeading title="Monthly summary" />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Select month, ${selectedMonth}`}
              onPress={() => setMonthDropdownOpen(true)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }}
            >
              <AppText variant="caption" style={{ color: colors.text, fontWeight: '600' }}>{selectedMonth}</AppText>
              <SymbolView name={{ ios: 'chevron.down', android: 'arrow_drop_down', web: 'arrow_drop_down' }} tintColor={colors.textMuted} size={15} />
            </Pressable>
          </View>
          <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xxs }}>
            {[
              { value: '22', label: 'Working days', tint: colors.brandRedDark },
              { value: '20', label: 'Present', tint: colors.success },
              { value: '2', label: 'Leave days', tint: colors.warning },
            ].map((stat, index) => (
              <View key={stat.label} style={{ flex: 1, alignItems: 'center', gap: spacing.xxs, borderRightWidth: index < 2 ? 1 : 0, borderRightColor: colors.border }}>
                <AppText variant="heading" style={{ color: '#000000', fontSize: 23 }}>{stat.value}</AppText>
                <AppText variant="caption" muted style={{ fontSize: 10, textAlign: 'center' }}>{stat.label}</AppText>
              </View>
            ))}
          </SurfaceCard>
        </View>

        <View style={{ gap: spacing.sm }}>
          <SectionHeading title="This week" subtitle="A quick look at your daily attendance" />
          <SurfaceCard style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.sm, paddingVertical: spacing.md }}>
            {week.map((item, index) => (
              <View key={`${item.day}-${item.date}`} style={{ alignItems: 'center', gap: spacing.xs }}>
                <AppText variant="caption" muted style={{ fontSize: 9 }}>{item.day}</AppText>
                <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: item.state === 'present' ? colors.brandRed : item.state === 'today' ? colors.brandRedPale : colors.surfaceMuted, borderWidth: item.state === 'today' ? 1 : 0, borderColor: colors.brandRedSoft }}>
                  {item.state === 'present' ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.white} size={15} /> : <AppText variant="caption" style={{ color: item.state === 'today' ? colors.brandRedDark : colors.textMuted, fontWeight: '700' }}>{item.date}</AppText>}
                </View>
                {index === 2 ? <StatusPill label="Today" status="warning" /> : <View style={{ height: 20 }} />}
              </View>
            ))}
          </SurfaceCard>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingTop: spacing.xxs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.brandRedDark }} /><AppText variant="caption" muted>Present</AppText></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border }} /><AppText variant="caption" muted>Upcoming</AppText></View>
          </View>
        </View>
      </View>
      <Modal visible={monthDropdownOpen} transparent animationType="fade" onRequestClose={() => setMonthDropdownOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(20,20,20,0.45)' }}>
          <View style={{ alignSelf: 'center', width: '100%', maxWidth: 420, maxHeight: 390, padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, elevation: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: spacing.sm }}>
              <AppText variant="subtitle" style={{ color: '#000000' }}>Select month</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Close month picker" onPress={() => setMonthDropdownOpen(false)} hitSlop={8}>
                <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={colors.textMuted} size={18} />
              </Pressable>
            </View>
            <ScrollView style={{ height: 300, maxHeight: 320 }} nestedScrollEnabled keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
              {monthOptions.map((month) => (
                <Pressable
                  key={month}
                  accessibilityRole="button"
                  onPress={() => { setSelectedMonth(month); setMonthDropdownOpen(false); }}
                  style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderRadius: 9, backgroundColor: selectedMonth === month ? colors.brandRedPale : colors.white }}
                >
                  <AppText variant="body" style={{ color: selectedMonth === month ? colors.brandRedDark : colors.text }}>{month}</AppText>
                  {selectedMonth === month ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.brandRed} size={16} /> : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}


