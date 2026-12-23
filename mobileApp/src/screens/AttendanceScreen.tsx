import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { useQuery } from '@tanstack/react-query';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { useAuth } from '@/core/auth/auth-provider';
import { getDriverAttendanceHistory, type DriverAttendance } from '@/features/attendance/driver-attendance-api';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const currentParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).formatToParts(new Date());
const currentYear = Number(currentParts.find((part) => part.type === 'year')?.value);
const currentMonthNumber = Number(currentParts.find((part) => part.type === 'month')?.value);
const monthOptions = Array.from({ length: 12 }, (_, index) => {
  const date = new Date(Date.UTC(currentYear, currentMonthNumber - 1 - index, 1));
  const from = date.toISOString().slice(0, 10);
  const to = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  const label = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', month: 'long', year: 'numeric' }).format(date);
  return { label, from, to };
});

function formatTime(value: string) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(value));
}
function durationSeconds(record: DriverAttendance) {
  if (record.duration_seconds !== null) return record.duration_seconds;
  return record.check_out_at ? 0 : Math.max(0, Math.floor((Date.now() - new Date(record.check_in_at).getTime()) / 1000));
}
function formatHours(seconds: number) {
  return (seconds / 3600).toFixed(1) + ' hrs';
}

export default function AttendanceScreen() {
  const { accessToken } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState(monthOptions[0]);
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);
  const attendanceQuery = useQuery({
    queryKey: ['driver-attendance-history', selectedMonth.from, selectedMonth.to],
    queryFn: () => getDriverAttendanceHistory(selectedMonth.from, selectedMonth.to),
    enabled: Boolean(accessToken),
  });
  const records = attendanceQuery.data ?? [];
  const presentDays = records.length;
  const totalSeconds = records.reduce((total, record) => total + durationSeconds(record), 0);
  const onTimeDays = records.filter((record) => record.punctuality_status === 'on_time').length;
  const onTimePercent = presentDays ? Math.round((onTimeDays / presentDays) * 100) : 0;
  const lateDays = records.filter((record) => record.punctuality_status === 'late').length;
  const monthPicker = (
    <Pressable accessibilityRole="button" accessibilityLabel={'Select month, ' + selectedMonth.label} onPress={() => setMonthDropdownOpen(true)} style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, borderRadius: 20, borderWidth: 1, borderColor: '#D6AE54', backgroundColor: '#FFF5DD' }}>
      <AppText numberOfLines={1} style={{ color: '#101F42', fontSize: 10, fontWeight: '600' }}>{selectedMonth.label}</AppText>
      <SymbolView name={{ ios: 'chevron.down', android: 'arrow_drop_down', web: 'arrow_drop_down' }} tintColor="#687080" size={14} />
    </Pressable>
  );

  return (
    <AppScreen backgroundColor={colors.white} safeAreaColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.xl, backgroundColor: '#F5F8FC' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0, backgroundColor: '#F5F8FC' }} fixedHeader={<DriverHeader mode="back" rightAction="notifications" title="Attendance History" rightAccessory={monthPicker} />}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { label: 'Present', value: presentDays + ' Days', icon: { ios: 'calendar.badge.checkmark', android: 'event_available', web: 'event_available' } as const, tint: '#2A9A69' },
            { label: 'Total Hours', value: formatHours(totalSeconds), icon: { ios: 'clock', android: 'schedule', web: 'schedule' } as const, tint: '#D59B2E' },
            { label: 'On-Time', value: onTimePercent + '%', icon: { ios: 'checkmark.seal', android: 'verified', web: 'verified' } as const, tint: '#101F42' },
          ].map((item) => <View key={item.label} style={{ flex: 1, minWidth: 0, minHeight: 82, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 8, paddingVertical: 9, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9' }}>
            <SymbolView name={item.icon} tintColor={item.tint} size={23} />
            <View style={{ flex: 1, minWidth: 0 }}><AppText numberOfLines={1} style={{ color: '#555D6B', fontSize: 10 }}>{item.label}</AppText><AppText numberOfLines={1} style={{ color: '#101F42', fontSize: 14, fontWeight: '700' }}>{item.value}</AppText></View>
          </View>)}
        </View>
        <View style={{ gap: 3, marginTop: 4 }}>
          <AppText style={{ color: '#101F42', fontSize: 18, fontWeight: '700' }}>{selectedMonth.label} Attendance Log</AppText>
          <AppText style={{ color: '#555D6B', fontSize: 12 }}>Summary: {presentDays} Present · {lateDays} Late</AppText>
        </View>
        {attendanceQuery.isError ? <Pressable accessibilityRole="button" onPress={() => void attendanceQuery.refetch()} style={{ padding: spacing.md, alignItems: 'center' }}><AppText style={{ color: colors.danger, fontSize: 12 }}>Could not load attendance. Tap to retry.</AppText></Pressable> : null}
        {attendanceQuery.isLoading ? <View style={{ padding: spacing.md, alignItems: 'center' }}><AppText style={{ color: '#687080', fontSize: 12 }}>Loading attendance...</AppText></View> : null}
        {records.map((record) => {
          const date = new Date(record.attendance_date + 'T00:00:00');
          const day = record.attendance_date.slice(-2);
          const weekday = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(date);
          const status = record.check_out_at ? 'Present' : 'In Progress';
          const shiftTime = formatTime(record.check_in_at) + ' – ' + (record.check_out_at ? formatTime(record.check_out_at) : 'In Progress');
          return <View key={record.id} style={{ minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 11, borderRadius: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE2E9', elevation: 2 }}>
            <View style={{ width: 54, height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#EAF0F7' }}>
              <AppText style={{ color: '#101F42', fontSize: 21, lineHeight: 25, fontWeight: '700' }}>{day}</AppText>
              <AppText style={{ color: '#555D6B', fontSize: 11 }}>{weekday}</AppText>
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <AppText numberOfLines={1} style={{ color: '#101F42', fontSize: 14, fontWeight: '700' }}>{shiftTime}</AppText>
              <AppText numberOfLines={1} style={{ color: '#555D6B', fontSize: 12 }}>{formatHours(durationSeconds(record))} · {record.punctuality_status === 'on_time' ? 'On time' : 'Late'}</AppText>
            </View>
            <View style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 18, backgroundColor: status === 'Present' ? '#DDF5E7' : '#FFF0D2' }}>
              <AppText style={{ color: status === 'Present' ? '#21834D' : '#96641A', fontSize: 11, fontWeight: '700' }}>{status}</AppText>
            </View>
          </View>;
        })}
        {!attendanceQuery.isLoading && !attendanceQuery.isError && records.length === 0 ? <View style={{ padding: spacing.md, alignItems: 'center', borderRadius: 14, backgroundColor: colors.white }}><AppText variant="caption" muted>No attendance records for this month.</AppText></View> : null}
      </View>
      <Modal visible={monthDropdownOpen} transparent animationType="fade" onRequestClose={() => setMonthDropdownOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(20,24,34,0.45)' }}>
          <View style={{ alignSelf: 'center', width: '100%', maxWidth: 420, maxHeight: 390, padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: '#DDE2E9', backgroundColor: colors.white, elevation: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: spacing.sm }}>
              <AppText style={{ color: '#101F42', fontSize: 16, fontWeight: '700' }}>Select month</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Close month picker" onPress={() => setMonthDropdownOpen(false)} hitSlop={8}><SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor="#687080" size={18} /></Pressable>
            </View>
            <ScrollView style={{ height: 300, maxHeight: 320 }} nestedScrollEnabled keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
              {monthOptions.map((month) => <Pressable key={month.from} accessibilityRole="button" onPress={() => { setSelectedMonth(month); setMonthDropdownOpen(false); }} style={{ minHeight: 42, justifyContent: 'center', paddingHorizontal: spacing.sm, borderRadius: 9, backgroundColor: selectedMonth.from === month.from ? '#FFF5DD' : colors.white }}>
                <AppText style={{ color: selectedMonth.from === month.from ? '#101F42' : '#555D6B', fontSize: 13 }}>{month.label}</AppText>
              </Pressable>)}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}
