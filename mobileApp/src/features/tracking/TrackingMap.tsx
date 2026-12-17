import { Text, View } from 'react-native';
import type { TrackingLocation } from '@/services/tracking-service';
import type { DrivingRoute } from '@/features/tracking/routing-service';
type Coordinate = { latitude: number; longitude: number };
type Props = { location: TrackingLocation | null; path?: TrackingLocation[]; pickup?: Coordinate | null; drop?: Coordinate | null; destination?: Coordinate | null; pickupAddress?: string; destinationAddress?: string; route?: DrivingRoute | null; routeRequestComplete?: boolean; followCamera?: boolean; bottomPadding?: number; onFollowChange?: (following: boolean) => void };
export function TrackingMap({ location, pickup, drop, destination, route }: Props) {
  const to = destination ?? drop;
  return <View style={{ flex: 1, minHeight: 190, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F6F7FB' }}><Text style={{ color: '#101F42', textAlign: 'center', fontWeight: '600' }}>{route ? `${(route.distanceMeters / 1000).toFixed(1)} km road route${route.durationSeconds ? ` · ${Math.max(1, Math.round(route.durationSeconds / 60))} min` : ''}` : location ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}` : pickup && to ? 'Pickup and destination set' : 'Waiting for driver location'}</Text></View>;
}
