import { AppState, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { io, type Socket } from 'socket.io-client';
import { ACTIVE_TRACKING_RIDE_KEY, LATEST_TRACKING_LOCATION_KEY, PENDING_TRACKING_STOP_KEY } from '@/core/constants/storage';
import { env } from '@/core/config/env';
import { readAccessToken } from '@/infrastructure/storage/secure-token-storage';

export const LOCATION_TASK_NAME = 'transporthub-active-ride-location';
type TaskManagerApi = typeof import('expo-task-manager');
const TaskManager: TaskManagerApi | null = (() => {
  if (Platform.OS === 'web' || !requireOptionalNativeModule('ExpoTaskManager')) return null;
  try {
    return require('expo-task-manager') as TaskManagerApi;
  } catch {
    return null;
  }
})();
const LOCATION_TIMEOUT_MS = 12_000;
const socketListeners = new Set<(connected: boolean) => void>();
const locationListeners = new Set<(location: TrackingLocation) => void>();
const errorListeners = new Set<(message: string) => void>();
let socket: Socket | null = null;
let activeRideId: string | null = null;
let started = false;
let paused = false;
let foregroundSubscription: Location.LocationSubscription | null = null;
let lastEmittedAt = 0;
let appStateSubscription: { remove(): void } | null = null;
let synchronizationPromise: Promise<void> | null = null;

export type TrackingLocation = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  recordedAt: string;
};
export type TrackingStopStatus = 'COMPLETED' | 'CANCELLED';
type TrackingAck = { ok: boolean; error?: string; latestLocation?: TrackingLocation | null };

function emitSocketState(connected: boolean) { for (const listener of socketListeners) listener(connected); }
function emitLocation(location: TrackingLocation) { for (const listener of locationListeners) listener(location); }
function emitError(message: string) { for (const listener of errorListeners) listener(message); }

export function subscribeTracking(handlers: {
  onConnection?: (connected: boolean) => void;
  onLocation?: (location: TrackingLocation) => void;
  onError?: (message: string) => void;
}): () => void {
  if (handlers.onConnection) socketListeners.add(handlers.onConnection);
  if (handlers.onLocation) locationListeners.add(handlers.onLocation);
  if (handlers.onError) errorListeners.add(handlers.onError);
  return () => {
    if (handlers.onConnection) socketListeners.delete(handlers.onConnection);
    if (handlers.onLocation) locationListeners.delete(handlers.onLocation);
    if (handlers.onError) errorListeners.delete(handlers.onError);
  };
}

function waitForSocket(): Promise<void> {
  if (!socket) return Promise.reject(new Error('Tracking socket is not initialized'));
  if (socket.connected) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error('Could not connect to live tracking server')), LOCATION_TIMEOUT_MS);
    const onConnect = () => finish();
    const onError = () => finish(new Error('Could not connect to live tracking server'));
    const finish = (error?: Error) => {
      clearTimeout(timer);
      socket?.off('connect', onConnect);
      socket?.off('connect_error', onError);
      if (error) reject(error);
      else resolve();
    };
    socket?.once('connect', onConnect);
    socket?.once('connect_error', onError);
    socket?.connect();
  });
}

function emitAck(event: string, payload: Record<string, unknown>): Promise<TrackingAck> {
  return new Promise((resolve, reject) => {
    if (!socket?.connected) return reject(new Error('Live tracking is offline'));
    const timer = setTimeout(() => reject(new Error('Tracking server did not respond')), LOCATION_TIMEOUT_MS);
    socket.emit(event, payload, (response: TrackingAck) => {
      clearTimeout(timer);
      if (response?.ok) resolve(response);
      else reject(new Error(response?.error || 'Tracking request was rejected'));
    });
  });
}

async function createSocket(): Promise<void> {
  const token = await readAccessToken();
  if (!token) throw new Error('Sign in to start live tracking');
  if (!env.apiBaseUrl) throw new Error('Configure EXPO_PUBLIC_API_URL to use live tracking');
  if (socket && socket.auth && typeof socket.auth === 'object') socket.auth.token = token;
  if (!socket) {
    socket = io(env.apiBaseUrl, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
      timeout: LOCATION_TIMEOUT_MS,
    });
    socket.on('connect', () => {
      emitSocketState(true);
      void synchronizeTrackingState();
    });
    socket.on('disconnect', () => emitSocketState(false));
    socket.on('connect_error', () => emitSocketState(false));
    socket.on('ride:tracking:error', (payload: { message?: string }) => emitError(payload?.message || 'The tracking server rejected an update'));
  }
  await waitForSocket();
}

