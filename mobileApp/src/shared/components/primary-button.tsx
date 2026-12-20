import React from 'react';
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';

type PrimaryButtonProps = Omit<PressableProps, 'style'> & {
  title: string;
  secondary?: boolean;
  brand?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: React.ComponentProps<typeof AppText>['style'];
};

export function PrimaryButton({ title, secondary = false, brand = false, disabled, style, labelStyle, ...props }: PrimaryButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        secondary ? (brand ? styles.brandSecondary : styles.secondary) : (brand ? styles.brandPrimary : styles.primary),
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
      {...props}
    >
      <View>
        <AppText
          variant="label"
          style={[{ color: secondary ? (brand ? colors.brandRedDark : colors.primaryDark) : colors.white, textAlign: 'center' }, labelStyle]}
        >
          {title}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  brandPrimary: {
    backgroundColor: colors.brandRed,
  },
  brandSecondary: {
    borderColor: colors.brandRedSoft,
    backgroundColor: colors.surface,
  },
  secondary: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  disabled: {
    opacity: 0.48,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
});
