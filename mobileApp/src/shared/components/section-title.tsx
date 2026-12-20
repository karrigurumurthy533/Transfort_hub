import React from 'react';
import { View } from 'react-native';
import { AppText } from '@/shared/components/app-text';
import { spacing } from '@/theme/spacing';
export function SectionTitle({ title, action }: { title: string; action?: string }) { return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs }}><AppText variant="heading">{title}</AppText>{action ? <AppText variant="caption" muted>{action}</AppText> : null}</View>; }