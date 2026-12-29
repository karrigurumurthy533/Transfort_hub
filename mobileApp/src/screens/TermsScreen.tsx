import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';
import { LegalBullet, LegalPage, LegalSection } from '@/features/legal-agreements/legal-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const sections = [
  { title: '1. About these terms', points: ['These terms explain the basic rules for applying to and using the Srirangam Logistics service.', 'Your specific role, remuneration and employment conditions are set out separately in the Employment Agreement and any written offer issued to you.'] },
  { title: '2. Eligibility and information', points: ['You must meet the role requirements communicated during onboarding and provide complete, accurate and current information.', 'Tell Srirangam Logistics promptly if your contact details, driving eligibility or other information relevant to your account changes.'] },
  { title: '3. Account security', points: ['Use your account personally and keep your sign-in credentials and verification codes confidential.', 'Notify Srirangam Logistics if you suspect that your account or device has been accessed without permission.'] },
  { title: '4. Professional conduct', points: ['Follow applicable traffic and safety laws, the Driver Policies, and reasonable instructions related to assigned work.', 'Treat customers, colleagues and members of the public respectfully. Do not misuse customer, company or account information.'] },
  { title: '5. Pay and benefits', points: ['Pay, allowances, incentives, deductions, leave and benefits are governed by your written Employment Agreement, applicable policies and law.', 'Any salary examples shown during onboarding are illustrative unless expressly confirmed in your individual written offer.'] },
  { title: '6. Documents and verification', points: ['Documents submitted during onboarding may be reviewed to verify identity and role eligibility.', 'Keep originals available when requested through an approved Srirangam Logistics process. Do not submit false, altered or unauthorized documents.'] },
  { title: '7. Account access and concerns', points: ['Raise account, safety or payment concerns through the Srirangam Logistics support channel provided in the app or your onboarding materials.', 'Access to the service may be restricted where needed to investigate a safety, security or compliance concern, in accordance with applicable law and your written agreement.'] },
  { title: '8. Updates and applicable terms', points: ['Srirangam Logistics may update these terms when the service or applicable requirements change. Updated terms will be made available for review.', 'If these terms conflict with a signed employment document or applicable law, the signed document or law will govern that subject.'] },
];

export default function TermsScreen() {
  const router = useRouter();
  const { accepted, setAccepted } = useLegalAgreements();
  const isAccepted = accepted.terms;
  const agree = () => {
    if (!isAccepted) return;
    router.back();
  };

  return <LegalPage title="Terms & Conditions" eyebrow="DOCUMENT 1 OF 4" onBack={() => router.back()} footer={<>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: isAccepted }} onPress={() => setAccepted('terms', !isAccepted)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 23, height: 23, borderRadius: 6, borderWidth: 1.5, borderColor: isAccepted ? colors.orange : colors.border, backgroundColor: isAccepted ? colors.orange : colors.surface, alignItems: 'center', justifyContent: 'center' }}>{isAccepted ? <AppText style={{ color: colors.white, fontSize: 14, fontWeight: '800' }}>✓</AppText> : null}</View>
      <AppText style={{ flex: 1 }}>I have read and agree to the Terms & Conditions.</AppText>
    </Pressable>
    <PrimaryButton brand title="I Agree & Continue" disabled={!isAccepted} onPress={agree} style={{ backgroundColor: colors.navy }} />
  </>}>
    <View style={{ padding: spacing.md, borderRadius: 16, backgroundColor: colors.bluePale, borderWidth: 1, borderColor: '#D5E0F0', gap: spacing.xxs }}>
      <AppText variant="subtitle" style={{ color: colors.navy }}>Srirangam Logistics Terms & Conditions</AppText>
      <AppText variant="caption" muted>Version 1.0  ·  Last updated 11 December 2026</AppText>
    </View>
    <AppText muted>Please read these terms carefully. By accepting, you confirm that you understand the rules for applying to and using the Srirangam Logistics service.</AppText>
    {sections.map((section) => <LegalSection key={section.title} title={section.title}>{section.points.map((point) => <LegalBullet key={point}>{point}</LegalBullet>)}</LegalSection>)}
  </LegalPage>;
}
