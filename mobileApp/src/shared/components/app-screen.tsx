import React from 'react';
import { Children, useCallback, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type AppScreenProps = React.PropsWithChildren<{ contentStyle?: ViewStyle; scrollContentStyle?: ViewStyle; backgroundColor?: string; safeAreaColor?: string; edges?: Edge[]; fixedHeader?: ReactNode }>;

export function ScreenEntry({ children, index, style }: React.PropsWithChildren<{ index: number; style?: ViewStyle }>) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(5));

  useFocusEffect(useCallback(() => {
    opacity.setValue(0);
    translateY.setValue(5);
    const delay = Math.min(index, 6) * 40;
    const animation = Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 360, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 360, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [index, opacity, translateY]));

  return <Animated.View style={[{ opacity, transform: [{ translateY }], width: style ? undefined : '100%' }, style]}>{children}</Animated.View>;
}

export function AppScreen({ children, contentStyle, scrollContentStyle, backgroundColor, safeAreaColor, edges = ['top', 'left', 'right', 'bottom'], fixedHeader }: AppScreenProps) {
  const scrollRef = useRef<ScrollView>(null);
  useFocusEffect(useCallback(() => {
    const frame = requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
    return () => cancelAnimationFrame(frame);
  }, []));

  return (
    <SafeAreaView style={[styles.safeArea, (safeAreaColor || backgroundColor) ? { backgroundColor: safeAreaColor || backgroundColor } : null]} edges={edges}>
      {fixedHeader}
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scrollContent, scrollContentStyle]}>
        <View style={[styles.content, contentStyle]}>
          {Children.toArray(children).map((child, index) => <ScreenEntry key={index} index={index}>{child}</ScreenEntry>)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.lg },
});

