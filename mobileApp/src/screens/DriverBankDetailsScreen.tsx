import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { TextField } from '@/shared/components/text-field';
import { getDriverProfile, saveDriverBankDetails } from '@/features/driver-profile/driver-profile-api';
import { normalizeIfscInput, validateIfsc } from '@/features/registration/ifsc-validation';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type BankForm = { accountHolder: string; accountNumber: string; ifsc: string; bankName: string; branch: string };

export default function DriverBankDetailsScreen() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['driver-profile'], queryFn: getDriverProfile });
  const bank = profile.data?.bank_details;
  const [editedForm, setEditedForm] = useState<BankForm | null>(null);
  const [ifscError, setIfscError] = useState('');
  const [saveError, setSaveError] = useState('');
  const form = editedForm ?? {
    accountHolder: bank?.account_holder_name || profile.data?.user.full_name || '',
    accountNumber: bank?.account_number || '',
    ifsc: bank?.ifsc_code || '',
    bankName: bank?.bank_name || '',
    branch: bank?.branch_name || '',
  };
  const updateField = (field: keyof BankForm, value: string) => setEditedForm({ ...form, [field]: value });

  const saveMutation = useMutation({
    mutationFn: saveDriverBankDetails,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['driver-profile'] });
      Alert.alert('Bank details saved', 'Your payout details have been updated.');
    },
    onError: (error) => setSaveError(error instanceof Error ? error.message : 'Could not save bank details.'),
  });

  const save = () => {
    const normalizedIfsc = form.ifsc.trim().toUpperCase();
    const validationError = validateIfsc(normalizedIfsc);
    if (validationError) {
      setIfscError(validationError);
      return;
    }
    if (!form.accountHolder.trim() || !form.accountNumber.trim() || !form.bankName.trim()) {
      setSaveError('Account holder, account number, and bank name are required.');
      return;
    }
    setSaveError('');
    saveMutation.mutate({
      account_holder_name: form.accountHolder.trim(),
      account_number: form.accountNumber.trim(),
      ifsc_code: normalizedIfsc,
      bank_name: form.bankName.trim(),
      branch_name: form.branch.trim(),
    });
  };

  return (
    <AppScreen
      backgroundColor={colors.white}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, backgroundColor: colors.white }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F6F9', borderWidth: 1, borderColor: '#ECEEF3' }}
        >
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.text} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.brandRedDark }}>PAYOUT SETTINGS</AppText>
          <AppText variant="title" style={{ color: '#1E2330', fontSize: 22 }}>Bank & Payout Details</AppText>
        </View>
        <SymbolView name={{ ios: 'building.columns.fill', android: 'account_balance', web: 'account_balance' }} tintColor={colors.brandRed} size={25} />
      </View>

      <View style={{ flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.white, gap: spacing.md }}>
        <AppText variant="caption" muted>Update the account used for your driver payouts.</AppText>
        {profile.isLoading ? <AppText variant="caption" muted>Loading bank details…</AppText> : null}
        {profile.isError ? <View style={{ gap: spacing.xs }}><AppText style={{ color: colors.danger }}>{profile.error instanceof Error ? profile.error.message : 'Could not load bank details.'}</AppText><Pressable accessibilityRole="button" onPress={() => void profile.refetch()}><AppText variant="label" style={{ color: colors.brandRed }}>Retry</AppText></Pressable></View> : null}
        <View style={{ gap: spacing.md, padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: '#ECEEF3', backgroundColor: colors.white, elevation: 1 }}>
          <TextField label="Account holder name" placeholder="Name on bank account" autoComplete="name" value={form.accountHolder} onChangeText={(value) => updateField('accountHolder', value)} />
          <TextField label="Account number" placeholder="Enter account number" keyboardType="number-pad" value={form.accountNumber} onChangeText={(value) => updateField('accountNumber', value)} />
          <TextField label="IFSC code *" placeholder="e.g. SBIN0001234" autoCapitalize="characters" autoCorrect={false} maxLength={11} value={form.ifsc} onChangeText={(value) => { updateField('ifsc', normalizeIfscInput(value)); setIfscError(''); }} />
          {ifscError ? <AppText variant="caption" style={{ color: colors.danger }}>{ifscError}</AppText> : <AppText variant="caption" muted>11 characters: first 4 letters, 0 in position 5, followed by 6 letters or numbers.</AppText>}
          <TextField label="Bank name" placeholder="Enter bank name" value={form.bankName} onChangeText={(value) => updateField('bankName', value)} />
          <TextField label="Branch" placeholder="Enter branch name (optional)" value={form.branch} onChangeText={(value) => updateField('branch', value)} />
        </View>
        {saveError ? <AppText accessibilityRole="alert" style={{ color: colors.danger }}>{saveError}</AppText> : null}
        <Pressable
          accessibilityRole="button"
          disabled={profile.isLoading || profile.isError || saveMutation.isPending}
          onPress={save}
          style={({ pressed }) => ({
            minHeight: 54,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            borderRadius: 16,
            backgroundColor: pressed ? colors.brandRedDark : colors.brandRed,
          })}
        >
          <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.white} size={19} />
          <AppText variant="label" style={{ color: colors.white }}>{saveMutation.isPending ? 'Saving…' : 'Save bank details'}</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
