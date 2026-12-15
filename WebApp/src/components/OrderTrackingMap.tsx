import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, type GeoJSONSource } from 'maplibre-gl';
import type { Feature, FeatureCollection, LineString } from 'geojson';
import { fetchDrivingRoute, type DrivingRoute } from '../services/order-map-location';
import 'maplibre-gl/dist/maplibre-gl.css';

export type MapPoint = { latitude: number; longitude: number };
export type DriverTrackPoint = MapPoint & { recorded_at: string };
export type DriverMapLocation = DriverTrackPoint & { heading?: number | null };
type Props = {
  pickup: MapPoint | null; destination: MapPoint | null; driverPath: DriverTrackPoint[]; driverLocation: DriverMapLocation | null;
  vehicleLabel?: string; pickupLabel?: string; destinationLabel?: string;
  trackingStatus?: string; assigned?: boolean; locationResolving?: boolean; locationError?: string;
};
type LineFeatureCollection = FeatureCollection<LineString>;
const emptyLines: LineFeatureCollection = { type: 'FeatureCollection', features: [] };
const mapStyle = import.meta.env.VITE_MAP_STYLE_URL?.trim() || 'https://tiles.openfreemap.org/styles/liberty';

function asLine(coordinates: [number, number][]): LineFeatureCollection {
  if (coordinates.length < 2) return emptyLines;
  const feature: Feature<LineString> = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } };
  return { type: 'FeatureCollection', features: [feature] };
}

