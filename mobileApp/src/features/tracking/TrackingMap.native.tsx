import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, TurboModuleRegistry, View } from 'react-native';
import { Image } from 'expo-image';
import type * as MapLibreModule from '@maplibre/maplibre-react-native';
import type { TrackingLocation } from '@/services/tracking-service';
import { getRouteProgress, splitRouteAtProgress, type DrivingRoute, type RouteCoordinate, type RouteProgress } from '@/features/tracking/routing-service';
import { env } from '@/core/config/env';

const mapLibre: typeof MapLibreModule | null = TurboModuleRegistry.get('MLRNCameraModule')
  // The optional native module check must run before evaluating MapLibre's enforcing TurboModule imports.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? require('@maplibre/maplibre-react-native') as typeof MapLibreModule
  : null;
type CameraRef = MapLibreModule.CameraRef;
const mapStyle = env.mapStyleUrl || 'https://tiles.openfreemap.org/styles/positron';
type Coordinate = { latitude: number; longitude: number };
type Stop = 'pickup' | 'destination';
type Props = {
  location: TrackingLocation | null;
  pickup?: Coordinate | null;
  drop?: Coordinate | null;
  destination?: Coordinate | null;
  pickupAddress?: string;
  destinationAddress?: string;
  route?: DrivingRoute | null;
  routeRequestComplete?: boolean;
  followCamera?: boolean;
  bottomPadding?: number;
  onFollowChange?: (following: boolean) => void;
};

function asFeature(coordinates: number[][]) {
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'LineString' as const, coordinates },
  };
}

function shortestBearing(from: number, to: number, fraction: number): number {
  const difference = ((to - from + 540) % 360) - 180;
  return (from + difference * fraction + 360) % 360;
}

function bearingBetween(from: RouteCoordinate, to: RouteCoordinate): number {
  const radians = Math.PI / 180;
  const latitudeFrom = from[1] * radians;
  const latitudeTo = to[1] * radians;
  const longitudeDelta = (to[0] - from[0]) * radians;
  const y = Math.sin(longitudeDelta) * Math.cos(latitudeTo);
  const x = Math.cos(latitudeFrom) * Math.sin(latitudeTo) - Math.sin(latitudeFrom) * Math.cos(latitudeTo) * Math.cos(longitudeDelta);
  return (Math.atan2(y, x) / radians + 360) % 360;
}

