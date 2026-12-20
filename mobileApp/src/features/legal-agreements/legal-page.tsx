import { type PropsWithChildren, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type LegalPageProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  eyebrow?: string | ReactNode;
  onBack?: () => void;
  footer?: ReactNode;
}>;

export function LegalPage({ title, subtitle, eyebrow = 'DRIVER REGISTRATION', onBack, footer, children }: LegalPageProps) {
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top', 'left', 'right', 'bottom']}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ backgroundColor: colors.white, paddingHorizontal: spacing.lg, paddingTop: 0, paddingBottom: spacing.lg }}>
        <View style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
          {onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#EAF0FA', borderWidth: 1, borderColor: '#D5E0F0' }}>
            <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.navy} size={19} />
          </Pressable> : null}
          {typeof eyebrow === 'string' ? <AppText variant="eyebrow" style={{ color: colors.blue }}>{eyebrow}</AppText> : eyebrow}
        </View>
        <AppText variant="title" style={{ color: colors.navy }}>{title}</AppText>
        {subtitle ? <AppText style={{ color: colors.textMuted, marginTop: spacing.xs }}>{subtitle}</AppText> : null}
      </View>
      <ScrollView style={{ flex: 1, backgroundColor: colors.white }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} contentContainerStyle={{ flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xl }}>
        <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.md }}>
          {children}
        </View>
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, borderTopWidth: 1, borderTopColor: '#D5E0F0', backgroundColor: colors.surface }}>
        <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.sm }}>{footer}</View>
      </View> : null}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function LegalSection({ title, children }: PropsWithChildren<{ title: string }>) {
  return <View style={{ gap: spacing.sm, padding: spacing.md, borderWidth: 1, borderColor: '#D5E0F0', borderRadius: 18, backgroundColor: colors.surface }}>
    <AppText variant="subtitle" style={{ color: colors.navy }}>{title}</AppText>
    {children}
  </View>;
}

export function LegalBullet({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
    <AppText style={{ color: colors.orange, fontWeight: '800' }}>•</AppText>
    <AppText muted style={{ flex: 1 }}>{children}</AppText>
  </View>;
}
