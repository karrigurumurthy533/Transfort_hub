import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';
import { LegalBullet, LegalPage, LegalSection } from '@/features/legal-agreements/legal-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const incentives = [
  ['801–999 orders', '₹10'],
  ['1,000–1,199 orders', '₹13'],
  ['1,200–1,499 orders', '₹18'],
  ['1,500+ orders', '₹24'],
];

export default function EmploymentAgreementScreen() {
  const router = useRouter();
  const { accepted, setAccepted } = useLegalAgreements();
  const isAccepted = accepted.employment;

  return <LegalPage title="Employment Agreement" eyebrow="DOCUMENT 2 OF 4" onBack={() => router.back()} footer={<>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: isAccepted }} onPress={() => setAccepted('employment', !isAccepted)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 23, height: 23, borderRadius: 6, borderWidth: 1.5, borderColor: isAccepted ? colors.orange : colors.border, backgroundColor: isAccepted ? colors.orange : colors.surface, alignItems: 'center', justifyContent: 'center' }}>{isAccepted ? <AppText style={{ color: colors.white, fontSize: 14, fontWeight: '800' }}>✓</AppText> : null}</View>
      <AppText style={{ flex: 1 }}>I have read and understood the Employment Agreement.</AppText>
    </Pressable>
    <PrimaryButton brand title="Accept Agreement" disabled={!isAccepted} onPress={() => isAccepted && router.back()} style={{ backgroundColor: colors.navy }} />
  </>}>
    <View style={{ padding: spacing.md, borderRadius: 16, backgroundColor: colors.bluePale, borderWidth: 1, borderColor: '#D5E0F0', gap: spacing.xxs }}>
      <AppText variant="subtitle" style={{ color: colors.navy }}>Srirangam Logistics Employment Agreement</AppText>
      <AppText variant="caption" muted>Version 1.0  ·  Last updated 11 December 2026</AppText>
      <AppText variant="caption" muted>Review the final written offer and completed agreement before accepting.</AppText>
    </View>

    <LegalSection title="1. Employment Details">
      <LegalBullet>Role: Driver / Driver-cum-Delivery Executive.</LegalBullet>
      <LegalBullet>Engagement: Contractual engagement.</LegalBullet>
      <LegalBullet>Work location: Hyderabad.</LegalBullet>
    </LegalSection>

    <LegalSection title="2. Salary & Allowances">
      <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 13, overflow: 'hidden' }}>
        {[
          ['Daily salary', '₹600'],
          ['Monthly remuneration', '₹18,000'],
          ['Food allowance', '₹200 per eligible working day'],
          ['Monthly food allowance', '₹6,000'],
        ].map(([label, amount], index, rows) => <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, backgroundColor: index % 2 ? colors.surface : colors.white, borderBottomWidth: index === rows.length - 1 ? 0 : 1, borderBottomColor: colors.border }}>
          <AppText variant="caption" muted style={{ flex: 1 }}>{label}</AppText>
          <AppText variant="label" style={{ maxWidth: '58%', textAlign: 'right', color: colors.navy }}>{amount}</AppText>
        </View>)}
      </View>
      <AppText variant="caption" muted>The written offer must confirm allowance eligibility, attendance basis, applicable deductions and payment dates.</AppText>
    </LegalSection>

    <LegalSection title="3. Working Hours">
      <LegalBullet>Scheduled hours shown: 6:00 AM–6:00 PM.</LegalBullet>
      <LegalBullet>Break duration and scheduling are not specified in the supplied terms and must be confirmed in the written agreement or shift roster.</LegalBullet>
    </LegalSection>

    <LegalSection title="4. Delivery Targets">
      <LegalBullet>Target: approximately 30 completed orders per working day.</LegalBullet>
      <AppText variant="caption" muted>Order allocation, calculation of completed orders and any target adjustments should be confirmed in the written agreement.</AppText>
    </LegalSection>

    <LegalSection title="5. Monthly Incentives">
      <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 13, overflow: 'hidden' }}>
        {incentives.map(([range, amount], index) => <View key={range} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, backgroundColor: index % 2 ? colors.surface : colors.white, borderBottomWidth: index === incentives.length - 1 ? 0 : 1, borderBottomColor: colors.border }}>
          <AppText variant="caption" muted>{range}</AppText>
          <AppText variant="label" style={{ color: colors.navy }}>{amount}</AppText>
        </View>)}
      </View>
      <AppText variant="caption" muted>The supplied terms do not specify whether these amounts are per order, tier totals or another rate, or how eligibility and payment are calculated. Confirm the basis in the completed written agreement before acceptance.</AppText>
    </LegalSection>

    <LegalSection title="6. Vehicle Responsibilities">
      <AppText muted>Vehicle ownership or provision, fuel, maintenance, permits, insurance, repairs and related responsibility must be stated in the individual written agreement. No additional vehicle obligation is set by this summary.</AppText>
    </LegalSection>

    <LegalSection title="7. Leave and Holidays">
      <AppText muted>Leave entitlements, holidays, request and approval procedures are not specified in the supplied terms. They must be confirmed in the written agreement and will be subject to applicable law.</AppText>
    </LegalSection>

    <LegalSection title="8. Insurance and Statutory Benefits">
      <AppText muted>Any insurance coverage and statutory benefits depend on eligibility and applicable law. The applicable schemes, coverage and contributions must be confirmed in the written agreement and payroll information.</AppText>
    </LegalSection>

    <LegalSection title="9. Confidentiality and Data Protection">
      <LegalBullet>Use customer and company information only for authorized work and protect it from unauthorized access or disclosure.</LegalBullet>
      <LegalBullet>Detailed confidentiality and data-handling obligations should be stated in the completed agreement and applicable policies.</LegalBullet>
    </LegalSection>

    <LegalSection title="10. Resignation and Termination">
      <AppText muted>Notice periods, resignation steps and termination conditions are not specified in the supplied terms. They must be set out in the completed written agreement and comply with applicable law.</AppText>
    </LegalSection>

    <LegalSection title="11. Dispute Resolution">
      <AppText muted>The applicable process, venue and contact for resolving disputes are not specified in the supplied terms. These details must be confirmed in the completed written agreement and remain subject to applicable law.</AppText>
    </LegalSection>
  </LegalPage>;
}
