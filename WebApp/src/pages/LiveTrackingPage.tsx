import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Map as MapLibreMap, Marker, NavigationControl, type GeoJSONSource } from 'maplibre-gl';
import type { Feature, LineString } from 'geojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import { io, type Socket } from 'socket.io-client';
import { axiosInstance } from '../api/axiosInstance';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';

type TrackPoint = { latitude: number; longitude: number; recorded_at: string };
type LiveLocation = TrackPoint & { accuracy?: number | null; heading?: number | null; speed?: number | null; path: TrackPoint[] };
type ActiveDriver = {
  ride_id: string;
  order_id: string;
  unit_id: string;
  pickup_location: string;
  drop_location: string;
  pickup_latitude?: number | null;
  pickup_longitude?: number | null;
  drop_latitude?: number | null;
  drop_longitude?: number | null;
  tracking_started_at?: string;
  driver: { id: string; user_code: string; full_name: string; mobile_number: string } | null;
  online: boolean;
  location: LiveLocation | null;
};
type LocationEvent = { latitude: number; longitude: number; rideId: string; driverId: string; recordedAt: string; accuracy?: number | null; heading?: number | null; speed?: number | null };

const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
const socketOrigin = new URL(apiBase, window.location.origin).origin;
const mapStyle = import.meta.env.VITE_MAP_STYLE_URL?.trim() || 'https://tiles.openfreemap.org/styles/liberty';
const staleAfterMs = 60_000;

function isStale(location: LiveLocation | null) {
  return !location || Date.now() - new Date(location.recorded_at).getTime() > staleAfterMs;
}

