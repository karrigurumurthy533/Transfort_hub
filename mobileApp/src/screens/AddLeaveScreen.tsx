import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Modal, Pressable, TextInput, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { applyForLeave, type ApplyLeaveInput } from '@/features/leave/leave-api';

const leaveTypes: ApplyLeaveInput['leave_type'][] = ['Annual', 'Sick', 'Personal', 'Other'];
const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
type LeaveDuration = 'single' | 'multiple';
type DateTarget = 'start' | 'end';

function formatDate(date: Date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return day + '/' + month + '/' + date.getFullYear();
}

function toIsoDate(value: string) {
  const [day, month, year] = value.split('/');
  return `${year}-${month}-${day}`;
}

export default function AddLeaveScreen() {
  const queryClient = useQueryClient();
  const [duration, setDuration] = useState<LeaveDuration>('single');
  const [leaveType, setLeaveType] = useState<(typeof leaveTypes)[number] | null>(null);
  const [leaveTypeOpen, setLeaveTypeOpen] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [dateTarget, setDateTarget] = useState<DateTarget>('start');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [submitting, setSubmitting] = useState(false);

  const monthYear = calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const offset = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: totalDays }, (_, index) => index + 1)];
  }, [calendarMonth]);

  const openCalendar = (target: DateTarget) => {
    setDateTarget(target);
    const currentValue = target === 'start' ? startDate : endDate;
    const parts = currentValue.split('/').map(Number);
    setCalendarMonth(currentValue && parts[0] && parts[1] && parts[2] ? new Date(parts[2], parts[1] - 1, 1) : new Date());
    setCalendarOpen(true);
  };

  const selectDate = (day: number) => {
    const selected = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
    if (dateTarget === 'start') setStartDate(formatDate(selected));
    else setEndDate(formatDate(selected));
    setCalendarOpen(false);
  };

  const submit = async () => {
    if (!leaveType || !startDate || (duration === 'multiple' && !endDate) || !reason.trim()) {
      Alert.alert('Complete the form', 'Choose a leave type, select the date or date range, and add a reason.');
      return;
    }
    setSubmitting(true);
    try {
      await applyForLeave({
        start_date: toIsoDate(startDate),
        end_date: toIsoDate(duration === 'single' ? startDate : endDate),
        reason: reason.trim(),
        leave_type: leaveType,
      });
      await queryClient.invalidateQueries({ queryKey: ['driver-leaves'] });
      Alert.alert('Leave request submitted', 'Your leave request is pending review.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (failure) {
      Alert.alert('Could not apply for leave', failure instanceof Error ? failure.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const dateField = (target: DateTarget, value: string, label: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => openCalendar(target)} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: '#DDE2E9', borderRadius: 12, backgroundColor: colors.white }}>
      <AppText variant="label" style={{ color: value ? '#101F42' : colors.textMuted }}>{value || label}</AppText>
      <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} tintColor={'#F2A51A'} size={20} />
    </Pressable>
  );

  return (
    <AppScreen backgroundColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }} fixedHeader={<DriverHeader title="Add Leave" />}>
      <View style={{ flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: '#F6F7FB', gap: spacing.md }}>
        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: '#101F42' }}>Leave duration</AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {([
              { key: 'single', label: 'Single leave', icon: { ios: 'calendar', android: 'event', web: 'event' } },
              { key: 'multiple', label: 'Multiple leaves', icon: { ios: 'calendar.day.timeline.left', android: 'date_range', web: 'date_range' } },
            ] as const).map((option) => {
              const selected = duration === option.key;
              return (
                <Pressable key={option.key} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setDuration(option.key)} style={{ flex: 1, minHeight: 70, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, padding: spacing.xs, borderWidth: 1, borderColor: selected ? '#F2A51A' : '#DDE2E9', borderRadius: 14, backgroundColor: selected ? '#FFF3DF' : colors.white }}>
                  <SymbolView name={option.icon} tintColor={selected ? '#F2A51A' : colors.textMuted} size={21} />
                  <AppText variant="caption" style={{ color: selected ? '#0B1732' : colors.textMuted, fontWeight: selected ? '700' : '500', textAlign: 'center' }}>{option.label}</AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: '#101F42' }}>Leave type</AppText>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: leaveTypeOpen }} onPress={() => setLeaveTypeOpen(true)} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: leaveTypeOpen ? '#F2A51A' : '#DDE2E9', borderRadius: 12, backgroundColor: colors.white }}>
            <AppText variant="label" style={{ color: leaveType ? '#101F42' : colors.textMuted }}>{leaveType || 'Select leave type'}</AppText>
            <SymbolView name={{ ios: leaveTypeOpen ? 'chevron.up' : 'chevron.down', android: leaveTypeOpen ? 'expand_less' : 'expand_more', web: leaveTypeOpen ? 'expand_less' : 'expand_more' }} tintColor={'#F2A51A'} size={20} />
          </Pressable>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: '#101F42' }}>Leave date{duration === 'multiple' ? 's' : ''}</AppText>
          {dateField('start', startDate, duration === 'single' ? 'Select date' : 'Select from date')}
          {duration === 'multiple' ? dateField('end', endDate, 'Select to date') : null}
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: '#101F42' }}>Reason</AppText>
          <TextInput value={reason} onChangeText={setReason} placeholder="Write a short reason for your leave" placeholderTextColor={colors.textMuted} multiline textAlignVertical="top" style={{ minHeight: 104, paddingHorizontal: spacing.sm, paddingTop: spacing.sm, borderWidth: 1, borderColor: '#DDE2E9', borderRadius: 12, color: '#101F42', backgroundColor: colors.white }} />
        </View>

        <Pressable accessibilityRole="button" disabled={submitting} onPress={() => void submit()} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: 16, backgroundColor: pressed ? '#0B1732' : '#101F42', opacity: submitting ? 0.7 : 1 })}>
          <SymbolView name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }} tintColor={colors.white} size={18} />
          <AppText variant="label" style={{ color: colors.white }}>{submitting ? 'Submitting…' : 'Submit leave request'}</AppText>
        </Pressable>
      </View>

            <Modal visible={leaveTypeOpen} transparent animationType="fade" onRequestClose={() => setLeaveTypeOpen(false)}>
        <Pressable onPress={() => setLeaveTypeOpen(false)} style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(16,31,66,0.45)' }}>
          <Pressable onPress={(event) => event.stopPropagation()} style={{ padding: spacing.md, borderRadius: 20, backgroundColor: colors.white, gap: spacing.sm }}>
            <AppText variant="subtitle" style={{ color: '#101F42' }}>Select Leave Type</AppText>
            {leaveTypes.map((type) => (
              <Pressable key={type} accessibilityRole="button" accessibilityState={{ selected: leaveType === type }} onPress={() => { setLeaveType(type); setLeaveTypeOpen(false); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderRadius: 12, backgroundColor: leaveType === type ? '#FFF3DF' : colors.white }}>
                <AppText variant="label" style={{ color: '#101F42' }}>{type}</AppText>
                {leaveType === type ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor="#F2A51A" size={18} /> : null}
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" onPress={() => setLeaveTypeOpen(false)} style={{ alignSelf: 'flex-end', paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
              <AppText variant="label" style={{ color: '#F2A51A' }}>Cancel</AppText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      <Modal visible={calendarOpen} transparent animationType="fade" onRequestClose={() => setCalendarOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(20,25,15,0.55)' }}>
          <View style={{ padding: spacing.md, borderRadius: 22, backgroundColor: colors.white, gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFF3DF' }}>
                <SymbolView name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }} tintColor={'#F2A51A'} size={18} />
              </Pressable>
              <AppText variant="subtitle" style={{ color: '#101F42' }}>{monthYear}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFF3DF' }}>
                <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={'#F2A51A'} size={18} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {weekdays.map((day) => <View key={day} style={{ width: '14.285%', alignItems: 'center', paddingVertical: spacing.xs }}><AppText variant="caption" muted>{day}</AppText></View>)}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {calendarDays.map((day, index) => day === null
                ? <View key={'blank-' + index} style={{ width: '14.285%', height: 42 }} />
                : <Pressable key={day} accessibilityRole="button" accessibilityLabel={formatDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day))} onPress={() => selectDate(day)} style={{ width: '14.285%', height: 42, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: (dateTarget === 'start' ? startDate : endDate) === formatDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day)) ? '#F2A51A' : 'transparent' }}>
                      <AppText variant="caption" style={{ color: (dateTarget === 'start' ? startDate : endDate) === formatDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day)) ? colors.white : '#101F42', fontWeight: '600' }}>{day}</AppText>
                    </View>
                  </Pressable>)}
            </View>
            <Pressable accessibilityRole="button" onPress={() => setCalendarOpen(false)} style={{ alignSelf: 'flex-end', paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
              <AppText variant="label" style={{ color: '#F2A51A' }}>Cancel</AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}
