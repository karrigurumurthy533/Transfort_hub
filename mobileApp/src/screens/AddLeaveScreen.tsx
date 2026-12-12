import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Modal, Pressable, TextInput, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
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
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => openCalendar(target)} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface }}>
      <AppText variant="label" style={{ color: value ? colors.primaryDark : colors.textMuted }}>{value || label}</AppText>
      <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} tintColor={colors.primary} size={20} />
    </Pressable>
  );

  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>LEAVE REQUEST</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Add Leave</AppText>
        </View>
        <SymbolView name={{ ios: 'calendar.badge.plus', android: 'event', web: 'event' }} tintColor={colors.gold} size={23} />
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.lg }}>
        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Leave duration</AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {([
              { key: 'single', label: 'Single leave', icon: { ios: 'calendar', android: 'event', web: 'event' } },
              { key: 'multiple', label: 'Multiple leaves', icon: { ios: 'calendar.day.timeline.left', android: 'date_range', web: 'date_range' } },
            ] as const).map((option) => {
              const selected = duration === option.key;
              return (
                <Pressable key={option.key} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setDuration(option.key)} style={{ flex: 1, minHeight: 70, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs, padding: spacing.xs, borderWidth: 1, borderColor: selected ? colors.primary : colors.border, borderRadius: 14, backgroundColor: selected ? colors.goldLight : colors.surface }}>
                  <SymbolView name={option.icon} tintColor={selected ? colors.primary : colors.textMuted} size={21} />
                  <AppText variant="caption" style={{ color: selected ? colors.primaryDark : colors.textMuted, fontWeight: selected ? '700' : '500', textAlign: 'center' }}>{option.label}</AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Leave type</AppText>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: leaveTypeOpen }} onPress={() => setLeaveTypeOpen((open) => !open)} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: leaveTypeOpen ? colors.primary : colors.border, borderRadius: 12, backgroundColor: colors.surface }}>
            <AppText variant="label" style={{ color: leaveType ? colors.primaryDark : colors.textMuted }}>{leaveType || 'Select leave type'}</AppText>
            <SymbolView name={{ ios: leaveTypeOpen ? 'chevron.up' : 'chevron.down', android: leaveTypeOpen ? 'expand_less' : 'expand_more', web: leaveTypeOpen ? 'expand_less' : 'expand_more' }} tintColor={colors.primary} size={20} />
          </Pressable>
          {leaveTypeOpen ? (
            <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surface }}>
              {leaveTypes.map((type, index) => (
                <Pressable key={type} accessibilityRole="button" accessibilityState={{ selected: leaveType === type }} onPress={() => { setLeaveType(type); setLeaveTypeOpen(false); }} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderBottomWidth: index < leaveTypes.length - 1 ? 1 : 0, borderBottomColor: colors.border, backgroundColor: leaveType === type ? colors.goldLight : colors.surface }}>
                  <AppText variant="label" style={{ color: colors.primaryDark }}>{type}</AppText>
                  {leaveType === type ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.primary} size={18} /> : null}
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Leave date{duration === 'multiple' ? 's' : ''}</AppText>
          {dateField('start', startDate, duration === 'single' ? 'Select date' : 'Select from date')}
          {duration === 'multiple' ? dateField('end', endDate, 'Select to date') : null}
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Reason</AppText>
          <TextInput value={reason} onChangeText={setReason} placeholder="Write a short reason for your leave" placeholderTextColor={colors.textMuted} multiline textAlignVertical="top" style={{ minHeight: 104, paddingHorizontal: spacing.sm, paddingTop: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: 12, color: colors.text, backgroundColor: colors.surface }} />
        </View>

        <Pressable accessibilityRole="button" disabled={submitting} onPress={() => void submit()} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: 15, backgroundColor: pressed ? colors.primaryDark : colors.primary, opacity: submitting ? 0.7 : 1 })}>
          <SymbolView name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }} tintColor={colors.white} size={18} />
          <AppText variant="label" style={{ color: colors.white }}>{submitting ? 'Submitting…' : 'Submit leave request'}</AppText>
        </Pressable>
      </View>

      <Modal visible={calendarOpen} transparent animationType="fade" onRequestClose={() => setCalendarOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(20,25,15,0.55)' }}>
          <View style={{ padding: spacing.md, borderRadius: 22, backgroundColor: colors.surface, gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.goldLight }}>
                <SymbolView name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }} tintColor={colors.primary} size={18} />
              </Pressable>
              <AppText variant="subtitle" style={{ color: colors.primaryDark }}>{monthYear}</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.goldLight }}>
                <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.primary} size={18} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {weekdays.map((day) => <View key={day} style={{ width: '14.285%', alignItems: 'center', paddingVertical: spacing.xs }}><AppText variant="caption" muted>{day}</AppText></View>)}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {calendarDays.map((day, index) => day === null
                ? <View key={'blank-' + index} style={{ width: '14.285%', height: 42 }} />
                : <Pressable key={day} accessibilityRole="button" accessibilityLabel={formatDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day))} onPress={() => selectDate(day)} style={{ width: '14.285%', height: 42, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: (dateTarget === 'start' ? startDate : endDate) === formatDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day)) ? colors.primary : 'transparent' }}>
                      <AppText variant="caption" style={{ color: (dateTarget === 'start' ? startDate : endDate) === formatDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day)) ? colors.white : colors.primaryDark, fontWeight: '600' }}>{day}</AppText>
                    </View>
                  </Pressable>)}
            </View>
            <Pressable accessibilityRole="button" onPress={() => setCalendarOpen(false)} style={{ alignSelf: 'flex-end', paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
              <AppText variant="label" style={{ color: colors.primary }}>Cancel</AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}
