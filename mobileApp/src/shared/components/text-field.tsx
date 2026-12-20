import React from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';

type TextFieldProps = TextInputProps & {
  label: string;
  icon?: SymbolViewProps['name'];
  labelStyle?: React.ComponentProps<typeof AppText>['style'];
  containerStyle?: React.ComponentProps<typeof View>['style'];
  iconTintColor?: string;
};

export function TextField({ label, icon, style, multiline, labelStyle, containerStyle, iconTintColor, ...props }: TextFieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="label" style={labelStyle}>{label}</AppText>
      <View style={[styles.inputContainer, multiline && styles.multilineContainer, containerStyle]}>
        {icon ? <SymbolView name={icon} tintColor={iconTintColor ?? colors.brandRedDark} size={19} /> : null}
        <TextInput {...props} multiline={multiline} placeholderTextColor={colors.textMuted} style={[styles.input, multiline && styles.multilineInput, style]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  input: {
    minHeight: 52,
    paddingHorizontal: 0,
    flex: 1,
    color: colors.text,
    fontSize: 15,
  },
  inputContainer: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  multilineContainer: { alignItems: 'flex-start', paddingTop: spacing.xs },
  multilineInput: { minHeight: 92, textAlignVertical: 'top', paddingTop: spacing.xs },
});
