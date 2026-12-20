import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { RegistrationPage, useRegistrationScrollToEnd } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { TextField } from '@/shared/components/text-field';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { normalizeIfscInput, validateIfsc } from '@/features/registration/ifsc-validation';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type BankFieldErrors = Partial<Record<'accountHolder' | 'accountNumber' | 'ifsc' | 'bankName', string>>;

function BankDetailsForm() {
  const router = useRouter();
  const scrollToEnd = useRegistrationScrollToEnd();
  const { draft, updateDraft } = useRegistrationDraft();
  const [accountHolder, setAccountHolder] = useState(draft.accountHolder || draft.fullName);
  const [accountNumber, setAccountNumber] = useState(draft.accountNumber);
  const [ifsc, setIfsc] = useState(draft.ifsc);
  const [bankName, setBankName] = useState(draft.bankName);
  const [branch, setBranch] = useState(draft.branch);
  const [errors, setErrors] = useState<BankFieldErrors>({});

  const register = () => {
    const nextErrors: BankFieldErrors = {
      accountHolder: accountHolder.trim() ? undefined : 'Account holder name is required.',
      accountNumber: accountNumber.trim() ? undefined : 'Account number is required.',
      ifsc: validateIfsc(ifsc) ?? undefined,
      bankName: bankName.trim() ? undefined : 'Bank name is required.',
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    updateDraft({ accountHolder: accountHolder.trim(), accountNumber: accountNumber.trim(), ifsc: ifsc.trim().toUpperCase(), bankName: bankName.trim(), branch: branch.trim() });
    router.push('/(auth)/legal-confirmation');
  };

  return <>
    <View style={styles.fieldGroup}><TextField icon={{ ios: 'person.fill', android: 'person', web: 'person' }} iconTintColor={colors.orange} labelStyle={styles.fieldLabel} containerStyle={styles.inputBox} style={styles.input} label="Account holder name *" placeholder="Name on bank account" autoComplete="name" value={accountHolder} onChangeText={(value) => { setAccountHolder(value); setErrors((current) => ({ ...current, accountHolder: undefined })); }} />{errors.accountHolder ? <AppText style={styles.errorText}>{errors.accountHolder}</AppText> : null}</View>
    <View style={styles.fieldGroup}><TextField icon={{ ios: 'creditcard.fill', android: 'credit_card', web: 'credit_card' }} iconTintColor={colors.orange} labelStyle={styles.fieldLabel} containerStyle={styles.inputBox} style={styles.input} label="Account number *" placeholder="Enter account number" keyboardType="number-pad" value={accountNumber} onChangeText={(value) => { setAccountNumber(value); setErrors((current) => ({ ...current, accountNumber: undefined })); }} />{errors.accountNumber ? <AppText style={styles.errorText}>{errors.accountNumber}</AppText> : null}</View>
    <View style={styles.fieldGroup}><TextField icon={{ ios: 'barcode.viewfinder', android: 'qr_code_2', web: 'qr_code_2' }} iconTintColor={colors.orange} labelStyle={styles.fieldLabel} containerStyle={styles.inputBox} style={styles.input} label="IFSC code *" placeholder="e.g. SBIN0001234" autoCapitalize="characters" autoCorrect={false} maxLength={11} value={ifsc} onChangeText={(value) => { setIfsc(normalizeIfscInput(value)); setErrors((current) => ({ ...current, ifsc: undefined })); }} />{errors.ifsc ? <AppText style={styles.errorText}>{errors.ifsc}</AppText> : <AppText variant="caption" muted>Exactly 11 characters: 4 bank letters, 0 in position 5, then 6 letters or numbers.</AppText>}</View>
    <View style={styles.fieldGroup}><TextField icon={{ ios: 'building.columns.fill', android: 'account_balance', web: 'account_balance' }} iconTintColor={colors.orange} labelStyle={styles.fieldLabel} containerStyle={styles.inputBox} style={styles.input} label="Bank name *" placeholder="Enter bank name" value={bankName} onChangeText={(value) => { setBankName(value); setErrors((current) => ({ ...current, bankName: undefined })); }} />{errors.bankName ? <AppText style={styles.errorText}>{errors.bankName}</AppText> : null}</View>
    <TextField icon={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }} iconTintColor={colors.orange} labelStyle={styles.fieldLabel} containerStyle={styles.inputBox} style={styles.input} label="Branch (optional)" placeholder="Enter branch name" onFocus={scrollToEnd} value={branch} onChangeText={setBranch} />
    <AppText variant="caption" muted>Bank details are submitted with your driver registration for payout setup.</AppText>
    <PrimaryButton title="Register" onPress={register} style={{ backgroundColor: colors.navy }} />
  </>;
}

export default function BankDetailsScreen() {
  const router = useRouter();
  return <RegistrationPage step={6} title="Bank details" contentGap={spacing.sm} accentColor={colors.navy} card={false} onBack={() => router.back()}><BankDetailsForm /></RegistrationPage>;
}

const styles = {
  fieldGroup: { gap: spacing.xs },
  fieldLabel: { color: colors.navy, fontSize: 15, lineHeight: 20, fontWeight: '600' as const },
  inputBox: { minHeight: 58, borderRadius: 12, borderColor: '#C9C9CD', paddingHorizontal: 14 },
  input: { minHeight: 58, color: colors.navy, fontSize: 15, fontWeight: '700' as const },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '600' as const },
};

