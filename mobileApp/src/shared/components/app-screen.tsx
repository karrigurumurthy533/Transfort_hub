import { Children, useCallback, useRef, type PropsWithChildren, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type AppScreenProps = PropsWithChildren<{ contentStyle?: ViewStyle; scrollContentStyle?: ViewStyle; backgroundColor?: string; safeAreaColor?: string; edges?: Edge[]; fixedHeader?: ReactNode; fixedFooter?: ReactNode; toast?: ReactNode; scrollEnabled?: boolean }>;

export function ScreenEntry({ children, style }: React.PropsWithChildren<{ index: number; style?: ViewStyle }>) {
  return <View style={[{ width: '100%' }, style]}>{children}</View>;
}

export function AppScreen({ children, contentStyle, scrollContentStyle, backgroundColor, safeAreaColor, edges = ['top', 'left', 'right', 'bottom'], fixedHeader, fixedFooter, toast, scrollEnabled = true }: AppScreenProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  useFocusEffect(useCallback(() => {
    const frame = requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
    return () => cancelAnimationFrame(frame);
  }, []));

  return (
    <SafeAreaView style={[styles.safeArea, (safeAreaColor || backgroundColor) ? { backgroundColor: safeAreaColor || backgroundColor } : null]} edges={edges}>
      {fixedHeader}
      <ScrollView ref={scrollRef} scrollEnabled={scrollEnabled} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scrollContent, scrollContentStyle]}>
        <View style={[styles.content, contentStyle]}>
          {Children.toArray(children).map((child, index) => <ScreenEntry key={index} index={index}>{child}</ScreenEntry>)}
        </View>
      </ScrollView>
      {fixedFooter ? <View style={styles.fixedFooter}>{fixedFooter}</View> : null}
      {toast ? <View pointerEvents="none" style={styles.toast}>{toast}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.lg },
  fixedFooter: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: '#E6E9EF' },
  toast: { position: 'absolute', top: spacing.md, left: spacing.lg, right: spacing.lg, alignItems: 'center', zIndex: 10 },
});