export function TrackingMap({
  location,
  pickup,
  drop,
  destination: destinationProp,
  pickupAddress = '',
  destinationAddress = '',
  route,
  routeRequestComplete = true,
  followCamera = true,
  bottomPadding = 0,
  onFollowChange,
}: Props) {
  const destination = destinationProp ?? drop;
  const camera = useRef<CameraRef>(null);
  const hasInitialFit = useRef(false);
  const lastCameraUpdateAt = useRef(0);
  const [selectedStop, setSelectedStop] = useState<Stop | null>(null);
  const [mapError, setMapError] = useState(false);
  const [displayLocation, setDisplayLocation] = useState<TrackingLocation | null>(location);
  const displayLocationRef = useRef<TrackingLocation | null>(location);
  const routeProgress: RouteProgress | null = useMemo(
    () => (route && location ? getRouteProgress(route, location) : null),
    [location, route],
  );
  const splitRoute = useMemo(
    () => (route ? splitRouteAtProgress(route.coordinates, routeProgress?.fraction ?? 0) : null),
    [route, routeProgress?.fraction],
  );
  const routeHeading = useMemo(() => {
    const remaining = splitRoute?.remaining ?? [];
    if (remaining.length > 1) return bearingBetween(remaining[0], remaining[1]);
    const completed = splitRoute?.completed ?? [];
    if (completed.length > 1) return bearingBetween(completed[completed.length - 2], completed[completed.length - 1]);
    return null;
  }, [splitRoute]);
  const completedRouteData = useMemo(
    () => asFeature(splitRoute?.completed ?? []),
    [splitRoute?.completed],
  );
  const remainingRouteData = useMemo(
    () => asFeature(splitRoute?.remaining ?? []),
    [splitRoute?.remaining],
  );

  const markerTarget = useMemo<TrackingLocation | null>(() => {
    if (!location) return null;
    if (!routeProgress || routeProgress.distanceFromRouteMeters > 60) return location;
    return { ...location, longitude: routeProgress.snappedCoordinate[0], latitude: routeProgress.snappedCoordinate[1], heading: location.heading ?? routeHeading };
  }, [location, routeProgress, routeHeading]);

  useEffect(() => {
    if (!markerTarget) return;
    const from = displayLocationRef.current;
    if (!from) {
      const frame = requestAnimationFrame(() => {
        displayLocationRef.current = markerTarget;
        setDisplayLocation(markerTarget);
      });
      return () => cancelAnimationFrame(frame);
    }
    const to = markerTarget;
    const latitudeDelta = to.latitude - from.latitude;
    const longitudeDelta = ((to.longitude - from.longitude + 540) % 360) - 180;
    const distance = Math.hypot(latitudeDelta, longitudeDelta * Math.cos(from.latitude * Math.PI / 180)) * 111_000;
    if (distance < 1.5) {
      const frame = requestAnimationFrame(() => {
        displayLocationRef.current = to;
        setDisplayLocation(to);
      });
      return () => cancelAnimationFrame(frame);
    }
    const sampleDelta = Date.parse(to.recordedAt) - Date.parse(from.recordedAt);
    const duration = Math.max(650, Math.min(2600, Number.isFinite(sampleDelta) && sampleDelta > 0 ? sampleDelta : 1500));
    const startedAt = Date.now();
    let frame = 0;
    let lastUpdate = 0;
    const animate = () => {
      const now = Date.now();
      const progress = Math.min(1, (now - startedAt) / duration);
      if (now - lastUpdate >= 33 || progress === 1) {
        lastUpdate = now;
        const nextLocation = {
          ...to,
          latitude: from.latitude + latitudeDelta * progress,
          longitude: from.longitude + longitudeDelta * progress,
          heading: from.heading != null && to.heading != null ? shortestBearing(from.heading, to.heading, progress) : to.heading,
        };
        displayLocationRef.current = nextLocation;
        setDisplayLocation(nextLocation);
      }
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
    // Interpolation should restart only when a new GPS fix arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markerTarget?.latitude, markerTarget?.longitude, markerTarget?.recordedAt]);

  useEffect(() => {
    if (hasInitialFit.current || (!route && !routeRequestComplete)) return;
    const points = route?.coordinates ?? (pickup && destination
      ? [[pickup.longitude, pickup.latitude], [destination.longitude, destination.latitude]] as [number, number][]
      : []);
    if (points.length < 2) return;
    let west = Number.POSITIVE_INFINITY;
    let east = Number.NEGATIVE_INFINITY;
    let south = Number.POSITIVE_INFINITY;
    let north = Number.NEGATIVE_INFINITY;
    for (const [longitude, latitude] of points) {
      west = Math.min(west, longitude);
      east = Math.max(east, longitude);
      south = Math.min(south, latitude);
      north = Math.max(north, latitude);
    }
    camera.current?.fitBounds([west, south, east, north], {
      padding: { top: 142, left: 42, right: 42, bottom: bottomPadding + 28 },
      duration: 850,
      easing: 'ease',
    });
    hasInitialFit.current = true;
  }, [bottomPadding, destination, pickup, route, routeRequestComplete]);

  const targetLocation = displayLocation;

  useEffect(() => {
    const centerOn = markerTarget ?? displayLocationRef.current;
    if (!followCamera || !centerOn) return;
    const now = Date.now();
    if (now - lastCameraUpdateAt.current < 1400) return;
    lastCameraUpdateAt.current = now;
    camera.current?.easeTo({
      center: [centerOn.longitude, centerOn.latitude],
      zoom: 16.2,
      bearing: 0,
      duration: 900,
      easing: 'ease',
      padding: { top: 105, left: 20, right: 20, bottom: bottomPadding },
    });
  }, [bottomPadding, followCamera, markerTarget]);

  const onRegionWillChange = useCallback((event: { nativeEvent?: { userInteraction?: boolean } }) => {
    if (event.nativeEvent?.userInteraction) onFollowChange?.(false);
  }, [onFollowChange]);

  if (!mapLibre) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#e9eff3' }}><Text style={{ color: '#29455a', textAlign: 'center', fontWeight: '600' }}>Install the Android development build to use the MapLibre tracking map.</Text></View>;
  }
  if (mapError) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#e9eff3' }}><Text style={{ color: '#29455a', textAlign: 'center', fontWeight: '600' }}>The map style could not be loaded. Check your internet connection and try again.</Text></View>;
  }

  const { Camera, GeoJSONSource, Layer, Map, Marker } = mapLibre;
  const center: [number, number] = targetLocation
    ? [targetLocation.longitude, targetLocation.latitude]
    : pickup && destination
      ? [(pickup.longitude + destination.longitude) / 2, (pickup.latitude + destination.latitude) / 2]
      : [78.9629, 20.5937];
  const routeMiddle = route?.coordinates.length ? route.coordinates[Math.floor(route.coordinates.length / 2)] : null;
  const truckLocation = targetLocation ?? (routeMiddle ? { longitude: routeMiddle[0], latitude: routeMiddle[1], heading: 0 } : null);

  return (
    <Map
      mapStyle={mapStyle}
      style={{ flex: 1, width: '100%' }}
      attribution
      logo={false}
      compass={false}
      onRegionWillChange={onRegionWillChange}
      onPress={() => setSelectedStop(null)}
      onDidFailLoadingMap={() => setMapError(true)}
      onDidFinishLoadingMap={() => setMapError(false)}
    >
      <Camera
        ref={camera}
        initialViewState={{ center, zoom: route ? 11 : targetLocation ? 16 : 5, bearing: 0, pitch: 0 }}
      />

      {route && splitRoute ? (
        <GeoJSONSource id="delivery-route-base" data={asFeature(route.coordinates)}>
          <Layer id="delivery-route-casing" type="line" source="delivery-route-base" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': '#ffffff', 'line-width': 9, 'line-opacity': 0.88 }} />
        </GeoJSONSource>
      ) : null}
      {route && splitRoute?.remaining.length ? (
        <GeoJSONSource id="delivery-route-remaining" data={remainingRouteData}>
          <Layer id="delivery-route-active-line" type="line" source="delivery-route-remaining" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': '#171B24', 'line-width': 5, 'line-opacity': 0.96 }} />
        </GeoJSONSource>
      ) : null}
      {route && (splitRoute?.completed.length ?? 0) > 1 ? (
        <GeoJSONSource id="delivery-route-completed" data={completedRouteData}>
          <Layer id="delivery-route-completed-line" type="line" source="delivery-route-completed" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': '#171B24', 'line-width': 5, 'line-opacity': 0.92 }} />
        </GeoJSONSource>
      ) : null}

      {pickup ? (
        <Marker id="pickup-location" lngLat={[pickup.longitude, pickup.latitude]} anchor="bottom" onPress={() => setSelectedStop(selectedStop === 'pickup' ? null : 'pickup')}>
          <View style={{ alignItems: 'center' }}>
            {selectedStop === 'pickup' ? <View style={{ maxWidth: 210, marginBottom: 7, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, backgroundColor: '#fff', elevation: 4 }}><Text numberOfLines={2} style={{ color: '#101F42', fontSize: 11, fontWeight: '700' }}>{pickupAddress || 'Pickup'}</Text></View> : null}
            <Image source={require('../../../assets/icons/pickup_green_pin.svg')} contentFit="contain" style={{ width: 36, height: 45 }} />
          </View>
        </Marker>
      ) : null}
      {destination ? (
        <Marker id="destination-location" lngLat={[destination.longitude, destination.latitude]} anchor="bottom" onPress={() => setSelectedStop(selectedStop === 'destination' ? null : 'destination')}>
          <View style={{ alignItems: 'center' }}>
            {selectedStop === 'destination' ? <View style={{ maxWidth: 210, marginBottom: 7, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, backgroundColor: '#fff', elevation: 4 }}><Text numberOfLines={2} style={{ color: '#101F42', fontSize: 11, fontWeight: '700' }}>{destinationAddress || 'Destination'}</Text></View> : null}
            <Image source={require('../../../assets/icons/destination_red_pin.svg')} contentFit="contain" style={{ width: 36, height: 45 }} />
          </View>
        </Marker>
      ) : null}
      {truckLocation ? (
        <Marker id="driver-vehicle" lngLat={[truckLocation.longitude, truckLocation.latitude]} anchor="center">
          <View style={{ width: 58, height: 38, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${(truckLocation.heading ?? 0) - 90}deg` }] }}>
            <Image source={require('../../../assets/icons/live_tracking_truck.png')} contentFit="contain" style={{ width: 54, height: 28 }} />
            <View style={{ position: 'absolute', top: 0, right: 0, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#26A269' }} />
          </View>
        </Marker>
      ) : null}
    </Map>
  );
}
