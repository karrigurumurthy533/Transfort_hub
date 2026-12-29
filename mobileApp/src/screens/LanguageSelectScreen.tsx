import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useAuth } from '@/core/auth/auth-provider';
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
  const { completeFirstLoginSetup } = useAuth();
  const { returnToLogin } = useLocalSearchParams<{ returnToLogin?: string }>();
  const [selectedLanguage, setSelectedLanguage] = useState<(typeof languages)[number]['id'] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const continueToDashboard = async () => {
    if (!selectedLanguage || saving) return;
    setSaving(true);
    setError('');
    try {
      const destination = await completeFirstLoginSetup(selectedLanguage);
      router.replace(returnToLogin === 'true' ? '/(auth)/login' : destination as Href);
    } catch {
      setError('Could not save your setup. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen backgroundColor={colors.navy} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.white }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl, backgroundColor: colors.navy, gap: spacing.xs }}>
        <AppText variant="title" style={{ color: colors.white }}>Choose your language</AppText>
        <AppText variant="caption" style={{ color: '#F2F5FC' }}>Select a language to continue to your dashboard.</AppText>
      </View>
      <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.white, gap: spacing.sm }}>
        {languages.map((language) => {
          const selected = selectedLanguage === language.id;
          return (
            <Pressable key={language.id} accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => setSelectedLanguage(language.id)}>
              <SurfaceCard style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderColor: selected ? colors.orange : colors.border, borderWidth: selected ? 2 : 1, backgroundColor: selected ? '#FFF3D8' : colors.white }}>
                <AppText variant="label" style={{ color: colors.navy, fontSize: 17 }}>{language.nativeName}</AppText>
                <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderWidth: 2, borderColor: selected ? colors.orange : colors.border, backgroundColor: selected ? colors.orange : colors.white }}>
                  {selected ? <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={colors.white} size={13} /> : null}
                </View>
              </SurfaceCard>
            </Pressable>
          );
        })}
        {error ? <AppText variant="caption" style={{ color: colors.danger }}>{error}</AppText> : null}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !selectedLanguage || saving }} disabled={!selectedLanguage || saving} onPress={() => void continueToDashboard()} style={({ pressed }) => ({ minHeight: 54, marginTop: spacing.sm, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: !selectedLanguage ? '#D9DEE8' : pressed ? '#0B1732' : colors.navy })}>
          <AppText variant="label" style={{ color: selectedLanguage ? colors.white : colors.textMuted, fontSize: 16, fontWeight: '700' }}>{saving ? 'Saving…' : returnToLogin === 'true' ? 'Save and return to login' : 'Continue to dashboard'}</AppText>
        </Pressable>
      </View>
    </AppScreen>
  );
}
