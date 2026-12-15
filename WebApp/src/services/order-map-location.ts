export type MapCoordinate = { latitude: number; longitude: number };
export type DrivingRoute = { coordinates: [number, number][]; distanceMeters: number; durationSeconds: number };

const geocodeBase = import.meta.env.VITE_GEOCODING_API_URL?.trim() || "https://photon.komoot.io";
const routingBase = import.meta.env.VITE_ROUTING_API_URL?.trim() || "https://router.project-osrm.org";
const geocodeCache = new Map<string, MapCoordinate>();
const routeCache = new Map<string, DrivingRoute>();

function validCoordinate(longitude: unknown, latitude: unknown): longitude is number {
  return typeof longitude === "number" && Number.isFinite(longitude) && Math.abs(longitude) <= 180
    && typeof latitude === "number" && Number.isFinite(latitude) && Math.abs(latitude) <= 90;
}

export async function geocodeOrderAddress(address: string, pincode?: string, signal?: AbortSignal): Promise<MapCoordinate> {
  const query = [address.trim(), pincode?.trim(), "India"].filter(Boolean).join(", ");
  const key = query.toLocaleLowerCase();
  const cached = geocodeCache.get(key);
  if (cached) return cached;
  if (!address.trim() || address.trim() === "—") throw new Error("No address is available to locate.");
  const url = new URL("/api/", `${geocodeBase.replace(/\/$/, "")}/`);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "5");
  url.searchParams.set("lang", "en");
  const response = await fetch(url, { signal, headers: { Accept: "application/geo+json" } });
  if (!response.ok) throw new Error("Address lookup is temporarily unavailable.");
  const body = await response.json() as { features?: Array<{ geometry?: { coordinates?: [number, number] }; properties?: { countrycode?: string } }> };
  const feature = body.features?.find((item) => item.properties?.countrycode?.toLowerCase() === "in"
    && item.geometry?.coordinates && validCoordinate(item.geometry.coordinates[0], item.geometry.coordinates[1]));
  if (!feature?.geometry?.coordinates) throw new Error("No matching Indian location was found for this address.");
  const [longitude, latitude] = feature.geometry.coordinates;
  const point = { latitude, longitude };
  geocodeCache.set(key, point);
  if (geocodeCache.size > 200) geocodeCache.delete(geocodeCache.keys().next().value!);
  return point;
}

export async function fetchDrivingRoute(origin: MapCoordinate, destination: MapCoordinate, signal?: AbortSignal): Promise<DrivingRoute> {
  const key = [origin.longitude, origin.latitude, destination.longitude, destination.latitude].map((value) => value.toFixed(5)).join(",");
  const cached = routeCache.get(key);
  if (cached) return cached;
  const coordinates = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  const response = await fetch(`${routingBase.replace(/\/$/, "")}/route/v1/driving/${coordinates}?overview=full&geometries=geojson`, { signal });
  if (!response.ok) throw new Error("Road routing is temporarily unavailable.");
  const body = await response.json() as { code?: string; routes?: Array<{ geometry?: { coordinates?: [number, number][] }; distance?: number; duration?: number }> };
  const route = body.code === "Ok" ? body.routes?.[0] : undefined;
  if (!route?.geometry?.coordinates || route.geometry.coordinates.length < 2 || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) {
    throw new Error("No drivable road route was found between these locations.");
  }
  const result = { coordinates: route.geometry.coordinates, distanceMeters: route.distance!, durationSeconds: route.duration! };
  routeCache.set(key, result);
  if (routeCache.size > 100) routeCache.delete(routeCache.keys().next().value!);
  return result;
}
