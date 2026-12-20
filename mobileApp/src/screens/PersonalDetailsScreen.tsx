import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { RegistrationPage, useRegistrationScrollToEnd } from '@/features/registration/registration-page';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { TextField } from '@/shared/components/text-field';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const genders = ['Female', 'Male', 'Other'];
const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const today = new Date();
const latestEligibleBirthDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());

type FieldErrors = Partial<Record<'fullName' | 'email' | 'mobile' | 'gender' | 'dateOfBirth' | 'address', string>>;

function parseDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const [, day, month, year] = match;
  const parsed = new Date(Number(year), Number(month) - 1, Number(day));
  return parsed.getFullYear() === Number(year) && parsed.getMonth() === Number(month) - 1 && parsed.getDate() === Number(day) ? parsed : null;
}

function isAtLeast18(date: Date) {
  let age = today.getFullYear() - date.getFullYear();
  const birthdayThisYear = new Date(today.getFullYear(), date.getMonth(), date.getDate());
  if (today < birthdayThisYear) age -= 1;
  return age >= 18;
}

function PersonalDetailsContent() {
  const router = useRouter();
  const scrollToEnd = useRegistrationScrollToEnd();
  const { draft, updateDraft } = useRegistrationDraft();
  const [fullName, setFullName] = useState(draft.fullName);
  const [email, setEmail] = useState(draft.email);
  const [mobile, setMobile] = useState(draft.mobile);
  const [gender, setGender] = useState(draft.gender);
  const [dateOfBirth, setDateOfBirth] = useState(draft.dateOfBirth);
  const [address, setAddress] = useState(draft.address);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [genderVisible, setGenderVisible] = useState(false);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [yearPickerVisible, setYearPickerVisible] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const selected = parseDate(draft.dateOfBirth);
    const initial = selected ?? today;
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });

  const calendarCells = useMemo(() => {
    const offset = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay();
    const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  }, [calendarMonth]);
  const selectedDate = parseDate(dateOfBirth);
  const monthLabel = calendarMonth.toLocaleString('en', { month: 'long', year: 'numeric' });
  const years = useMemo(() => Array.from({ length: today.getFullYear() - 18 - 1899 }, (_, index) => today.getFullYear() - 18 - index), []);
  const nextMonthDisabled = calendarMonth.getFullYear() > latestEligibleBirthDate.getFullYear()
    || (calendarMonth.getFullYear() === latestEligibleBirthDate.getFullYear() && calendarMonth.getMonth() >= latestEligibleBirthDate.getMonth());

  const chooseDate = (day: number) => {
    const chosen = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day);
    if (chosen > latestEligibleBirthDate) {
      setErrors((current) => ({ ...current, dateOfBirth: 'You must be 18 years or older to register.' }));
      return;
    }
    setDateOfBirth(`${String(day).padStart(2, '0')}/${String(calendarMonth.getMonth() + 1).padStart(2, '0')}/${calendarMonth.getFullYear()}`);
    setErrors((current) => ({ ...current, dateOfBirth: undefined }));
    setCalendarVisible(false);
  };

  const next = () => {
    const digits = mobile.replace(/\D/g, '');
    const nextErrors: FieldErrors = {
      fullName: fullName.trim() ? undefined : 'Full name is required.',
      email: !email.trim() ? 'Email is required.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? undefined : 'Enter a valid email address.',
      mobile: digits.length === 10 ? undefined : digits.length === 0 ? 'Mobile number is required.' : 'Enter exactly 10 digits.',
      gender: gender ? undefined : 'Select your gender.',
      dateOfBirth: !dateOfBirth ? 'Date of birth is required.' : !parseDate(dateOfBirth) ? 'Select a valid date of birth.' : !isAtLeast18(parseDate(dateOfBirth)!) ? 'You must be 18 years or older to register.' : undefined,
      address: address.trim() ? undefined : 'Address is required.',
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    updateDraft({ fullName: fullName.trim(), email: email.trim(), mobile: digits, gender, dateOfBirth, address: address.trim() });
    router.push('/(auth)/photo');
  };

  return <>
    <View style={styles.fieldGroup}><TextField icon={{ ios: 'person.fill', android: 'person', web: 'person' }} iconTintColor={colors.orange} labelStyle={styles.loginFieldLabel} containerStyle={styles.loginInputBox} style={styles.loginInput} label="Full name" placeholder="As shown on your ID" autoComplete="name" textContentType="name" value={fullName} onChangeText={(value) => { setFullName(value); setErrors((current) => ({ ...current, fullName: undefined })); }} />
    {errors.fullName ? <AppText style={styles.errorText}>{errors.fullName}</AppText> : null}</View>
    <View style={styles.fieldGroup}><TextField icon={{ ios: 'envelope.fill', android: 'email', web: 'email' }} iconTintColor={colors.orange} labelStyle={styles.loginFieldLabel} containerStyle={styles.loginInputBox} style={styles.loginInput} label="Email" placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" value={email} onChangeText={(value) => { setEmail(value); setErrors((current) => ({ ...current, email: undefined })); }} />
    {errors.email ? <AppText style={styles.errorText}>{errors.email}</AppText> : null}</View>
    <View style={styles.fieldGroup}><TextField icon={{ ios: 'phone.fill', android: 'phone', web: 'phone' }} iconTintColor={colors.orange} labelStyle={styles.loginFieldLabel} containerStyle={styles.loginInputBox} style={styles.loginInput} label="Mobile number" placeholder="Enter your mobile number" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" value={mobile} maxLength={10} onChangeText={(value) => { setMobile(value.replace(/\D/g, '').slice(0, 10)); setErrors((current) => ({ ...current, mobile: undefined })); }} />
    {errors.mobile ? <AppText style={styles.errorText}>{errors.mobile}</AppText> : null}</View>

    <View style={styles.field}>
      <AppText variant="label" style={styles.loginFieldLabel}>Gender</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose gender" accessibilityState={{ expanded: genderVisible }} onPress={() => setGenderVisible(true)} style={styles.selector}>
        <View style={styles.selectorLeading}>
          <SymbolView name={{ ios: 'person.crop.circle', android: 'person_outline', web: 'person_outline' }} tintColor={colors.orange} size={20} />
          <AppText style={{ color: gender ? colors.navy : colors.textMuted, fontSize: 15, fontWeight: '700' }}>{gender || 'Select gender'}</AppText>
        </View>
        <SymbolView name={{ ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }} tintColor={colors.textMuted} size={17} />
      </Pressable>
      {errors.gender ? <AppText style={styles.errorText}>{errors.gender}</AppText> : null}
    </View>

    <View style={styles.field}>
      <AppText variant="label" style={styles.loginFieldLabel}>Date of birth</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose date of birth" onPress={() => { setYearPickerVisible(false); setCalendarVisible(true); }} style={styles.selector}>
        <View style={styles.selectorLeading}>
          <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} tintColor={colors.orange} size={20} />
          <AppText style={{ color: dateOfBirth ? colors.navy : colors.textMuted, fontSize: 15, fontWeight: '700' }}>{dateOfBirth || 'Select date of birth'}</AppText>
        </View>
        <SymbolView name={{ ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }} tintColor={colors.textMuted} size={17} />
      </Pressable>
      <AppText variant="caption" muted>You must be 18 years or older to register.</AppText>
      {errors.dateOfBirth ? <AppText style={styles.errorText}>{errors.dateOfBirth}</AppText> : null}
    </View>

    <View style={styles.fieldGroup}><TextField icon={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} iconTintColor={colors.orange} labelStyle={styles.loginFieldLabel} containerStyle={styles.loginInputBox} style={[styles.loginInput, { minHeight: 92, textAlignVertical: 'top', paddingTop: spacing.md }]} label="Address" placeholder="Enter your residential address" onFocus={scrollToEnd} multiline numberOfLines={3} value={address} onChangeText={(value) => { setAddress(value); setErrors((current) => ({ ...current, address: undefined })); }} />
    {errors.address ? <AppText style={styles.errorText}>{errors.address}</AppText> : null}</View>
    <PrimaryButton title="Next" onPress={next} style={{ backgroundColor: colors.navy }} />

    <Modal transparent visible={genderVisible} animationType="fade" onRequestClose={() => setGenderVisible(false)}>
      <View style={styles.modalRoot}>
        <Pressable accessibilityLabel="Close gender options" onPress={() => setGenderVisible(false)} style={StyleSheet.absoluteFill} />
        <View style={styles.modalCard}>
          <AppText variant="subtitle" style={{ color: colors.navy }}>Select gender</AppText>
          {genders.map((option) => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: gender === option }} onPress={() => { setGender(option); setGenderVisible(false); setErrors((current) => ({ ...current, gender: undefined })); }} style={[styles.genderOption, gender === option && styles.genderOptionSelected]}><AppText variant="label" style={{ color: gender === option ? colors.navy : colors.text }}>{option}</AppText></Pressable>)}
        </View>
      </View>
    </Modal>

    <Modal transparent visible={calendarVisible} animationType="fade" onRequestClose={() => { setCalendarVisible(false); setYearPickerVisible(false); }}>
      <View style={styles.modalRoot}>
        <Pressable accessibilityLabel="Close calendar" onPress={() => { setCalendarVisible(false); setYearPickerVisible(false); }} style={StyleSheet.absoluteFill} />
        <View style={styles.calendarCard}>
          <View style={styles.calendarHeading}>
            <View style={styles.calendarHeadingIcon}><SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} tintColor={colors.orange} size={20} /></View>
            <View style={{ gap: 2 }}>
              <AppText variant="subtitle" style={{ color: colors.navy }}>Date of birth</AppText>
              <AppText variant="caption" muted>Select your date of birth</AppText>
            </View>
          </View>
          <View style={styles.monthBar}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={styles.monthButton}><SymbolView name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }} tintColor={colors.navy} size={17} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Choose year" onPress={() => setYearPickerVisible((visible) => !visible)} style={styles.monthYearButton}><AppText variant="label" style={{ color: colors.navy }}>{monthLabel}</AppText><SymbolView name={{ ios: yearPickerVisible ? 'chevron.up' : 'chevron.down', android: yearPickerVisible ? 'expand_less' : 'expand_more', web: yearPickerVisible ? 'expand_less' : 'expand_more' }} tintColor={colors.orange} size={17} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Next month" disabled={nextMonthDisabled} onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={[styles.monthButton, nextMonthDisabled && styles.monthButtonDisabled]}><SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.navy} size={17} /></Pressable>
          </View>
          <View style={[styles.calendarGrid, yearPickerVisible && { display: 'none' }]}>
            {weekdays.map((day) => <View key={day} style={styles.dayCell}><AppText variant="caption" muted>{day}</AppText></View>)}
            {calendarCells.map((day, index) => {
              const selected = day !== null && selectedDate?.getFullYear() === calendarMonth.getFullYear() && selectedDate?.getMonth() === calendarMonth.getMonth() && selectedDate?.getDate() === day;
              const underAge = day !== null && new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day) > latestEligibleBirthDate;
              return <Pressable key={`${calendarMonth.getFullYear()}-${calendarMonth.getMonth()}-${index}`} disabled={day === null || underAge} onPress={() => day !== null && chooseDate(day)} style={[styles.dayCell, selected && styles.selectedDay, underAge && styles.disabledDay]}>{day !== null ? <AppText style={{ color: selected ? colors.white : underAge ? colors.border : colors.text, fontWeight: selected ? '700' : '400' }}>{day}</AppText> : null}</Pressable>;
            })}
          </View>
          {yearPickerVisible ? (
            <ScrollView style={styles.yearList} contentContainerStyle={styles.yearGrid}>
              {years.map((year) => (
                <Pressable key={year} accessibilityRole="button" accessibilityState={{ selected: calendarMonth.getFullYear() === year }} onPress={() => { setCalendarMonth((month) => new Date(year, month.getMonth(), 1)); setYearPickerVisible(false); }} style={[styles.yearButton, calendarMonth.getFullYear() === year && styles.yearButtonSelected]}>
                  <AppText variant="label" style={{ color: calendarMonth.getFullYear() === year ? colors.white : colors.text }}>{year}</AppText>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <PrimaryButton secondary title="Cancel" onPress={() => setCalendarVisible(false)} style={{ borderColor: colors.blue }} labelStyle={{ color: colors.navy }} />
        </View>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  fieldGroup: { gap: spacing.xs },
  loginFieldLabel: { color: colors.navy, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  loginInputBox: { minHeight: 58, borderRadius: 12, borderColor: '#C9C9CD', paddingHorizontal: 14 },
  loginInput: { minHeight: 58, color: colors.navy, fontSize: 15, fontWeight: '700' },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '600' },
  selector: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: '#C9C9CD', backgroundColor: colors.surface },
  selectorLeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  modalRoot: { flex: 1, backgroundColor: 'rgba(15,20,10,0.52)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  modalCard: { width: '100%', maxWidth: 420, padding: spacing.lg, borderRadius: 20, backgroundColor: colors.surface, gap: spacing.sm },
  genderOption: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  genderOptionSelected: { borderColor: colors.orange, backgroundColor: colors.yellow },
  calendarCard: { width: '100%', maxWidth: 420, padding: spacing.lg, borderRadius: 24, borderWidth: 1, borderColor: colors.bluePale, backgroundColor: colors.surface, gap: spacing.md, elevation: 8 },
  calendarHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  calendarHeadingIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.bluePale },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthYearButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 12, backgroundColor: colors.bluePale },
  yearList: { maxHeight: 300 },
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.xs },
  yearButton: { width: '23%', minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bluePale },
  yearButtonSelected: { backgroundColor: colors.orange },
  monthButton: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bluePale },
  monthButtonDisabled: { opacity: 0.4 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  selectedDay: { backgroundColor: colors.orange },
  disabledDay: { opacity: 0.5 },
});

export default function PersonalDetailsScreen() {
  const router = useRouter();
  return <RegistrationPage step={3} title="Personal details" contentGap={spacing.sm} accentColor={colors.navy} card={false} onBack={() => router.back()}><PersonalDetailsContent /></RegistrationPage>;
}

