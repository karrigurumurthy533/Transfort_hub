import { type PropsWithChildren, type ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type LegalPageProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  eyebrow?: string;
  footer?: ReactNode;
}>;

export function LegalPage({ title, subtitle, eyebrow = '', footer, children }: LegalPageProps) {
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top', 'left', 'right', 'bottom']}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ backgroundColor: colors.white, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg }}>
        <View style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
          <Image source={require('../../../assets/images/AppIcon.png')} accessibilityLabel="Srirangam app icon" resizeMode="contain" style={{ width: 52, height: 52, borderRadius: 12 }} />
          <View style={{ flex: 1 }}>
            <AppText style={{ color: colors.navyDark, fontSize: 21, lineHeight: 27, fontWeight: '800', letterSpacing: -0.5 }}>Srirangam</AppText>
            <AppText style={{ color: '#343947', fontSize: 11, lineHeight: 16, fontWeight: '500' }}>Travels | Logistics | Transport</AppText>
          </View>
        </View>
        {eyebrow ? <View style={{ minHeight: 38, justifyContent: 'center', marginBottom: spacing.sm }}>
          <AppText variant="eyebrow" style={{ color: colors.navyDark }}>{eyebrow}</AppText>
        </View> : null}
        <AppText variant="title" style={{ color: colors.navyDark, textAlign: 'left' }}>{title}</AppText>
        {subtitle ? <AppText style={{ color: colors.textMuted, marginTop: spacing.xs, textAlign: 'left' }}>{subtitle}</AppText> : null}
        <View style={{ width: 42, height: 3, marginTop: spacing.sm, borderRadius: 2, backgroundColor: colors.orange }} />
      </View>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} contentContainerStyle={{ flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xl }}>
        <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.md }}>
          {children}
        </View>
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
        <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.sm }}>{footer}</View>
      </View> : null}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function LegalSection({ title, children }: PropsWithChildren<{ title: string }>) {
  return <View style={{ gap: spacing.sm, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: 18, backgroundColor: colors.surface }}>
    <AppText variant="subtitle" style={{ color: colors.navyDark }}>{title}</AppText>
    {children}
  </View>;
}

export function LegalBullet({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
    <AppText style={{ color: colors.navy, fontWeight: '800' }}>•</AppText>
    <AppText muted style={{ flex: 1 }}>{children}</AppText>
  </View>;
}