function makeStopMarker(label: 'P' | 'D', color: string) {
  const element = document.createElement('div');
  element.className = `order-map-marker order-map-marker-${label.toLowerCase()}`;
  element.style.setProperty('--stop-color', color);
  element.innerHTML = `<span>${label === 'P' ? 'Pickup' : 'Destination'}</span><i>${label}</i>`;
  return element;
}
function makeVehicleMarker(label?: string) {
  const element = document.createElement('div');
  element.className = 'order-map-vehicle-marker';
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', label ? `Delivery vehicle ${label}` : 'Delivery vehicle');
  element.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></svg>';
  return element;
}
const distanceText = (meters: number) => meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(meters / 10) * 10)} m`;
const durationText = (seconds: number) => `${Math.max(1, Math.round(seconds / 60))} min`;

function routeProgress(route: DrivingRoute, location: MapPoint) {
  const line = route.coordinates;
  const meanLat = location.latitude * Math.PI / 180;
  const metersPerLon = 111320 * Math.max(0.01, Math.cos(meanLat));
  const metersPerLat = 110540;
  const distances: number[] = [0];
  for (let i = 1; i < line.length; i++) {
    const dx = (line[i][0] - line[i - 1][0]) * metersPerLon;
    const dy = (line[i][1] - line[i - 1][1]) * metersPerLat;
    distances[i] = distances[i - 1] + Math.hypot(dx, dy);
  }
  let best = { gap: Number.POSITIVE_INFINITY, progress: 0 };
  for (let i = 1; i < line.length; i++) {
    const ax = (line[i - 1][0] - location.longitude) * metersPerLon;
    const ay = (line[i - 1][1] - location.latitude) * metersPerLat;
    const bx = (line[i][0] - location.longitude) * metersPerLon;
    const by = (line[i][1] - location.latitude) * metersPerLat;
    const sx = bx - ax; const sy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * sx + ay * sy) / Math.max(1e-9, sx * sx + sy * sy)));
    const gap = Math.hypot(ax + sx * t, ay + sy * t);
    if (gap < best.gap) best = { gap, progress: distances[i - 1] + (distances[i] - distances[i - 1]) * t };
  }
  return best.gap < 250 ? Math.min(route.distanceMeters, best.progress * route.distanceMeters / Math.max(1, distances.at(-1) || 1)) : null;
}

function snapToRoad(route: DrivingRoute, location: MapPoint): [number, number] | null {
  const line = route.coordinates;
  const meanLat = location.latitude * Math.PI / 180;
  const metersPerLon = 111320 * Math.max(0.01, Math.cos(meanLat));
  const metersPerLat = 110540;
  let nearest: { gap: number; point: [number, number] } | null = null;
  for (let i = 1; i < line.length; i++) {
    const ax = (line[i - 1][0] - location.longitude) * metersPerLon;
    const ay = (line[i - 1][1] - location.latitude) * metersPerLat;
    const bx = (line[i][0] - location.longitude) * metersPerLon;
    const by = (line[i][1] - location.latitude) * metersPerLat;
    const sx = bx - ax; const sy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * sx + ay * sy) / Math.max(1e-9, sx * sx + sy * sy)));
    const gap = Math.hypot(ax + sx * t, ay + sy * t);
    if (!nearest || gap < nearest.gap) nearest = { gap, point: [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t] };
  }
  return nearest && nearest.gap <= 120 ? nearest.point : null;
}

export function OrderTrackingMap({ pickup, destination, driverPath, driverLocation, vehicleLabel, pickupLabel, destinationLabel, trackingStatus, assigned, locationResolving, locationError }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pickupMarkerRef = useRef<Marker | null>(null);
  const destinationMarkerRef = useRef<Marker | null>(null);
  const vehicleMarkerRef = useRef<Marker | null>(null);
  const animationRef = useRef<number | null>(null);
  const previousGpsRef = useRef<DriverMapLocation | null>(null);
  const hasFitRef = useRef(false);
  const hasFitRoadRef = useRef(false);
  const styleLoadedRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [route, setRoute] = useState<DrivingRoute | null>(null);
  const [routeError, setRouteError] = useState('');
  const [following, setFollowing] = useState(false);
  const isActive = trackingStatus?.toUpperCase() === 'ACTIVE';

  useEffect(() => {
    if (!pickup || !destination) { setRoute(null); setRouteError(''); return; }
    const controller = new AbortController();
    fetchDrivingRoute(pickup, destination, controller.signal)
      .then((value) => { setRoute(value); setRouteError(''); })
      .catch((reason: unknown) => { if (!controller.signal.aborted) { setRoute(null); setRouteError(reason instanceof Error ? reason.message : 'Road routing is unavailable.'); } });
    return () => controller.abort();
  }, [destination?.latitude, destination?.longitude, pickup?.latitude, pickup?.longitude]);

  const validPath = useMemo(() => driverPath.filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude)).map((point) => [point.longitude, point.latitude] as [number, number]), [driverPath]);
  const driverLine = useMemo(() => asLine(validPath), [validPath]);
  const routeLine = useMemo(() => asLine(route?.coordinates ?? []), [route]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const initialCenter = driverLocation ?? pickup ?? destination;
    const map = new MapLibreMap({
      container: containerRef.current,
      style: mapStyle,
      ...(initialCenter ? { center: [initialCenter.longitude, initialCenter.latitude] as [number, number], zoom: 13 } : {}),
      attributionControl: { compact: true },
    });
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.on('dragstart', () => setFollowing(false));
    map.on('error', (event) => {
      const error = (event as unknown as { error?: { message?: string } }).error;
      if (error) console.error('[OrderTrackingMap] MapLibre resource error:', error.message ?? error);
    });
    const styleLoadTimeout = window.setTimeout(() => {
      if (!styleLoadedRef.current) setMapError(true);
    }, 15_000);
    map.on('style.load', () => {
      styleLoadedRef.current = true;
      window.clearTimeout(styleLoadTimeout);
      setMapError(false);
      map.addSource('order-planned-route', { type: 'geojson', data: emptyLines });
      map.addLayer({ id: 'order-planned-route-casing', type: 'line', source: 'order-planned-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 10, 'line-opacity': 0.98 } });
      map.addLayer({ id: 'order-planned-route-line', type: 'line', source: 'order-planned-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#2477e8', 'line-width': 6, 'line-opacity': 0.98 } });
      map.addSource('order-driver-trace', { type: 'geojson', data: emptyLines });
      map.addLayer({ id: 'order-driver-trace-casing', type: 'line', source: 'order-driver-trace', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 8 } });
      map.addLayer({ id: 'order-driver-trace-line', type: 'line', source: 'order-driver-trace', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#26a56b', 'line-width': 5 } });
      setMapReady(true);
    });
    mapRef.current = map;
    return () => {
      window.clearTimeout(styleLoadTimeout);
      if (animationRef.current != null) cancelAnimationFrame(animationRef.current);
      pickupMarkerRef.current?.remove(); destinationMarkerRef.current?.remove(); vehicleMarkerRef.current?.remove();
      styleLoadedRef.current = false;
      map.remove(); mapRef.current = null; setMapReady(false);
    };
    // The map instance is created once; sources, markers and camera update below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    (map.getSource('order-planned-route') as GeoJSONSource | undefined)?.setData(routeLine);
    (map.getSource('order-driver-trace') as GeoJSONSource | undefined)?.setData(driverLine);
    if (pickup) {
      if (!pickupMarkerRef.current) pickupMarkerRef.current = new Marker({ element: makeStopMarker('P', '#15976b'), anchor: 'bottom' });
      pickupMarkerRef.current.setLngLat([pickup.longitude, pickup.latitude]).addTo(map);
      pickupMarkerRef.current.getElement().setAttribute('aria-label', pickupLabel || 'Pickup point');
    } else pickupMarkerRef.current?.remove();
    if (destination) {
      if (!destinationMarkerRef.current) destinationMarkerRef.current = new Marker({ element: makeStopMarker('D', '#d84e4e'), anchor: 'bottom' });
      destinationMarkerRef.current.setLngLat([destination.longitude, destination.latitude]).addTo(map);
      destinationMarkerRef.current.getElement().setAttribute('aria-label', destinationLabel || 'Destination point');
    } else destinationMarkerRef.current?.remove();

    if (driverLocation) {
      if (!vehicleMarkerRef.current) vehicleMarkerRef.current = new Marker({ element: makeVehicleMarker(vehicleLabel), anchor: 'center', rotationAlignment: 'map' }).setLngLat([driverLocation.longitude, driverLocation.latitude]).addTo(map);
      const marker = vehicleMarkerRef.current;
      marker.getElement().classList.toggle('live', isActive);
      marker.getElement().setAttribute('aria-label', vehicleLabel ? `Delivery vehicle ${vehicleLabel}` : 'Delivery vehicle');
      const from = marker.getLngLat();
      const gpsTarget = [driverLocation.longitude, driverLocation.latitude] as [number, number];
      const target = route ? snapToRoad(route, driverLocation) ?? gpsTarget : gpsTarget;
      const old = previousGpsRef.current;
      const fromPoint = [from.lng, from.lat] as [number, number];
      const start = performance.now(); const duration = old ? 6500 : 0;
      if (animationRef.current != null) cancelAnimationFrame(animationRef.current);
      const bearing = driverLocation.heading ?? (old ? (Math.atan2(target[0] - fromPoint[0], target[1] - fromPoint[1]) * 180 / Math.PI + 360) % 360 : 0);
      const animate = (now: number) => {
        const progress = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
        const ease = progress * progress * (3 - 2 * progress);
        const position: [number, number] = [fromPoint[0] + (target[0] - fromPoint[0]) * ease, fromPoint[1] + (target[1] - fromPoint[1]) * ease];
        marker.setLngLat(position).setRotation(bearing);
        if (progress < 1) animationRef.current = requestAnimationFrame(animate);
        else animationRef.current = null;
      };
      animationRef.current = requestAnimationFrame(animate);
      previousGpsRef.current = driverLocation;
      if (!old && isActive) setFollowing(true);
      if (following) map.easeTo({ center: target, zoom: Math.max(map.getZoom(), 14), duration: 850 });
    } else {
      vehicleMarkerRef.current?.remove(); previousGpsRef.current = null;
    }

    if (!hasFitRef.current && (pickup || destination || driverLocation)) {
      const bounds = new LngLatBounds();
      if (pickup) bounds.extend([pickup.longitude, pickup.latitude]);
      if (destination) bounds.extend([destination.longitude, destination.latitude]);
      if (driverLocation) bounds.extend([driverLocation.longitude, driverLocation.latitude]);
      map.fitBounds(bounds, { padding: { top: 84, right: 70, bottom: 70, left: 70 }, maxZoom: 15, duration: 650 });
      hasFitRef.current = true;
    }
    if (route && !hasFitRoadRef.current) {
      const bounds = route.coordinates.reduce((result, point) => result.extend(point), new LngLatBounds());
      map.fitBounds(bounds, { padding: { top: 84, right: 70, bottom: 70, left: 70 }, maxZoom: 15, duration: 700 });
      hasFitRoadRef.current = true;
    }
  }, [destination, destinationLabel, driverLine, driverLocation, following, isActive, mapReady, pickup, pickupLabel, route, routeLine, vehicleLabel]);

  const fitRoute = () => {
    const map = mapRef.current;
    if (!map) return;
    const points = [...(route?.coordinates ?? []), ...validPath, ...(pickup ? [[pickup.longitude, pickup.latitude] as [number, number]] : []), ...(destination ? [[destination.longitude, destination.latitude] as [number, number]] : []), ...(driverLocation ? [[driverLocation.longitude, driverLocation.latitude] as [number, number]] : [])];
    if (!points.length) return;
    const bounds = points.reduce((result, point) => result.extend(point), new LngLatBounds());
    map.fitBounds(bounds, { padding: { top: 84, right: 70, bottom: 70, left: 70 }, maxZoom: 15, duration: 650 });
  };
  const recenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (driverLocation) { setFollowing(true); map.easeTo({ center: [driverLocation.longitude, driverLocation.latitude], zoom: Math.max(map.getZoom(), 14), duration: 650 }); }
    else { setFollowing(false); fitRoute(); }
  };
  const traveled = route && driverLocation ? routeProgress(route, driverLocation) : null;
  const remaining = route ? Math.max(0, route.distanceMeters - (traveled ?? 0)) : null;
  const eta = route ? route.durationSeconds * (remaining == null ? 1 : remaining / Math.max(1, route.distanceMeters)) : null;
  const statusLabel = trackingStatus?.toUpperCase() === 'COMPLETED' ? 'Delivered' : trackingStatus?.toUpperCase() === 'CANCELLED' ? 'Cancelled' : isActive ? 'Live driver location' : assigned ? 'Driver assigned · waiting for GPS' : 'Planned route';

  return <div className="order-live-map-wrap">
    <div ref={containerRef} className="order-live-map" aria-label="Live order route map" />
    <button type="button" className="order-map-fit-button" onClick={fitRoute}>Fit route</button>
    <button type="button" className="order-map-recenter-button" onClick={recenter}>{driverLocation && following ? 'Following vehicle' : 'Recenter'}</button>
    {route ? <div className="order-map-route-summary"><b>{eta == null ? '—' : durationText(eta)}</b><span>{remaining == null ? distanceText(route.distanceMeters) : distanceText(remaining)} remaining</span><small>{distanceText(route.distanceMeters)} route</small></div> : null}
    <div className={`order-map-live-label${isActive ? ' live' : ''}`}><i />{statusLabel}</div>
    {!mapReady && !mapError ? <div className="order-map-state" role="status">Loading road map…</div> : null}
    {mapError ? <div className="order-map-state error" role="alert">Road map could not be initialized. Check the network connection and map style.</div> : null}
    {locationResolving ? <div className="order-map-notice" role="status">Locating pickup and destination addresses…</div> : null}
    {locationError ? <div className="order-map-notice error" role="alert">{locationError}</div> : null}
    {routeError ? <div className="order-map-notice error" role="status">{routeError} Location pins and available GPS history remain visible.</div> : null}
    {pickup && destination && !route && !routeError ? <div className="order-map-notice" role="status">Calculating the road route…</div> : null}
  </div>;
}
