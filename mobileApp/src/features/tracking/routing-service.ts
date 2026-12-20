import { env } from '@/core/config/env';

export type RouteCoordinate = [longitude: number, latitude: number];

export type DrivingRoute = {
  coordinates: RouteCoordinate[];
  distanceMeters: number;
  durationSeconds: number;
};

export type RouteProgress = {
  fraction: number;
  completedDistanceMeters: number;
  remainingDistanceMeters: number;
  remainingDurationSeconds: number;
  distanceFromRouteMeters: number;
  snappedCoordinate: RouteCoordinate;
};

type Coordinate = { latitude: number; longitude: number };
type OsrmRouteResponse = {
  code?: string;
  routes?: {
    distance?: number;
    duration?: number;
    geometry?: { coordinates?: number[][] };
  }[];
};

const routingBaseUrl = (env.routingApiUrl || 'https://router.project-osrm.org').replace(/\/+$/, '');
const routeCache = new Map<string, { route: DrivingRoute; expiresAt: number }>();
const ROUTE_CACHE_MS = 10 * 60_000;

export async function getDrivingRoute(
  pickup: Coordinate,
  destination: Coordinate,
  signal?: AbortSignal,
): Promise<DrivingRoute> {
  const key = [pickup.latitude, pickup.longitude, destination.latitude, destination.longitude].map((value) => value.toFixed(5)).join(',');
  const cached = routeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.route;

  const routeUrl = `${routingBaseUrl}/route/v1/driving/${pickup.longitude},${pickup.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson&steps=false`;
  const response = await fetch(routeUrl, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Road route is temporarily unavailable');
  const payload = await response.json() as OsrmRouteResponse;
  const firstRoute = payload.routes?.[0];
  const coordinates = firstRoute?.geometry?.coordinates;
  if (payload.code !== 'Ok' || !firstRoute || !Array.isArray(coordinates) || coordinates.length < 2) {
    throw new Error('No road route is available for these locations');
  }

  const route: DrivingRoute = {
    coordinates: coordinates
      .filter((point): point is [number, number] => point.length >= 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]))
      .map(([longitude, latitude]) => [longitude, latitude]),
    distanceMeters: Number(firstRoute.distance),
    durationSeconds: Number(firstRoute.duration),
  };
  if (route.coordinates.length < 2 || !Number.isFinite(route.distanceMeters) || !Number.isFinite(route.durationSeconds)) {
    throw new Error('The routing service returned an invalid route');
  }
  routeCache.set(key, { route, expiresAt: Date.now() + ROUTE_CACHE_MS });
  return route;
}

function haversineMeters(a: RouteCoordinate, b: RouteCoordinate): number {
  const radians = Math.PI / 180;
  const latitudeDelta = (b[1] - a[1]) * radians;
  const longitudeDelta = (b[0] - a[0]) * radians;
  const latitudeA = a[1] * radians;
  const latitudeB = b[1] * radians;
  const h = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(latitudeA) * Math.cos(latitudeB) * Math.sin(longitudeDelta / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function getRouteProgress(route: DrivingRoute, location: Coordinate): RouteProgress {
  const target: RouteCoordinate = [location.longitude, location.latitude];
  let totalPolylineMeters = 0;
  const cumulativeDistances = [0];
  for (let index = 1; index < route.coordinates.length; index += 1) {
    totalPolylineMeters += haversineMeters(route.coordinates[index - 1], route.coordinates[index]);
    cumulativeDistances.push(totalPolylineMeters);
  }

  let closestDistance = Number.POSITIVE_INFINITY;
  let completedDistanceMeters = 0;
  let snappedCoordinate = route.coordinates[0];
  for (let index = 0; index < route.coordinates.length - 1; index += 1) {
    const start = route.coordinates[index];
    const end = route.coordinates[index + 1];
    const cosine = Math.cos(target[1] * Math.PI / 180);
    const endX = (end[0] - start[0]) * cosine;
    const endY = end[1] - start[1];
    const targetX = (target[0] - start[0]) * cosine;
    const targetY = target[1] - start[1];
    const denominator = endX * endX + endY * endY;
    const fraction = denominator === 0 ? 0 : Math.max(0, Math.min(1, (targetX * endX + targetY * endY) / denominator));
    const snapped: RouteCoordinate = [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction];
    const distance = haversineMeters(target, snapped);
    if (distance < closestDistance) {
      closestDistance = distance;
      snappedCoordinate = snapped;
      completedDistanceMeters = cumulativeDistances[index] + haversineMeters(start, end) * fraction;
    }
  }

  const fraction = totalPolylineMeters > 0 ? Math.max(0, Math.min(1, completedDistanceMeters / totalPolylineMeters)) : 0;
  return {
    fraction,
    completedDistanceMeters: route.distanceMeters * fraction,
    remainingDistanceMeters: route.distanceMeters * (1 - fraction),
    remainingDurationSeconds: route.durationSeconds * (1 - fraction),
    distanceFromRouteMeters: closestDistance,
    snappedCoordinate,
  };
}

export function splitRouteAtProgress(coordinates: RouteCoordinate[], fraction: number): {
  completed: RouteCoordinate[];
  remaining: RouteCoordinate[];
} {
  if (coordinates.length < 2) return { completed: [], remaining: coordinates };
  const targetDistance = Math.max(0, Math.min(1, fraction)) * coordinates.reduce((distance, point, index) => (
    index === 0 ? distance : distance + haversineMeters(coordinates[index - 1], point)
  ), 0);
  const completed: RouteCoordinate[] = [coordinates[0]];
  let travelled = 0;
  for (let index = 1; index < coordinates.length; index += 1) {
    const previous = coordinates[index - 1];
    const current = coordinates[index];
    const segment = haversineMeters(previous, current);
    if (travelled + segment >= targetDistance) {
      const withinSegment = segment === 0 ? 0 : (targetDistance - travelled) / segment;
      const split: RouteCoordinate = [
        previous[0] + (current[0] - previous[0]) * withinSegment,
        previous[1] + (current[1] - previous[1]) * withinSegment,
      ];
      completed.push(split);
      return { completed, remaining: [split, ...coordinates.slice(index)] };
    }
    completed.push(current);
    travelled += segment;
  }
  return { completed, remaining: [coordinates[coordinates.length - 1]] };
}

