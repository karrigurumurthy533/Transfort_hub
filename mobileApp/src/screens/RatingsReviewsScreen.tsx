
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const reviews = [
  { title: 'Careful and on-time delivery', detail: 'Order delivered safely and within the promised time.', date: 'Today' },
  { title: 'Polite service', detail: 'The delivery partner was helpful and professional.', date: 'Yesterday' },
  { title: 'Great experience', detail: 'Everything arrived in good condition.', date: 'This week' },
];

function Stars({ count = 5 }: { count?: number }) { return <View style={{ flexDirection: 'row', gap: 2 }}>{Array.from({ length: 5 }, (_, index) => <SymbolView key={index} name={{ ios: 'star.fill', android: 'star', web: 'star' }} tintColor={index < count ? colors.gold : colors.border} size={15} />)}</View>; }

export default function RatingsReviewsScreen() {
  return <AppScreen backgroundColor={colors.primaryDark} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.primaryDark }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)' }}><SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.white} size={20} /></Pressable>
      <View><AppText variant="eyebrow" style={{ color: colors.goldSoft }}>FEEDBACK</AppText><AppText variant="title" style={{ color: colors.white }}>Ratings & Reviews</AppText></View>
    </View>
    <View style={{ flexGrow: 1, marginTop: -18, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.surface, gap: spacing.md }}>
      <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.goldLight, borderColor: colors.goldSoft }}>
        <View style={{ alignItems: 'center', minWidth: 90, gap: spacing.xxs }}><AppText variant="title" style={{ color: colors.primaryDark, fontSize: 36, lineHeight: 42 }}>4.8</AppText><Stars /><AppText variant="caption" muted>120 ratings</AppText></View>
        <View style={{ flex: 1, gap: spacing.xxs }}>{([{ stars: 5, width: '82%' }, { stars: 4, width: '14%' }, { stars: 3, width: '4%' }] as const).map((row) => <View key={row.stars} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}><AppText variant="caption" muted>{row.stars}</AppText><View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' }}><View style={{ width: row.width, height: '100%', borderRadius: 4, backgroundColor: colors.gold }} /></View></View>)}</View>
      </SurfaceCard>
      <AppText variant="subtitle" style={{ color: colors.primaryDark }}>Recent reviews</AppText>
      {reviews.map((review) => <SurfaceCard key={review.title} style={{ gap: spacing.xs, padding: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Stars count={5} /><AppText variant="caption" muted>{review.date}</AppText></View>
        <AppText variant="label" style={{ color: colors.primaryDark }}>{review.title}</AppText>
        <AppText variant="caption" muted>{review.detail}</AppText>
      </SurfaceCard>)}
    </View>
  </AppScreen>;
}
