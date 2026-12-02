import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { TextField } from '@/shared/components/text-field';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function DriverBankDetailsScreen() {
  const { draft, updateDraft } = useRegistrationDraft();
  const [accountHolder, setAccountHolder] = useState(draft.accountHolder || draft.fullName);
  const [accountNumber, setAccountNumber] = useState(draft.accountNumber);
  const [ifsc, setIfsc] = useState(draft.ifsc);
  const [bankName, setBankName] = useState(draft.bankName);
  const [branch, setBranch] = useState(draft.branch);

  const save = () => {
    updateDraft({
      accountHolder: accountHolder.trim(),
      accountNumber: accountNumber.trim(),
      ifsc: ifsc.trim().toUpperCase(),
      bankName: bankName.trim(),
      branch: branch.trim(),
    });
    Alert.alert('Bank details saved', 'Your changes are saved on this device.');
  };

  return (
    <AppScreen
      backgroundColor={colors.primaryDark}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' }}
        >
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>PAYOUT SETTINGS</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Bank & Payout Details</AppText>
        </View>
        <SymbolView name={{ ios: 'building.columns.fill', android: 'account_balance', web: 'account_balance' }} tintColor={colors.gold} size={25} />
      </View>

      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <AppText variant="caption" muted>Update the account used for your driver payouts.</AppText>
        <View style={{ gap: spacing.md, padding: spacing.md, borderRadius: 20, borderWidth: 1, borderColor: colors.goldSoft, backgroundColor: colors.surface }}>
          <TextField label="Account holder name" placeholder="Name on bank account" autoComplete="name" value={accountHolder} onChangeText={setAccountHolder} />
          <TextField label="Account number" placeholder="Enter account number" keyboardType="number-pad" value={accountNumber} onChangeText={setAccountNumber} />
          <TextField label="IFSC code" placeholder="Enter IFSC code" autoCapitalize="characters" value={ifsc} onChangeText={(value) => setIfsc(value.toUpperCase())} />
          <TextField label="Bank name" placeholder="Enter bank name" value={bankName} onChangeText={setBankName} />
          <TextField label="Branch" placeholder="Enter branch name (optional)" value={branch} onChangeText={setBranch} />
        </View>
        <AppText variant="caption" muted>Changes are stored locally in this preview and are not sent to a server.</AppText>
        <Pressable
          accessibilityRole="button"
          onPress={save}
          style={({ pressed }) => ({
            minHeight: 54,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            borderRadius: 16,
            backgroundColor: pressed ? colors.primaryDark : colors.primary,
          })}
        >
          <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.white} size={19} />
          <AppText variant="label" style={{ color: colors.white }}>Save bank details</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
