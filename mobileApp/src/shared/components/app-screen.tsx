import React from 'react';
import { useCallback, useRef } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type AppScreenProps = React.PropsWithChildren<{ contentStyle?: ViewStyle; scrollContentStyle?: ViewStyle; backgroundColor?: string; edges?: Edge[] }>;

export function AppScreen({ children, contentStyle, scrollContentStyle, backgroundColor, edges = ['top', 'left', 'right', 'bottom'] }: AppScreenProps) {
  const scrollRef = useRef<ScrollView>(null);
  useFocusEffect(useCallback(() => {
    const frame = requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
    return () => cancelAnimationFrame(frame);
  }, []));

  return (
    <SafeAreaView style={[styles.safeArea, backgroundColor ? { backgroundColor } : null]} edges={edges}>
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