async function synchronizeTrackingState(): Promise<void> {
  if (synchronizationPromise) return synchronizationPromise;
  synchronizationPromise = (async () => {
    try {
      const rideId = await SecureStore.getItemAsync(ACTIVE_TRACKING_RIDE_KEY);
      const pendingStop = await SecureStore.getItemAsync(PENDING_TRACKING_STOP_KEY);
      if (!rideId || !socket?.connected) return;
      if (pendingStop === 'COMPLETED' || pendingStop === 'CANCELLED') {
        await emitAck('driver:tracking:stop', { rideId, status: pendingStop });
        await SecureStore.deleteItemAsync(ACTIVE_TRACKING_RIDE_KEY);
        await SecureStore.deleteItemAsync(PENDING_TRACKING_STOP_KEY);
        activeRideId = null;
        started = false;
        return;
      }
      if (started && activeRideId === rideId) {
        await emitAck('driver:tracking:start', { rideId });
        const cached = await SecureStore.getItemAsync(LATEST_TRACKING_LOCATION_KEY);
        if (cached) {
          try {
            const latest = JSON.parse(cached) as TrackingLocation;
            if (Date.now() - Date.parse(latest.recordedAt) < 2 * 60_000) await emitAck('driver:location', { rideId, ...latest });
          } catch { /* Ignore an invalid cached fix; the next GPS update will replace it. */ }
        }
      }
    } catch (error) {
      emitError(error instanceof Error ? error.message : 'Tracking reconnect failed');
    }
  })();
  try {
    await synchronizationPromise;
  } finally {
    synchronizationPromise = null;
  }
}

function asTrackingLocation(position: Location.LocationObject): TrackingLocation {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    heading: position.coords.heading,
    speed: position.coords.speed,
    recordedAt: new Date(position.timestamp).toISOString(),
  };
}

async function publishLocation(location: TrackingLocation, rideId?: string | null): Promise<void> {
  const resolvedRideId = rideId ?? activeRideId ?? await SecureStore.getItemAsync(ACTIVE_TRACKING_RIDE_KEY);
  if (!resolvedRideId || paused) return;
  await SecureStore.setItemAsync(LATEST_TRACKING_LOCATION_KEY, JSON.stringify(location)).catch(() => undefined);
  emitLocation(location);
  if (!socket?.connected) return;
  const now = Date.now();
  if (now - lastEmittedAt < 1500) return;
  lastEmittedAt = now;
  try {
    await emitAck('driver:location', { rideId: resolvedRideId, ...location });
  } catch (error) {
    emitError(error instanceof Error ? error.message : 'Could not send the latest GPS location');
  }
}

async function startLocationSource(): Promise<void> {
  if (!activeRideId || paused) return;
  const foreground = await Location.getForegroundPermissionsAsync();
  if (!foreground.granted) throw new Error('Allow location access while using the app to track this delivery');
  const taskManagerAvailable = Boolean(TaskManager && await TaskManager.isAvailableAsync().catch(() => false));
  if (Platform.OS !== 'web' && taskManagerAvailable) {
    const background = await Location.getBackgroundPermissionsAsync();
    if (background.granted) {
      const alreadyStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
      if (!alreadyStarted) {
        await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 3000,
          distanceInterval: 5,
          deferredUpdatesInterval: 3000,
          deferredUpdatesDistance: 5,
          pausesUpdatesAutomatically: true,
          activityType: Location.ActivityType.AutomotiveNavigation,
          foregroundService: Platform.OS === 'android' ? {
            notificationTitle: 'Delivery tracking is active',
            notificationBody: 'Your location is shared with authorized order viewers while this delivery is active.',
            killServiceOnDestroy: false,
          } : undefined,
        });
      }
      foregroundSubscription?.remove();
      foregroundSubscription = null;
      return;
    }
  }
  if (foregroundSubscription) return;
  foregroundSubscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.Balanced, timeInterval: 3000, distanceInterval: 5 },
    (position) => { void publishLocation(asTrackingLocation(position)); },
  );
}

export async function startTracking(rideId: string): Promise<void> {
  if (!/^[a-f\d]{24}$/i.test(rideId)) throw new Error('This delivery does not have a valid assigned order ID');
  if (started && activeRideId === rideId && socket?.connected) return;
  if (activeRideId && activeRideId !== rideId) throw new Error('Finish the current tracked delivery before starting another');
  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) throw new Error('Turn on GPS/location services to start delivery tracking');
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted) throw new Error('Allow location access while using the app to start delivery tracking');
  if (Platform.OS !== 'web' && TaskManager && await TaskManager.isAvailableAsync().catch(() => false)) {
    try { await Location.requestBackgroundPermissionsAsync(); } catch { /* Foreground tracking remains available. */ }
  }
  await SecureStore.setItemAsync(ACTIVE_TRACKING_RIDE_KEY, rideId);
  activeRideId = rideId;
  await createSocket();
  const result = await emitAck('driver:tracking:start', { rideId });
  started = true;
  if (result.latestLocation) emitLocation(result.latestLocation);
  await startLocationSource();
  appStateSubscription?.remove();
  appStateSubscription = AppState.addEventListener('change', (nextState) => {
    if (nextState !== 'active') emitSocketState(Boolean(socket?.connected));
  });
  if (Platform.OS === 'web') {
    const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    await publishLocation(asTrackingLocation(current), rideId);
  }
}

