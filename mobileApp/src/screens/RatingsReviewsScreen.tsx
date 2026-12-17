import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { DriverHeader } from '@/shared/components/driver-header';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const reviews = [
  { title: 'Careful and on-time delivery', detail: 'Order delivered safely and within the promised time.', date: 'Today' },
  { title: 'Polite service', detail: 'The delivery partner was helpful and professional.', date: 'Yesterday' },
  { title: 'Great experience', detail: 'Everything arrived in good condition.', date: 'This week' },
];

function Stars({ count = 5 }: { count?: number }) {
  return <View style={{ flexDirection: 'row', gap: 2 }}>{Array.from({ length: 5 }, (_, index) => <SymbolView key={index} name={{ ios: 'star.fill', android: 'star', web: 'star' }} tintColor={index < count ? '#F2A51A' : '#DDE2E9'} size={15} />)}</View>;
}

export default function RatingsReviewsScreen() {
  return (
    <AppScreen
      backgroundColor={colors.white}
      edges={['top', 'left', 'right']}
      scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: spacing.lg, backgroundColor: '#F6F7FB' }}
      contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}
      fixedHeader={<DriverHeader title="Ratings & Reviews" />}
    >
      <View style={{ flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: '#F6F7FB', gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.white, borderColor: '#DDE2E9' }}>
          <View style={{ alignItems: 'center', minWidth: 90, gap: spacing.xxs }}>
            <AppText variant="title" style={{ color: '#101F42', fontSize: 36, lineHeight: 42 }}>4.8</AppText>
            <Stars />
            <AppText variant="caption" muted>120 ratings</AppText>
          </View>
          <View style={{ flex: 1, gap: spacing.xxs }}>
            {([{ stars: 5, width: '82%' }, { stars: 4, width: '14%' }, { stars: 3, width: '4%' }] as const).map((row) => (
              <View key={row.stars} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                <AppText variant="caption" muted>{row.stars}</AppText>
                <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: '#DDE2E9', overflow: 'hidden' }}>
                  <View style={{ width: row.width, height: '100%', borderRadius: 4, backgroundColor: '#F2A51A' }} />
                </View>
              </View>
            ))}
          </View>
        </SurfaceCard>
        <AppText variant="subtitle" style={{ color: '#101F42' }}>Recent reviews</AppText>
        {reviews.map((review) => (
          <SurfaceCard key={review.title} style={{ gap: spacing.xs, padding: spacing.md, borderColor: '#DDE2E9', backgroundColor: colors.white }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Stars count={5} />
              <AppText variant="caption" muted>{review.date}</AppText>
            </View>
            <AppText variant="label" style={{ color: '#101F42', fontSize: 14, lineHeight: 19 }}>{review.title}</AppText>
            <AppText variant="caption" muted>{review.detail}</AppText>
          </SurfaceCard>
        ))}
      </View>
    </AppScreen>
  );
}