import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/app-text';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
type Status = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
const palette = { neutral: { bg: colors.goldLight, text: colors.primaryDark }, success: { bg: '#DFF5E7', text: colors.success }, warning: { bg: '#FFF0C2', text: colors.warning }, danger: { bg: '#FDE3E3', text: colors.danger }, info: { bg: '#E9EDF4', text: '#101F42' } } as const;
export function StatusPill({ label, status = 'neutral' }: { label: string; status?: Status }) { const tone = palette[status]; return <View style={[styles.pill, { backgroundColor: tone.bg }]}><AppText variant="caption" style={{ color: tone.text, fontWeight: '700' }}>{label}</AppText></View>; }
const styles = StyleSheet.create({ pill: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs + 1, alignSelf: 'flex-start' } });