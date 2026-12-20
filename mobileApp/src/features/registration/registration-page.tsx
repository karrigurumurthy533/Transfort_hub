import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { Keyboard, Platform, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type RegistrationPageProps = PropsWithChildren<{ step: number; footer?: ReactNode; title?: string; contentGap?: number }>;
const RegistrationScrollContext = createContext<(() => void) | null>(null);

export function useRegistrationScrollToEnd() {
  return useContext(RegistrationScrollContext) ?? (() => undefined);
}

export function RegistrationPage({ step, children, footer, title = 'Driver Registration', contentGap = spacing.lg }: RegistrationPageProps) {
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const addressFocused = useRef(false);
  const keyboardVisible = useRef(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const scrollToEnd = useCallback(() => {
    addressFocused.current = true;
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250);
  }, []);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', (event) => {
      keyboardVisible.current = true;
      setKeyboardInset(event.endCoordinates.height);
      if (!addressFocused.current) return;
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 500);
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      keyboardVisible.current = false;
      setKeyboardInset(0);
      addressFocused.current = false;
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return <RegistrationScrollContext.Provider value={scrollToEnd}>
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top', 'left', 'right', 'bottom']}>
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={{ backgroundColor: colors.white, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, gap: spacing.xs }}>
          <AppText style={{ color: '#111827', fontSize: 19, fontWeight: '800', letterSpacing: 0.2 }}>{title}</AppText>
          <AppText style={{ color: colors.brandRedDark, fontSize: 11, fontWeight: '700', letterSpacing: 1.6 }}>STEP {step} OF 6</AppText>
          <View style={{ flexDirection: 'row', gap: 5, marginTop: spacing.xs }}>
            {Array.from({ length: 6 }, (_, index) => <View key={index} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: index < step ? colors.brandRed : '#E5E7EB' }} />)}
          </View>
        </View>
        <ScrollView ref={scrollRef} style={{ flex: 1, backgroundColor: colors.surface }} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} onContentSizeChange={() => { if (keyboardVisible.current && addressFocused.current) scrollRef.current?.scrollToEnd({ animated: true }); }} contentContainerStyle={{ flexGrow: 1, padding: spacing.md, paddingBottom: keyboardInset + spacing.xl }}>
          <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: contentGap, padding: spacing.lg, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
            {children}
          </View>
        </ScrollView>
        {footer ? <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, backgroundColor: colors.surface }}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  </RegistrationScrollContext.Provider>;
}

