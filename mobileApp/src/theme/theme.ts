import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
export const theme = { colors, radius, spacing, typography } as const;
export type AppTheme = typeof theme;