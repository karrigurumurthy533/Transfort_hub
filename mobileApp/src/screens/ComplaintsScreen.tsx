import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

export default function ComplaintsScreen() {
  return (
    <AppScreen
      backgroundColor={colors.white}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
      fixedHeader={<DriverHeader title="Complaints" />}
    >
      <View style={{ flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: '#F6F7FB', gap: spacing.md }}>
        <AppText variant="subtitle" style={{ color: '#101F42' }}>All complaints</AppText>
        <SurfaceCard style={{ alignItems: 'center', gap: spacing.sm, padding: spacing.xl, borderColor: '#DDE2E9', backgroundColor: colors.white }}>
          <View style={{ width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: '#FFF3DF' }}>
            <SymbolView name={{ ios: 'checkmark.bubble.fill', android: 'chat', web: 'chat' }} tintColor="#101F42" size={28} />
          </View>
          <AppText variant="label" style={{ color: '#101F42', textAlign: 'center' }}>No complaints yet</AppText>
          <AppText variant="caption" muted style={{ textAlign: 'center' }}>Your submitted complaints will appear here.</AppText>
        </SurfaceCard>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(driver)/raise-issue')} style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 16, backgroundColor: pressed ? '#0B1732' : '#101F42' })}>
          <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} tintColor="#F2A51A" size={20} />
          <AppText variant="label" style={{ color: colors.white }}>Add an Issue</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/(driver)/(tabs)/support')} style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: 14, borderWidth: 1, borderColor: '#DDE2E9', backgroundColor: pressed ? '#EEF2F8' : colors.white })}>
          <SymbolView name={{ ios: 'headset', android: 'support_agent', web: 'support_agent' }} tintColor="#101F42" size={18} />
          <AppText variant="label" style={{ color: '#101F42' }}>Contact Support</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}