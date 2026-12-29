import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type RegistrationPageProps = PropsWithChildren<{ step: number; footer?: ReactNode; title?: string; contentGap?: number; accentColor?: string; card?: boolean; onBack?: () => void }>;
const RegistrationScrollContext = createContext<(() => void) | null>(null);

export function useRegistrationScrollToEnd() {
  return useContext(RegistrationScrollContext) ?? (() => undefined);
}

export function RegistrationPage({ step, children, footer, title = 'Driver Registration', contentGap = spacing.lg, accentColor = colors.brandRed, card = true, onBack }: RegistrationPageProps) {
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            {onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.bluePale }}>
              <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.navy} size={19} />
            </Pressable> : null}
            <AppText style={{ flex: 1, color: colors.navy, fontSize: 19, fontWeight: '800', letterSpacing: 0.2 }}>{title}</AppText>
          </View>
          <AppText style={{ color: accentColor, fontSize: 11, fontWeight: '700', letterSpacing: 1.6 }}>STEP {step} OF 6</AppText>
          <View style={{ flexDirection: 'row', gap: 5, marginTop: spacing.xs }}>
            {Array.from({ length: 6 }, (_, index) => <View key={index} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: index < step ? accentColor : '#E5E7EB' }} />)}
          </View>
        </View>
        <ScrollView ref={scrollRef} style={{ flex: 1, backgroundColor: colors.surface }} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'} onContentSizeChange={() => { if (keyboardVisible.current && addressFocused.current) scrollRef.current?.scrollToEnd({ animated: true }); }} contentContainerStyle={{ flexGrow: 1, padding: spacing.md, paddingBottom: keyboardInset + spacing.xl }}>
          <View style={[{ width: '100%', maxWidth: 560, alignSelf: 'center', gap: contentGap }, card ? { padding: spacing.lg, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface } : { paddingHorizontal: spacing.lg, paddingVertical: spacing.md }]}>
            {children}
          </View>
        </ScrollView>
        {footer ? <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, backgroundColor: colors.surface }}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  </RegistrationScrollContext.Provider>;
}

