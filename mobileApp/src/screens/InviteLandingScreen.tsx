import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { useLegalAgreements } from '@/features/legal-agreements/legal-agreement-context';

export default function InviteLandingScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { resetAccepted } = useLegalAgreements();
  const referralCode = Array.isArray(code) ? code[0] : code || 'TFH-4829';

  return (
    <AppScreen backgroundColor={colors.primaryDark} contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: 24, backgroundColor: colors.surface }}>
        <View style={{ width: 68, height: 68, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: colors.goldLight }}>
          <SymbolView name={{ ios: 'person.2.fill', android: 'group', web: 'group' }} tintColor={colors.primary} size={32} />
        </View>
        <AppText variant="eyebrow" style={{ color: colors.primary }}>YOU ARE INVITED</AppText>
        <AppText variant="title" style={{ color: colors.primaryDark, textAlign: 'center' }}>Join Srirangam Logistics</AppText>
        <AppText muted style={{ textAlign: 'center' }}>Use referral code</AppText>
        <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 14, backgroundColor: colors.goldLight }}>
          <AppText variant="heading" style={{ color: colors.primaryDark, letterSpacing: 1 }}>{referralCode}</AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => { resetAccepted(); router.replace('/(auth)/legal'); }}
          style={{ minHeight: 52, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.primary }}
        >
          <AppText variant="label" style={{ color: colors.white }}>Get started</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