export async function pauseTracking(pausedState: boolean): Promise<void> {
  paused = pausedState;
  if (paused) {
    foregroundSubscription?.remove();
    foregroundSubscription = null;
    if (Platform.OS !== 'web' && TaskManager && await TaskManager.isAvailableAsync().catch(() => false) && await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
    return;
  }
  if (started) await startLocationSource();
}

export async function suspendTracking(): Promise<void> {
  foregroundSubscription?.remove();
  foregroundSubscription = null;
  if (Platform.OS !== 'web' && TaskManager && await TaskManager.isAvailableAsync().catch(() => false) && await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }
  socket?.disconnect();
  started = false;
  paused = false;
  appStateSubscription?.remove();
  appStateSubscription = null;
}

export async function stopTracking(rideId: string, status: TrackingStopStatus): Promise<void> {
  foregroundSubscription?.remove();
  foregroundSubscription = null;
  if (Platform.OS !== 'web' && TaskManager && await TaskManager.isAvailableAsync().catch(() => false) && await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }
  await SecureStore.setItemAsync(PENDING_TRACKING_STOP_KEY, status);
  await SecureStore.setItemAsync(ACTIVE_TRACKING_RIDE_KEY, rideId);
  try {
    await createSocket();
    await synchronizeTrackingState();
    if (await SecureStore.getItemAsync(PENDING_TRACKING_STOP_KEY)) {
      await emitAck('driver:tracking:stop', { rideId, status });
    }
    await SecureStore.deleteItemAsync(ACTIVE_TRACKING_RIDE_KEY);
    await SecureStore.deleteItemAsync(PENDING_TRACKING_STOP_KEY);
    if (socket?.connected) socket.disconnect();
    activeRideId = null;
    started = false;
    paused = false;
    appStateSubscription?.remove();
    appStateSubscription = null;
  } catch (error) {
    emitError(error instanceof Error ? error.message : 'Tracking stop will retry when the connection returns');
    throw error;
  }
}

export async function stopTrackingLocally(rideId: string): Promise<void> {
  foregroundSubscription?.remove();
  foregroundSubscription = null;
  if (Platform.OS !== 'web' && TaskManager && await TaskManager.isAvailableAsync().catch(() => false) && await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }
  await SecureStore.deleteItemAsync(ACTIVE_TRACKING_RIDE_KEY);
  await SecureStore.deleteItemAsync(PENDING_TRACKING_STOP_KEY);
  if (socket?.connected) socket.disconnect();
  if (activeRideId === rideId) activeRideId = null;
  started = false;
  paused = false;
  appStateSubscription?.remove();
  appStateSubscription = null;
}

export async function resumeActiveTracking(): Promise<void> {
  if (Platform.OS === 'web') return;
  const rideId = await SecureStore.getItemAsync(ACTIVE_TRACKING_RIDE_KEY);
  if (!rideId) return;
  const token = await readAccessToken();
  if (!token) return;
  activeRideId = rideId;
  const pendingStop = await SecureStore.getItemAsync(PENDING_TRACKING_STOP_KEY);
  if (pendingStop) {
    try { await createSocket(); } catch { /* The reconnect listener retries while the driver stays signed in. */ }
    return;
  }
  const foreground = await Location.getForegroundPermissionsAsync();
  if (!foreground.granted || !await Location.hasServicesEnabledAsync()) return;
  try {
    await createSocket();
    await emitAck('driver:tracking:start', { rideId });
    started = true;
    await startLocationSource();
  } catch (error) {
    emitError(error instanceof Error ? error.message : 'Could not resume active ride tracking');
  }
}

if (TaskManager && !TaskManager.isTaskDefined(LOCATION_TASK_NAME)) {
  TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
    if (error || !data || typeof data !== 'object') return;
    const locations = (data as { locations?: unknown }).locations;
    if (!Array.isArray(locations)) return;
    const latest = (locations as Location.LocationObject[])[locations.length - 1];
    if (!latest) return;
    activeRideId = await SecureStore.getItemAsync(ACTIVE_TRACKING_RIDE_KEY);
    if (!activeRideId || await SecureStore.getItemAsync(PENDING_TRACKING_STOP_KEY)) return;
    if (!socket?.connected) await createSocket();
    if (!started) {
      await emitAck('driver:tracking:start', { rideId: activeRideId });
      started = true;
    }
    await publishLocation(asTrackingLocation(latest));
  });
}

void SecureStore.getItemAsync(ACTIVE_TRACKING_RIDE_KEY).then((rideId) => {
  if (rideId) activeRideId = rideId;
}).catch(() => undefined);
