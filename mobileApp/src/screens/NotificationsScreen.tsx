import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { EmptyState } from '@/shared/components/empty-state';
import { FeatureIcon } from '@/shared/components/feature-icon';
import { SurfaceCard } from '@/shared/components/surface-card';
import { spacing } from '@/theme/spacing';
export default function NotificationsScreen() { return <AppScreen><AppText variant="eyebrow" muted>UPDATES</AppText><AppText variant="title">Notifications</AppText><AppText muted>Trip changes and important account updates will be collected here.</AppText><SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}><FeatureIcon symbol="â™§"/><AppText variant="subtitle" style={{ flex: 1 }}>Your updates, in one place</AppText></SurfaceCard><EmptyState marker="âœ¦" title="Notifications are not connected" description="Once the notification service is integrated, new updates will appear here." /></AppScreen>; }
