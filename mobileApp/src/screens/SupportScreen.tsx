import { Alert, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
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
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>DRIVER HELP</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Support</AppText>
        </View>
        <SymbolView name={{ ios: 'headset', android: 'support_agent', web: 'support_agent' }} tintColor={colors.gold} size={24} />
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
          <View style={{ width: 50, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.primaryDark }}>
            <SymbolView name={{ ios: 'questionmark.bubble.fill', android: 'support_agent', web: 'support_agent' }} tintColor={colors.goldSoft} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: colors.primaryDark }}>How can we help?</AppText>
            <AppText variant="caption" muted>Choose a topic to get help.</AppText>
          </View>
        </SurfaceCard>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Help topics</AppText>
          <AppText variant="caption" muted>Select the issue you need help with.</AppText>
        </View>
        {helpTopics.map((topic) => (
          <Pressable key={topic.title} accessibilityRole="button" onPress={() => Alert.alert(topic.title, 'Please share the relevant order or account details when contacting support.')} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
            <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm }}>
              <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.goldLight }}>
                <SymbolView name={topic.icon} tintColor={colors.primary} size={21} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" style={{ color: colors.primaryDark }}>{topic.title}</AppText>
                <AppText variant="caption" muted>{topic.detail}</AppText>
              </View>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={colors.primaryDark} size={17} />
            </SurfaceCard>
          </Pressable>
        ))}
      </View>
    </AppScreen>
  );
}
