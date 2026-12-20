import React from 'react';
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';

type Variant = keyof typeof typography;

type AppTextProps = TextProps & {
  variant?: Variant;
  muted?: boolean;
  style?: StyleProp<TextStyle>;
};

export function AppText({ variant = 'body', muted = false, style, ...props }: AppTextProps) {
  return (
    <Text
      {...props}
      style={[
        typography[variant],
        { color: muted ? colors.textMuted : colors.text },
        style,
      ]}
    />
  );
}
