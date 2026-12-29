import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const helpTopics = [
  { title: 'Orders & delivery', detail: 'Help with assigned or active orders', icon: { ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' } },
  { title: 'Earnings & payouts', detail: 'Questions about payments and earnings', icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' } },
  { title: 'Account & documents', detail: 'Profile, verification, or bank details', icon: { ios: 'person.crop.rectangle.fill', android: 'account_box', web: 'account_box' } },
  { title: 'App support', detail: 'Report an issue with the driver app', icon: { ios: 'iphone.and.arrow.forward', android: 'phone_android', web: 'phone_android' } },
] as const;

export default function SupportScreen() {
  return (
    <AppScreen backgroundColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }} fixedHeader={<DriverHeader title="Support" />}>
      <View style={{ flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: '#F6F7FB', gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderColor: '#263557', backgroundColor: '#101F42', elevation: 2 }}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#263557' }}>
            <SymbolView name={{ ios: 'questionmark.bubble.fill', android: 'support_agent', web: 'support_agent' }} tintColor="#F3B746" size={21} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: colors.white }}>How can we help?</AppText>
            <AppText variant="caption" style={{ color: '#D6DCE8' }}>Choose a topic to get help.</AppText>
          </View>
        </SurfaceCard>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: '#101F42' }}>Help topics</AppText>
          <AppText variant="caption" muted>Select the issue you need help with.</AppText>
        </View>
        {helpTopics.map((topic) => (
          <Pressable key={topic.title} accessibilityRole="button" onPress={() => router.push({ pathname: '/(driver)/raise-issue', params: { issueType: topic.title } })} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
            <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderColor: '#DDE2E9', backgroundColor: colors.white }}>
              <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFF3DF' }}>
                <SymbolView name={topic.icon} tintColor="#101F42" size={21} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: '#101F42' }}>{topic.title}</AppText>
                <AppText variant="caption" muted>{topic.detail}</AppText>
              </View>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor="#101F42" size={17} />
            </SurfaceCard>
          </Pressable>
        ))}
      </View>
    </AppScreen>
  );
}
