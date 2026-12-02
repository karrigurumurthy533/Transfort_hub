import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { RegistrationPage } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function TermsScreen() {
  const router = useRouter();
  const { draft, updateDraft } = useRegistrationDraft();
  const [accepted, setAccepted] = useState(draft.termsAccepted);
  const next = () => {
    updateDraft({ termsAccepted: true });
    router.push('/(auth)/policy');
  };
  return <RegistrationPage step={1} title="Terms & Conditions">
      <AppText muted>Provide accurate information and documents so your driver application can be reviewed.</AppText>
      <AppText muted>Keep your sign-in details private and use the account only for your own driver activity.</AppText>
      <AppText muted>Registration is complete only after the required profile, vehicle and bank details have been submitted for review.</AppText>
      <AppText variant="caption" muted>This app preview does not submit your information to a TransportHub server.</AppText>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: accepted }} onPress={() => setAccepted((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm }}>
      <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: accepted ? colors.primary : colors.border, backgroundColor: accepted ? colors.primary : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
        {accepted ? <AppText style={{ color: colors.white, fontWeight: '800' }}>?</AppText> : null}
      </View>
      <AppText style={{ flex: 1 }}>I have read and accept the Terms & Conditions.</AppText>
    </Pressable>
    <PrimaryButton title="Next" disabled={!accepted} onPress={next} />
  </RegistrationPage>;
}



