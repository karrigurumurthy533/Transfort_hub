import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { Keyboard, Platform, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type RegistrationPageProps = PropsWithChildren<{ step: number; footer?: ReactNode; title?: string; contentGap?: number; showContentCard?: boolean; progressColor?: string }>;
const RegistrationScrollContext = createContext<((targetOffset?: number) => void) | null>(null);

export function useRegistrationScrollToEnd() {
  return useContext(RegistrationScrollContext) ?? (() => undefined);
}

export function RegistrationPage({ step, children, footer, title = 'Driver Registration', contentGap = spacing.lg, showContentCard = true, progressColor = colors.navy }: RegistrationPageProps) {
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const addressFocused = useRef(false);
  const keyboardVisible = useRef(false);
  const targetScrollOffset = useRef<number | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const scrollToTarget = useCallback(() => {
    if (targetScrollOffset.current === null) {
      scrollRef.current?.scrollToEnd({ animated: true });
      return;
    }
    scrollRef.current?.scrollTo({ y: Math.max(0, targetScrollOffset.current - 100), animated: true });
  }, []);
  const scrollToEnd = useCallback((targetOffset?: number) => {
    addressFocused.current = true;
    targetScrollOffset.current = targetOffset ?? null;
    if (keyboardVisible.current) requestAnimationFrame(scrollToTarget);
  }, [scrollToTarget]);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', (event) => {
      keyboardVisible.current = true;
      setKeyboardInset(event.endCoordinates.height);
      if (addressFocused.current) requestAnimationFrame(scrollToTarget);
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      keyboardVisible.current = false;
      setKeyboardInset(0);
      addressFocused.current = false;
      targetScrollOffset.current = null;
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [scrollToTarget]);
  return <RegistrationScrollContext.Provider value={scrollToEnd}>
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top', 'left', 'right', 'bottom']}>
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <View style={{ backgroundColor: colors.white, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, gap: spacing.xs }}>
          <AppText style={{ color: '#111827', fontSize: 19, fontWeight: '800', letterSpacing: 0.2 }}>{title}</AppText>
          <AppText style={{ color: colors.navyDark, fontSize: 11, fontWeight: '700', letterSpacing: 1.6 }}>STEP {step} OF 6</AppText>
          <View style={{ flexDirection: 'row', gap: 5, marginTop: spacing.xs }}>
            {Array.from({ length: 6 }, (_, index) => <View key={index} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: index < step ? progressColor : '#E5E7EB' }} />)}
          </View>
        </View>
        <ScrollView ref={scrollRef} style={{ flex: 1, backgroundColor: colors.canvas }} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} onContentSizeChange={() => { if (keyboardVisible.current && addressFocused.current) requestAnimationFrame(scrollToTarget); }} contentContainerStyle={{ flexGrow: 1, padding: spacing.md, paddingBottom: keyboardInset + spacing.xl }}>
          <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: contentGap, padding: showContentCard ? spacing.lg : 0, borderRadius: 22, borderWidth: showContentCard ? 1 : 0, borderColor: colors.border, backgroundColor: showContentCard ? colors.surface : 'transparent' }}>
            {children}
          </View>
        </ScrollView>
        {footer ? <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, backgroundColor: colors.canvas }}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  </RegistrationScrollContext.Provider>;
}

