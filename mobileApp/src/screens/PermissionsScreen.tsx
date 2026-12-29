import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, View } from 'react-native';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const permissionCards = [
  { title: 'Location', detail: 'Used for driver trip services while using the app.', icon: { ios: 'location.fill', android: 'location_on', web: 'location_on' } },
  { title: 'Notifications', detail: 'Receive important trip and account updates.', icon: { ios: 'bell.badge.fill', android: 'notifications', web: 'notifications' } },
] as const;

export default function PermissionsScreen() {
  const router = useRouter();
  const { mobile } = useLocalSearchParams<{ mobile?: string }>();
  const continueSetup = () => router.push({ pathname: '/(auth)/documents', params: { mobile: mobile ?? '' } });

  return (
    <AppScreen backgroundColor={colors.navy} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.white }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl, gap: spacing.xs, backgroundColor: colors.navy }}>
        <AppText variant="eyebrow" style={{ color: colors.yellow }}>SET UP YOUR APP</AppText>
        <AppText variant="title" style={{ color: colors.white }}>Allow permissions</AppText>
        <AppText variant="caption" style={{ color: '#F2F5FC' }}>These settings support trip updates and location-based driver services.</AppText>
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: spacing.sm, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.white }}>
        {permissionCards.map((item) => (
          <SurfaceCard key={item.title} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderColor: colors.border, backgroundColor: colors.white }}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF3D8' }}>
              <SymbolView name={item.icon} tintColor={colors.navy} size={22} />
            </View>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <AppText variant="subtitle" style={{ color: colors.navy }}>{item.title}</AppText>
              <AppText variant="caption" muted>{item.detail}</AppText>
            </View>
          </SurfaceCard>
        ))}
        <Pressable accessibilityRole="button" onPress={continueSetup} style={({ pressed }) => ({ minHeight: 54, marginTop: spacing.sm, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: pressed ? '#D97F00' : colors.orange })}>
          <AppText variant="label" style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>Allow & continue</AppText>
        </Pressable>
        <AppText variant="caption" muted style={{ textAlign: 'center' }}>Static onboarding preview. Device permission prompts are not connected.</AppText>
      </View>
    </AppScreen>
  );
}
