import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';
import { LegalPage } from '@/features/legal-agreements/legal-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const policies = [
  { id: 'road', title: 'Road Safety Policy', description: 'Make every trip safe for you and the people around you.', detail: 'Obey traffic signals and road laws, use required protective equipment, and never use a handheld phone while driving. Do not drive when unsafe to do so.' , icon: { ios: 'steeringwheel', android: 'traffic', web: 'traffic' } },
  { id: 'vehicle', title: 'Vehicle Maintenance Policy', description: 'Keep the assigned vehicle safe and roadworthy.', detail: 'Check that the vehicle is in safe operating condition before a trip. Report faults, damage or maintenance concerns promptly and follow the responsibilities in your written agreement.', icon: { ios: 'wrench.and.screwdriver', android: 'build', web: 'build' } },
  { id: 'attendance', title: 'Attendance Policy', description: 'Keep attendance and shift communication accurate.', detail: 'Follow the shift schedule provided to you and use the designated process to report delays, absence or a need to leave a shift.', icon: { ios: 'calendar', android: 'event_available', web: 'event_available' } },
  { id: 'delivery', title: 'Delivery Performance Policy', description: 'Complete assigned orders carefully and on time.', detail: 'Follow delivery instructions, update order progress accurately and contact support when an issue prevents a safe or successful delivery.', icon: { ios: 'shippingbox', android: 'local_shipping', web: 'local_shipping' } },
  { id: 'customer', title: 'Customer Behaviour Policy', description: 'Treat customers and the public with respect.', detail: 'Communicate politely, protect customer privacy and do not engage in harassment, discrimination, threats or abusive conduct.', icon: { ios: 'person.2', android: 'groups', web: 'groups' } },
  { id: 'cash', title: 'Cash Handling Policy', description: 'Handle collections and receipts accurately.', detail: 'Record cash transactions using the designated process, keep funds secure and report discrepancies promptly. Follow the collection and reconciliation instructions provided for each assignment.', icon: { ios: 'indianrupeesign.circle', android: 'payments', web: 'payments' } },
  { id: 'accident', title: 'Accident Reporting Policy', description: 'Report accidents and safety incidents promptly.', detail: 'Prioritize immediate safety, contact emergency services when needed and notify Srirangam Logistics through the designated support channel as soon as it is safe. Provide accurate incident details.', icon: { ios: 'cross.case', android: 'emergency', web: 'emergency' } },
  { id: 'property', title: 'Company Property Policy', description: 'Use company property only for authorized work.', detail: 'Take reasonable care of equipment, access credentials and materials issued for work. Report loss or damage and return property when requested or when your engagement ends.', icon: { ios: 'shippingbox.and.arrow.backward', android: 'inventory_2', web: 'inventory_2' } },
] as const;

export default function DriverPoliciesScreen() {
  const router = useRouter();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { accepted, setAccepted } = useLegalAgreements();
  const isAccepted = accepted.policies;

  return <LegalPage title="Driver Policies" eyebrow="DOCUMENT 3 OF 4" onBack={() => router.back()} footer={<>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: isAccepted }} onPress={() => setAccepted('policies', !isAccepted)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 23, height: 23, borderRadius: 6, borderWidth: 1.5, borderColor: isAccepted ? colors.orange : colors.border, backgroundColor: isAccepted ? colors.orange : colors.surface, alignItems: 'center', justifyContent: 'center' }}>{isAccepted ? <AppText style={{ color: colors.white, fontSize: 14, fontWeight: '800' }}>✓</AppText> : null}</View>
      <AppText style={{ flex: 1 }}>I agree to follow the Driver Policies.</AppText>
    </Pressable>
    <PrimaryButton brand title="Accept Policies" disabled={!isAccepted} onPress={() => isAccepted && router.back()} style={{ backgroundColor: colors.navy }} />
  </>}>
    <AppText muted>Review the guidance for safe, respectful and reliable delivery work. Tap a policy to view its details.</AppText>
    {policies.map((policy) => {
      const isExpanded = Boolean(expanded[policy.id]);
      return <Pressable key={policy.id} accessibilityRole="button" accessibilityState={{ expanded: isExpanded }} onPress={() => setExpanded((current) => ({ ...current, [policy.id]: !current[policy.id] }))} style={({ pressed }) => ({ padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: pressed ? colors.orange : '#D5E0F0', backgroundColor: pressed ? colors.bluePale : colors.surface, gap: spacing.sm })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bluePale }}><SymbolView name={policy.icon} tintColor={colors.blue} size={22} /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="subtitle" style={{ color: colors.navy }}>{policy.title}</AppText>
            <AppText variant="caption" muted>{policy.description}</AppText>
          </View>
          <SymbolView name={{ ios: isExpanded ? 'chevron.up' : 'chevron.down', android: isExpanded ? 'expand_less' : 'expand_more', web: isExpanded ? 'expand_less' : 'expand_more' }} tintColor={colors.orange} size={19} />
        </View>
        {isExpanded ? <View style={{ marginLeft: 56, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border }}><AppText muted>{policy.detail}</AppText></View> : null}
      </Pressable>;
    })}
  </LegalPage>;
}
