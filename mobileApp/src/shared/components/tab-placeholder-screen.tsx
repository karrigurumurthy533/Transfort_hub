import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SectionTitle } from '@/shared/components/section-title';
import { SurfaceCard } from '@/shared/components/surface-card';
import { spacing } from '@/theme/spacing';

export function TabPlaceholderScreen({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <AppScreen>
      <SectionTitle title={title} />
      <SurfaceCard style={{ gap: spacing.sm }}>
        <AppText variant="subtitle">{title}</AppText>
        <AppText variant="caption" muted>{description}</AppText>
      </SurfaceCard>
    </AppScreen>
  );
}
