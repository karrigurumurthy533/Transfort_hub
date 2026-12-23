import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { RegistrationPage } from '@/features/registration/registration-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { useRegistrationDraft } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const topics = [
  {
    title: 'Information we collect',
    body: 'When you apply or use the driver service, we collect the details you provide, including your name, contact information, date of birth, address, profile photograph, identity and driving documents, and bank and payout details. Where relevant, we may also process UAN, EPF or ESI information.',
  },
  {
    title: 'Location, camera and voice features',
    body: 'With your permission, the app may use your location to support delivery assignment, navigation, trip progress and safety. You may choose a profile photo or documents using your camera or photo library. If you record a voice note for support, the recording is used to understand and respond to your request.',
  },
  {
    title: 'How we use your information',
    body: 'We use your information to review and manage your driver application and account, verify identity and documents, coordinate deliveries and related services, calculate and process payouts, provide support, maintain safety and security, and meet legal, tax, payroll and statutory obligations.',
  },
  {
    title: 'When information is shared',
    body: 'We share information with authorized Srirangam Logistics personnel and service providers who support onboarding, identity verification, payments, hosting, communications, delivery operations and customer support. We may also share information where required by law or needed to protect the rights, safety and security of drivers, customers or Srirangam Logistics. We do not authorize service providers to use your information for unrelated purposes.',
  },
  {
    title: 'Security and retention',
    body: 'We use reasonable administrative, technical and physical safeguards designed to protect your information from unauthorized access, loss, misuse or disclosure. We retain information for as long as needed to provide the service, meet legal and business record-keeping requirements, resolve disputes and enforce our agreements. When it is no longer needed, we delete or de-identify it as appropriate.',
  },
  {
    title: 'Your choices and privacy requests',
    body: 'You can manage app permissions such as location, camera and photo access in your device settings. You may request access to or correction of your personal information, or raise a privacy concern, through the Srirangam Logistics support channel provided in the app or your onboarding materials. We may need to retain certain records where required by law.',
  },
];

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

  return <RegistrationPage step={2} title="Privacy Policy" footer={<PrimaryButton brand title="Agree" onPress={agree} />}>
    <View style={{ gap: spacing.md, paddingVertical: spacing.sm }}>
      <AppText variant="eyebrow" style={{ color: colors.brandRed }}>YOUR INFORMATION</AppText>
      <AppText muted>This policy explains how Srirangam Logistics handles information when you apply for or use the driver service.</AppText>
      {topics.map(({ title, body }) => <View key={title} style={{ gap: spacing.xs }}>
        <AppText variant="subtitle" style={{ color: '#111827' }}>{title}</AppText>
        <AppText muted>{body}</AppText>
      </View>)}
      <View style={{ gap: spacing.xs, padding: spacing.md, borderRadius: 14, backgroundColor: colors.brandRedPale }}>
        <AppText variant="subtitle" style={{ color: '#111827' }}>Contact and updates</AppText>
        <AppText variant="caption" muted>For questions or privacy requests, contact Srirangam Logistics through the support channel provided in the app or your onboarding materials. We may update this policy when our services or legal requirements change. The latest version will be made available in the app.</AppText>
      </View>
    </View>
  </RegistrationPage>;
}
