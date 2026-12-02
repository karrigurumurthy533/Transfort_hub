import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '@/store';
import { setLanguage } from '@/store/slices/session-slice';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const languages = [
  { id: 'English', nativeName: 'English' },
  { id: 'Telugu', nativeName: 'తెలుగు' },
  { id: 'Hindi', nativeName: 'हिन्दी' },
  { id: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
] as const;

export default function LanguageSelectScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const [selectedLanguage, setSelectedLanguage] = useState<(typeof languages)[number]['id'] | null>(null);
  const continueToDashboard = () => {
    if (!selectedLanguage) return;
    dispatch(setLanguage(selectedLanguage));
    router.replace('/(driver)/(tabs)');
  };

  return (
    <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark, gap: spacing.xs }}>
        <AppText variant="eyebrow" style={{ color: colors.goldSoft }}>PERSONALIZE YOUR APP</AppText>
        <AppText variant="title" style={{ color: colors.white }}>Choose your language</AppText>
        <AppText variant="caption" style={{ color: colors.goldSoft }}>Select a language to continue to your dashboard.</AppText>
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.sm }}>
        {languages.map((language) => {
          const selected = selectedLanguage === language.id;
          return (
            <Pressable key={language.id} accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => setSelectedLanguage(language.id)}>
              <SurfaceCard style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderColor: selected ? colors.primary : colors.border, borderWidth: selected ? 2 : 1, backgroundColor: selected ? colors.goldLight : colors.surface }}>
                <AppText variant="label" style={{ color: colors.primaryDark, fontSize: 17 }}>{language.nativeName}</AppText>
                <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderWidth: 2, borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primary : colors.surface }}>
                  {selected ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.white} size={13} /> : null}
                </View>
              </SurfaceCard>
            </Pressable>
          );
        })}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !selectedLanguage }} disabled={!selectedLanguage} onPress={continueToDashboard} style={({ pressed }) => ({ minHeight: 54, marginTop: spacing.sm, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: !selectedLanguage ? colors.goldSoft : pressed ? colors.primaryDark : colors.primary })}>
          <AppText variant="label" style={{ color: selectedLanguage ? colors.white : colors.textMuted, fontSize: 16, fontWeight: '700' }}>Continue to dashboard</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
