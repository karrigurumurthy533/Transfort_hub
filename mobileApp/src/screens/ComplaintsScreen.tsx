import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function ComplaintsScreen() {
  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>DRIVER HELP</AppText>
          <AppText variant="title" style={{ color: colors.white }}>Complaints</AppText>
        </View>
        <SymbolView name={{ ios: 'exclamationmark.bubble.fill', android: 'feedback', web: 'feedback' }} tintColor={colors.gold} size={24} />
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
        <AppText variant="subtitle" style={{ color: colors.primaryDark, fontSize: 20, fontWeight: '800' }}>All complaints</AppText>
        <SurfaceCard style={{ alignItems: 'center', gap: spacing.sm, padding: spacing.xl, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
          <View style={{ width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.surface }}>
            <SymbolView name={{ ios: 'checkmark.bubble.fill', android: 'chat', web: 'chat' }} tintColor={colors.primary} size={28} />
          </View>
          <AppText variant="label" style={{ color: colors.primaryDark, textAlign: 'center' }}>No complaints yet</AppText>
          <AppText variant="caption" muted style={{ textAlign: 'center' }}>Your submitted complaints will appear here.</AppText>
        </SurfaceCard>
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/(driver)/(tabs)/support')} style={({ pressed }) => ({ minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 14, backgroundColor: pressed ? colors.primaryDark : colors.primary })}>
          <SymbolView name={{ ios: 'headset', android: 'support_agent', web: 'support_agent' }} tintColor={colors.white} size={18} />
          <AppText variant="label" style={{ color: colors.white }}>Contact Support</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
