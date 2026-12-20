import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';
import { LegalPage } from '@/features/legal-agreements/legal-page';
import { AppText } from '@/shared/components/app-text';
import { PrimaryButton } from '@/shared/components/primary-button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const documents = [
  { id: 'terms', title: 'Terms & Conditions', description: 'Rules and conditions for working with Srirangam Logistics.', action: 'Read Document', route: '/(auth)/terms', icon: { ios: 'doc.text', android: 'description', web: 'description' } },
  { id: 'employment', title: 'Employment Agreement', description: 'Salary, allowances, incentives and employment conditions.', action: 'Read Agreement', route: '/(auth)/employment-agreement', icon: { ios: 'briefcase', android: 'work', web: 'work' } },
  { id: 'policies', title: 'Driver Policies', description: 'Safety, vehicle, attendance and delivery policies.', action: 'View Policies', route: '/(auth)/driver-policies', icon: { ios: 'checkmark.shield', android: 'verified_user', web: 'verified_user' } },
  { id: 'privacy', title: 'Privacy Policy', description: 'How your personal information and location data are handled.', action: 'Read Policy', route: '/(auth)/privacy-policy', icon: { ios: 'lock.shield', android: 'privacy_tip', web: 'privacy_tip' } },
] as const;

export default function LegalAgreementsScreen() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { accepted, allAccepted } = useLegalAgreements();
  const completed = Object.values(accepted).filter(Boolean).length;
  const continueRegistration = () => {
    if (!allAccepted) return;
    if (returnTo === 'confirmation') router.back();
    else router.push('/(auth)/personal-details');
  };

  return <LegalPage title="Legal & Agreements" subtitle="Please review the following documents before completing your registration." eyebrow="SRIRANGAM LOGISTICS" footer={<PrimaryButton brand title={returnTo === 'confirmation' ? 'Return to Review' : 'Continue'} disabled={!allAccepted} onPress={continueRegistration} />}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 16, backgroundColor: colors.brandRedPale }}>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <AppText variant="label" style={{ color: colors.brandRedDark }}>Document progress</AppText>
        <AppText variant="heading" style={{ color: '#111827' }}>{completed} of 4 documents completed</AppText>
      </View>
      <View style={{ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}>
        <SymbolView name={{ ios: 'checklist', android: 'fact_check', web: 'fact_check' }} tintColor={colors.brandRed} size={24} />
      </View>
    </View>

    {documents.map((document) => {
      const isAccepted = accepted[document.id];
      return <Pressable key={document.id} accessibilityRole="button" onPress={() => router.push(document.route)} style={({ pressed }) => ({ padding: spacing.md, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.brandRedPale : colors.surface, gap: spacing.md })}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
          <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandRedPale }}>
            <SymbolView name={document.icon} tintColor={colors.brandRed} size={22} />
          </View>
          <View style={{ flex: 1, gap: spacing.xxs }}>
            <AppText variant="subtitle" style={{ color: '#111827' }}>{document.title}</AppText>
            <AppText variant="caption" muted>{document.description}</AppText>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: 999, backgroundColor: isAccepted ? '#E7F3EA' : colors.brandRedPale }}>
            <SymbolView name={{ ios: isAccepted ? 'checkmark.circle.fill' : 'clock', android: isAccepted ? 'check_circle' : 'schedule', web: isAccepted ? 'check_circle' : 'schedule' }} tintColor={isAccepted ? colors.success : colors.textMuted} size={15} />
            <AppText variant="caption" style={{ color: isAccepted ? colors.success : colors.textMuted, fontWeight: '700' }}>{isAccepted ? 'Accepted' : 'Pending'}</AppText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <AppText variant="label" style={{ color: colors.brandRed }}>{document.action}</AppText>
            <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.brandRed} size={15} />
          </View>
        </View>
      </Pressable>;
    })}
  </LegalPage>;
}
