import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { FeatureIcon } from '@/shared/components/feature-icon';
import { PrimaryButton } from '@/shared/components/primary-button';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
export default function PermissionsScreen() {
  const router = useRouter();
  const { mobile } = useLocalSearchParams<{ mobile?: string }>();
  const continueSetup = () => router.push({ pathname: '/(auth)/documents', params: { mobile: mobile ?? '' } });
  return <AppScreen><AppText variant="eyebrow" style={{ color: colors.brandRed }}>SET UP YOUR APP</AppText><AppText variant="title" style={{ color: '#111827' }}>Allow permissions</AppText><AppText muted>These settings support trip updates and location-based driver services.</AppText>
    <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}><FeatureIcon symbol="âŒ–"/><View style={{ flex: 1, gap: spacing.xs }}><AppText variant="subtitle" style={{ color: '#111827' }}>Location</AppText><AppText variant="caption" muted>Used for driver trip services while using the app.</AppText></View></SurfaceCard>
    <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}><FeatureIcon symbol="â™§"/><View style={{ flex: 1, gap: spacing.xs }}><AppText variant="subtitle" style={{ color: '#111827' }}>Notifications</AppText><AppText variant="caption" muted>Receive important trip and account updates.</AppText></View></SurfaceCard>
    <PrimaryButton brand title="Allow & continue" onPress={continueSetup} /><AppText variant="caption" muted style={{ textAlign: 'center' }}>Static onboarding preview. Device permission prompts are not connected.</AppText>
  </AppScreen>;
}
