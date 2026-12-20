import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';
import { LegalPage } from '@/features/legal-agreements/legal-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const sections = [
  { title: 'Personal Information', icon: { ios: 'person.text.rectangle', android: 'person', web: 'person' }, detail: 'Information you provide may include your name, phone number, email address, date of birth, residential address and profile photograph.' },
  { title: 'Identity Documents', icon: { ios: 'person.text.rectangle.fill', android: 'badge', web: 'badge' }, detail: 'Identity and onboarding documents you submit, such as Aadhaar and PAN, may be used to verify your identity and eligibility for the driver role.' },
  { title: 'Location and GPS Information', icon: { ios: 'location', android: 'location_on', web: 'location_on' }, detail: 'If you enable location permission, location information may be used for delivery assignment, navigation, trip progress, safety and operational support. You can manage permission through your device settings.' },
  { title: 'Device Information', icon: { ios: 'iphone', android: 'smartphone', web: 'smartphone' }, detail: 'Technical information such as device type, operating system, app version and diagnostic or security logs may be used to maintain service performance and protect accounts.' },
  { title: 'Customer Information', icon: { ios: 'person.2', android: 'groups', web: 'groups' }, detail: 'You may see customer names, delivery addresses, contact details or order instructions needed to complete an assigned delivery. Use this information only for that delivery and do not retain or share it outside authorized work.' },
  { title: 'Data Usage', icon: { ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }, detail: 'Information may be used to manage applications and accounts, verify documents, coordinate deliveries, calculate payouts, provide support, improve service reliability and meet legal obligations.' },
  { title: 'Data Security', icon: { ios: 'lock.shield', android: 'shield_lock', web: 'shield_lock' }, detail: 'Srirangam Logistics uses reasonable safeguards designed to protect information against unauthorized access, loss, misuse or disclosure. No electronic transmission or storage method can be guaranteed completely secure.' },
  { title: 'Information Sharing', icon: { ios: 'person.3', android: 'share', web: 'share' }, detail: 'Information may be shared with authorized Srirangam Logistics personnel and service providers that support onboarding, delivery operations, hosting, payments and customer support, or where disclosure is required by law.' },
  { title: 'User Rights', icon: { ios: 'hand.raised', android: 'privacy_tip', web: 'privacy_tip' }, detail: 'You may request access to or correction of your personal information and raise a privacy concern through the Srirangam Logistics support channel provided in the app or your onboarding materials. Certain records may need to be retained for legal or operational reasons.' },
] as const;

export default function DriverPrivacyPolicyScreen() {
  const router = useRouter();
  const { accepted, setAccepted } = useLegalAgreements();
  const isAccepted = accepted.privacy;

  return <LegalPage title="Privacy Policy" eyebrow="DOCUMENT 4 OF 4" onBack={() => router.back()} footer={<>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: isAccepted }} onPress={() => setAccepted('privacy', !isAccepted)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 23, height: 23, borderRadius: 6, borderWidth: 1.5, borderColor: isAccepted ? colors.brandRed : colors.border, backgroundColor: isAccepted ? colors.brandRed : colors.surface, alignItems: 'center', justifyContent: 'center' }}>{isAccepted ? <AppText style={{ color: colors.white, fontSize: 14, fontWeight: '800' }}>✓</AppText> : null}</View>
      <AppText style={{ flex: 1 }}>I have read and understood the Privacy Policy.</AppText>
    </Pressable>
    <PrimaryButton brand title="Accept Privacy Policy" disabled={!isAccepted} onPress={() => isAccepted && router.back()} />
  </>}>
    <View style={{ padding: spacing.md, borderRadius: 16, backgroundColor: colors.brandRedPale, gap: spacing.xxs }}>
      <AppText variant="subtitle" style={{ color: '#111827' }}>Srirangam Logistics Privacy Policy</AppText>
      <AppText variant="caption" muted>Version 1.0  ·  Last updated 11 December 2026</AppText>
    </View>
    <AppText muted>This policy describes the information that may be handled when you apply for or use Srirangam Logistics services.</AppText>
    {sections.map((section) => <View key={section.title} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.md, borderRadius: 17, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <View style={{ width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandRedPale }}><SymbolView name={section.icon} tintColor={colors.brandRed} size={20} /></View>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <AppText variant="subtitle" style={{ color: '#111827' }}>{section.title}</AppText>
        <AppText variant="caption" muted>{section.detail}</AppText>
      </View>
    </View>)}
    <AppText variant="caption" muted>For privacy questions, contact Srirangam Logistics through the support channel provided in the app or your onboarding materials.</AppText>
  </LegalPage>;
}
