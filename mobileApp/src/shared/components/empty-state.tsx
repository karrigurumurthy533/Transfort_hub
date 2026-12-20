import React from 'react';
import { View } from 'react-native';
import { AppText } from '@/shared/components/app-text';
import { FeatureIcon } from '@/shared/components/feature-icon';
import { SurfaceCard } from '@/shared/components/surface-card';
import { spacing } from '@/theme/spacing';
type EmptyStateProps = { title: string; description: string; marker?: string };
export function EmptyState({ title, description, marker = '◇' }: EmptyStateProps) { return <SurfaceCard><View style={{ gap: spacing.md }}><FeatureIcon symbol={marker} /><AppText variant="subtitle">{title}</AppText><AppText muted>{description}</AppText></View></SurfaceCard>; }