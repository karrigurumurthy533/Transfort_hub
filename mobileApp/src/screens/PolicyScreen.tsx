import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { RegistrationPage } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function PolicyScreen() {
  const router = useRouter();
  const { draft } = useRegistrationDraft();
  const agree = () => {
    if (!draft.termsAccepted) {
      router.replace('/(auth)/terms');
      return;
    }
    router.push('/(auth)/personal-details');
  };

  return <RegistrationPage step={2} title="Privacy Policy" footer={<PrimaryButton title="Agree" onPress={agree} />}>
    <View style={{ gap: spacing.md, paddingVertical: spacing.xl }}>
      <AppText variant="eyebrow" style={{ color: colors.primary }}>YOUR INFORMATION</AppText>
      <AppText muted>Here is how registration information is intended to be used.</AppText>
      <AppText variant="subtitle">Information in your application</AppText>
      <AppText muted>Profile details, your photo, identity and vehicle documents, and bank information are collected for driver application review and account setup.</AppText>
      <AppText muted>Only provide information that belongs to you and is needed to review your driver application.</AppText>
      <AppText variant="caption" muted>Local preview: information and selected files stay on this device and are not uploaded or stored by a server.</AppText>
    </View>
  </RegistrationPage>;
}



