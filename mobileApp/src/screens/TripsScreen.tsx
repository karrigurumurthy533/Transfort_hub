import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { AppScreen } from '@/shared/components/app-screen';
import { AppText } from '@/shared/components/app-text';
import { StatusPill } from '@/shared/components/status-pill';
import { SurfaceCard } from '@/shared/components/surface-card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const filters = ['All', 'Completed', 'Cancelled'] as const;
type HistoryFilter = (typeof filters)[number];

const trips = [
  { id: 'TH-4821', date: '28 Nov 2026', time: '10:40 AM', pickup: 'City Center', dropoff: 'Green Park', fare: '450', status: 'Completed' },
  { id: 'TH-4817', date: '27 Nov 2026', time: '04:15 PM', pickup: 'Central Market', dropoff: 'Lake View Road', fare: '620', status: 'Completed' },
  { id: 'TH-4809', date: '25 Nov 2026', time: '09:20 AM', pickup: 'Old Town', dropoff: 'Tech Park', fare: '0', status: 'Cancelled' },
] as const;

export default function TripsScreen() {
  const [selected, setSelected] = useState<HistoryFilter>('All');
  const visibleTrips = selected === 'All' ? trips : trips.filter((trip) => trip.status === selected);
  const completedCount = trips.filter((trip) => trip.status === 'Completed').length;
  const cancelledCount = trips.filter((trip) => trip.status === 'Cancelled').length;

  return (
    <AppScreen backgroundColor={colors.white} edges={['top', 'left', 'right']} scrollContentStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0, backgroundColor: colors.surface }} contentStyle={{ flex: 1, maxWidth: 600, gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, backgroundColor: colors.white }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#F5F6F9', borderWidth: 1, borderColor: '#ECEEF3' }}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} tintColor={colors.text} size={20} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow" style={{ color: colors.brandRedDark }}>YOUR ACTIVITY</AppText>
          <AppText variant="title" style={{ color: '#1E2330', fontSize: 22 }}>Trip History</AppText>
        </View>
        <SymbolView name={{ ios: 'clock.arrow.circlepath', android: 'history', web: 'history' }} tintColor={colors.brandRed} size={24} />
      </View>

      <View style={{ flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, backgroundColor: colors.white, gap: spacing.md }}>
        <SurfaceCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.white, borderRadius: 18, borderColor: '#ECEEF3', elevation: 1 }}>
          <View style={{ width: 50, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.brandRedPale }}>
            <SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={colors.brandRed} size={24} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label" style={{ color: '#1E2330' }}>Trip activity</AppText>
            <AppText variant="caption" muted>{trips.length} recent trips</AppText>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 3 }}>
            <AppText variant="caption" style={{ color: colors.success, fontWeight: '700' }}>{completedCount} completed</AppText>
            <AppText variant="caption" style={{ color: colors.danger, fontWeight: '700' }}>{cancelledCount} cancelled</AppText>
          </View>
        </SurfaceCard>

        <View style={{ flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: colors.brandRedPale, gap: 4 }}>
          {filters.map((filter) => (
            <Pressable key={filter} accessibilityRole="button" accessibilityState={{ selected: selected === filter }} onPress={() => setSelected(filter)} style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: selected === filter ? colors.brandRed : 'transparent' }}>
              <AppText variant="caption" style={{ color: selected === filter ? colors.white : colors.textMuted, fontWeight: '700' }}>{filter}</AppText>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="subtitle" style={{ color: '#1E2330' }}>Recent trips</AppText>
          <AppText variant="caption" muted>Review your completed and cancelled deliveries.</AppText>
        </View>

        {visibleTrips.map((trip) => (
          <SurfaceCard key={trip.id} style={{ gap: spacing.sm, padding: spacing.md, borderRadius: 18, borderColor: '#ECEEF3', elevation: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                <SymbolView name={{ ios: 'shippingbox.fill', android: 'local_shipping', web: 'local_shipping' }} tintColor={colors.brandRed} size={18} />
                <AppText variant="label" style={{ color: '#1E2330' }}>Trip {trip.id}</AppText>
              </View>
              <StatusPill label={trip.status} status={trip.status === 'Completed' ? 'success' : 'danger'} />
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xxs }}>
              <View style={{ alignItems: 'center', paddingTop: 3 }}>
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brandRed }} />
                <View style={{ width: 1, height: 23, backgroundColor: colors.border }} />
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brandRedDark }} />
              </View>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <AppText variant="caption" style={{ color: '#1E2330', fontWeight: '600' }}>{trip.pickup}</AppText>
                <AppText variant="caption" style={{ color: '#1E2330', fontWeight: '600' }}>{trip.dropoff}</AppText>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xxs }}>
                <SymbolView name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }} tintColor={colors.textMuted} size={15} />
                <AppText variant="caption" muted>{trip.date} · {trip.time}</AppText>
              </View>
              <AppText variant="label" style={{ color: trip.status === 'Completed' ? colors.success : colors.textMuted }}>{trip.status === 'Completed' ? 'Rs. ' + trip.fare : '—'}</AppText>
            </View>
          </SurfaceCard>
        ))}

        {visibleTrips.length === 0 ? (
          <SurfaceCard style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl, borderColor: '#ECEEF3', elevation: 1 }}>
            <View style={{ width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: colors.brandRedPale }}>
              <SymbolView name={{ ios: 'tray', android: 'inbox', web: 'inbox' }} tintColor={colors.brandRed} size={26} />
            </View>
            <AppText variant="label" style={{ color: '#1E2330' }}>No trips in this filter</AppText>
            <AppText variant="caption" muted>Try another trip status.</AppText>
          </SurfaceCard>
        ) : null}
      </View>
    </AppScreen>
  );
}
