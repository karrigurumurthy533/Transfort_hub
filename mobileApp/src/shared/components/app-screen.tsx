import React from 'react';
import { useCallback, useRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type AppScreenProps = React.PropsWithChildren<{ contentStyle?: ViewStyle; scrollContentStyle?: ViewStyle; backgroundColor?: string; safeAreaColor?: string; edges?: Edge[]; fixedHeader?: ReactNode }>;

export function AppScreen({ children, contentStyle, scrollContentStyle, backgroundColor, safeAreaColor, edges = ['top', 'left', 'right', 'bottom'], fixedHeader }: AppScreenProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  useFocusEffect(useCallback(() => {
    const frame = requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
    return () => cancelAnimationFrame(frame);
  }, []));

  return (
    <SafeAreaView style={[styles.safeArea, (safeAreaColor || backgroundColor) ? { backgroundColor: safeAreaColor || backgroundColor } : null]} edges={edges}>
      {fixedHeader}
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scrollContent, scrollContentStyle]}>
        <View style={[styles.content, contentStyle]}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.lg },
});