function directDistanceKm(latitude1: number, longitude1: number, latitude2: number, longitude2: number) {
  const radians = (value: number) => value * Math.PI / 180;
  const deltaLatitude = radians(latitude2 - latitude1);
  const deltaLongitude = radians(longitude2 - longitude1);
  const haversine = Math.sin(deltaLatitude / 2) ** 2 + Math.cos(radians(latitude1)) * Math.cos(radians(latitude2)) * Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function LiveTrackingPage() {
  const token = useSelector((state: RootState) => state.auth.accessToken);
  const [drivers, setDrivers] = useState<ActiveDriver[]>([]);
  const [selectedRideId, setSelectedRideId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRefs = useRef(new Map<string, Marker>());
  const socketRef = useRef<Socket | null>(null);
  const rideIdsRef = useRef<string[]>([]);
  const selectedRide = drivers.find((driver) => driver.ride_id === selectedRideId) ?? drivers[0] ?? null;
  const rideIdsKey = useMemo(() => drivers.map((driver) => driver.ride_id).join(','), [drivers]);

  const refresh = useCallback(async () => {
    try {
      const response = await axiosInstance.get<{ drivers: ActiveDriver[] }>('/tracking/active');
      setDrivers(response.data.drivers ?? []);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load active drivers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => { rideIdsRef.current = drivers.map((driver) => driver.ride_id); }, [rideIdsKey]);

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;
    const map = new MapLibreMap({
      container: mapContainer.current,
      style: mapStyle,
      center: [78.9629, 20.5937],
      zoom: 4.5,
    });
    map.addControl(new NavigationControl(), 'top-right');
    map.on('load', () => {
      map.addSource('driver-traces', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'driver-traces-line', type: 'line', source: 'driver-traces', paint: { 'line-color': '#6659e8', 'line-width': 4, 'line-opacity': 0.68 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
    });
    mapRef.current = map;
    return () => {
      markerRefs.current.forEach((marker) => marker.remove());
      markerRefs.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const seen = new Set<string>();
    const lineFeatures: Feature<LineString>[] = [];
    const upsertMarker = (key: string, point: [number, number], css: string, label: string, heading = 0) => {
      seen.add(key);
      const marker = markerRefs.current.get(key);
      const element: HTMLButtonElement = marker ? marker.getElement() as HTMLButtonElement : document.createElement('button');
      element.className = css;
      element.type = 'button';
      element.setAttribute('aria-label', label);
      element.style.setProperty('--heading', `${heading}deg`);
      if (marker) marker.setLngLat(point);
      else markerRefs.current.set(key, new Marker({ element, anchor: 'center' }).setLngLat(point).addTo(map));
    };
    drivers.forEach((driver) => {
      const location = driver.location;
      if (location) {
        upsertMarker(`${driver.ride_id}:driver`, [location.longitude, location.latitude], `tracking-map-marker${driver.online && !isStale(location) ? '' : ' offline'}`, `${driver.driver?.full_name ?? 'Driver'} location`, location.heading ?? 0);
        if (location.path.length > 1) lineFeatures.push({ type: 'Feature', properties: { rideId: driver.ride_id }, geometry: { type: 'LineString', coordinates: location.path.map((point) => [point.longitude, point.latitude]) } });
      }
      if (driver.pickup_latitude != null && driver.pickup_longitude != null) upsertMarker(`${driver.ride_id}:pickup`, [driver.pickup_longitude, driver.pickup_latitude], 'tracking-map-marker pickup', `Pickup for order ${driver.order_id}`);
      if (driver.drop_latitude != null && driver.drop_longitude != null) upsertMarker(`${driver.ride_id}:drop`, [driver.drop_longitude, driver.drop_latitude], 'tracking-map-marker drop', `Destination for order ${driver.order_id}`);
    });
    markerRefs.current.forEach((marker, markerId) => { if (!seen.has(markerId)) { marker.remove(); markerRefs.current.delete(markerId); } });
    const source = map.getSource('driver-traces') as GeoJSONSource | undefined;
    source?.setData({ type: 'FeatureCollection', features: lineFeatures });
  }, [drivers]);

  useEffect(() => {
    if (!selectedRide?.location || !mapRef.current) return;
    mapRef.current.easeTo({ center: [selectedRide.location.longitude, selectedRide.location.latitude], zoom: 15, duration: 700, bearing: selectedRide.location.heading ?? 0 });
  }, [selectedRide?.ride_id]);

  useEffect(() => {
    if (!token) return;
    const socket = io(socketOrigin, { auth: { token }, reconnection: true, reconnectionDelay: 1000, reconnectionDelayMax: 10_000, timeout: 12_000 });
    socketRef.current = socket;
    const joinRooms = () => {
      setConnected(true);
      rideIdsRef.current.forEach((rideId) => socket.emit('ride:join', { rideId }, (result: { ok: boolean; latestLocation?: LocationEvent | null }) => {
        if (result?.ok && result.latestLocation) updateLocation(result.latestLocation);
      }));
    };
    function updateLocation(event: LocationEvent) {
      setDrivers((current) => current.map((driver) => driver.ride_id === event.rideId ? {
        ...driver,
        online: true,
        location: {
          latitude: event.latitude,
          longitude: event.longitude,
          accuracy: event.accuracy,
          heading: event.heading,
          speed: event.speed,
          recorded_at: event.recordedAt,
          path: [...(driver.location?.path ?? []), { latitude: event.latitude, longitude: event.longitude, recorded_at: event.recordedAt }].slice(-100),
        },
      } : driver));
    }
    socket.on('connect', joinRooms);
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));
    socket.on('ride:location', updateLocation);
    socket.on('ride:tracking:stopped', (event: { rideId: string; status: string; online?: boolean }) => {
      if (event.online === false) setDrivers((current) => current.map((driver) => driver.ride_id === event.rideId ? { ...driver, online: false } : driver));
      else if (event.status === 'COMPLETED' || event.status === 'CANCELLED') void refresh();
    });
    if (socket.connected) joinRooms();
    return () => {
      rideIdsRef.current.forEach((rideId) => socket.emit('ride:leave', { rideId }));
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [token, refresh]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    drivers.forEach((driver) => socket.emit('ride:join', { rideId: driver.ride_id }, (result: { ok: boolean; latestLocation?: LocationEvent | null }) => {
      if (result?.ok && result.latestLocation) {
        const latest = result.latestLocation;
        setDrivers((current) => current.map((item) => item.ride_id === latest.rideId ? { ...item, location: { latitude: latest.latitude, longitude: latest.longitude, accuracy: latest.accuracy, heading: latest.heading, speed: latest.speed, recorded_at: latest.recordedAt, path: item.location?.path ?? [] } } : item));
      }
    }));
  }, [rideIdsKey]);

  return <section className="live-tracking-page">
    <header className="live-tracking-heading"><div><span className="orders-eyebrow">FLEET OPERATIONS</span><h1>Live driver tracking</h1><p>Active deliveries and the latest driver GPS updates.</p></div><span className={`tracking-connection ${connected ? 'online' : 'offline'}`}><i />{connected ? 'Live connection' : 'Reconnecting'}</span></header>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    <div className="live-tracking-layout">
      <section className="live-tracking-map-card"><div ref={mapContainer} className="live-tracking-map" aria-label="Live driver map" />{drivers.some((driver) => driver.location?.path.length) ? <small className="tracking-map-caption">Driver trace - OpenStreetMap contributors</small> : null}</section>
      <aside className="live-driver-list"><header><h2>Active deliveries</h2><span>{drivers.length}</span></header>
        {loading ? <div className="tracking-list-state">Loading active drivers...</div> : drivers.length === 0 ? <div className="tracking-list-state">No drivers are currently sharing location for an active delivery.</div> : drivers.map((driver) => {
          const stale = isStale(driver.location);
          return <button key={driver.ride_id} type="button" className={`live-driver-card${selectedRide?.ride_id === driver.ride_id ? ' selected' : ''}`} onClick={() => setSelectedRideId(driver.ride_id)}>
            <span className={`live-driver-avatar${driver.online && !stale ? '' : ' offline'}`}>{driver.driver?.full_name?.trim()?.charAt(0)?.toUpperCase() || 'D'}</span>
            <span className="live-driver-copy"><strong>{driver.driver?.full_name || 'Assigned driver'}</strong><small>{driver.driver?.user_code || driver.order_id} - Order {driver.order_id}</small><small>{driver.pickup_location} to {driver.drop_location}</small><small>{driver.location ? `Updated ${new Date(driver.location.recorded_at).toLocaleTimeString()}` : 'Waiting for first GPS update'}</small>{driver.location && driver.pickup_latitude != null && driver.pickup_longitude != null ? <small>{directDistanceKm(driver.location.latitude, driver.location.longitude, driver.pickup_latitude, driver.pickup_longitude).toFixed(1)} km direct distance to pickup</small> : null}</span>
            <span className={`live-driver-status${driver.online && !stale ? ' online' : ' offline'}`}>{driver.online && !stale ? 'Online' : 'Offline'}</span>
          </button>;
        })}
      </aside>
    </div>
  </section>;
}
