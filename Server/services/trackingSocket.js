import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { Admin, Driver, DriverLocation, DriverLocationHistory, Order, Session } from '../models/index.js';

const activeDriverIds = new Set();
const LOCATION_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_UPDATE_INTERVAL_MS = 1500;

function acknowledge(callback, result) {
  if (typeof callback === 'function') callback(result);
}

function toRideId(value) {
  const id = String(value ?? '');
  return /^[a-f\d]{24}$/i.test(id) ? id : null;
}

function isValidLocation(payload) {
  if (!payload || typeof payload !== 'object') return false;
  const { latitude, longitude, accuracy, heading, speed, recordedAt } = payload;
  return Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
    && (accuracy == null || (Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= 10000))
    && (heading == null || (Number.isFinite(heading) && heading >= 0 && heading <= 360))
    && (speed == null || (Number.isFinite(speed) && speed >= 0 && speed <= 120))
    && (recordedAt == null || (Number.isFinite(Date.parse(recordedAt)) && Math.abs(Date.now() - Date.parse(recordedAt)) <= 5 * 60 * 1000));
}

async function authenticateSocket(socket, next) {
  try {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !token || !env.jwtSecret) return next(new Error('Unauthorized'));
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
      issuer: 'transforthub-api',
      audience: 'transforthub-client',
    });
    if (!payload || typeof payload === 'string' || !payload.sub || typeof payload.role !== 'string') {
      return next(new Error('Unauthorized'));
    }
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await Session.findOne({
      token_hash: tokenHash,
      user_id: payload.sub,
      role: payload.role,
      revoked_at: null,
      expires_at: { $gt: new Date() },
    }).lean();
    if (!session) return next(new Error('Unauthorized'));
    const user = session.role === 'driver'
      ? await Driver.findById(session.user_id).select('_id role status').lean()
      : ['admin', 'project_manager', 'unit_manager'].includes(session.role) && session.account_model === 'Admin'
        ? await Admin.findOne({ _id: session.user_id, role: session.role }).select('_id role status').lean()
        : null;
    if (!user || user.status !== 'active') return next(new Error('Unauthorized'));
    socket.data.authUser = { id: String(user._id), role: user.role };
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
}

async function findAssignedRide(rideId, driverId) {
  const imported = await Order.findOne({
    status: 'APPROVED',
    orders: { $elemMatch: { _id: rideId, assigned_driver_id: driverId, order_status: 'APPROVED' } },
  });
  const ride = imported?.orders.id(rideId);
  return imported && ride ? { imported, ride } : null;
}

async function startRide(socket, rideId) {
  const assigned = await findAssignedRide(rideId, socket.data.authUser.id);
  if (!assigned) throw new Error('This active order is not assigned to your driver account');
  if (['COMPLETED', 'CANCELLED'].includes(assigned.ride.tracking_status)) throw new Error('This order is already closed');
  const otherActiveRide = await Order.exists({
    status: 'APPROVED',
    orders: { $elemMatch: { assigned_driver_id: socket.data.authUser.id, order_status: 'APPROVED', tracking_status: 'ACTIVE', _id: { $ne: rideId } } },
  });
  if (otherActiveRide) throw new Error('Another active delivery is already being tracked');
  assigned.ride.tracking_status = 'ACTIVE';
  assigned.ride.tracking_started_at ||= new Date();
  assigned.ride.tracking_stopped_at = null;
  await assigned.imported.save();
  await socket.join(`ride:${rideId}`);
  socket.data.trackingRideId = rideId;
  socket.to(`ride:${rideId}`).emit('ride:tracking:started', { rideId, startedAt: assigned.ride.tracking_started_at });
  return assigned;
}

export function attachTrackingSocket(io) {
  io.use(authenticateSocket);
  io.on('connection', (socket) => {
    const { id: userId, role } = socket.data.authUser;
    if (role === 'driver') activeDriverIds.add(userId);

    socket.on('driver:tracking:start', async (payload, callback) => {
      try {
        if (role !== 'driver') throw new Error('Only drivers can start location tracking');
        const rideId = toRideId(payload?.rideId);
        if (!rideId) throw new Error('rideId must be a valid order id');
        const assigned = await startRide(socket, rideId);
        const latest = await DriverLocation.findOne({ ride_id: rideId }).lean();
        acknowledge(callback, { ok: true, rideId, trackingStatus: assigned.ride.tracking_status, latestLocation: latest ? {
          latitude: latest.latitude, longitude: latest.longitude, accuracy: latest.accuracy,
          heading: latest.heading, speed: latest.speed, recordedAt: latest.recorded_at,
        } : null });
      } catch (error) {
        socket.emit('ride:tracking:error', { message: error instanceof Error ? error.message : 'Could not start tracking' });
        acknowledge(callback, { ok: false, error: error instanceof Error ? error.message : 'Could not start tracking' });
      }
    });

    socket.on('driver:location', async (payload, callback) => {
      try {
        if (role !== 'driver') throw new Error('Only drivers can send location updates');
        const rideId = toRideId(payload?.rideId);
        if (!rideId || rideId !== socket.data.trackingRideId) throw new Error('Start tracking this assigned order before sending locations');
        if (!isValidLocation(payload)) throw new Error('Location coordinates or sensor values are invalid');
        const now = Date.now();
        const previousUpdate = socket.data.lastLocationUpdateAt ?? 0;
        if (now - previousUpdate < MIN_UPDATE_INTERVAL_MS) throw new Error('Location updates are arriving too quickly');
        const assigned = await findAssignedRide(rideId, userId);
        if (!assigned || assigned.ride.tracking_status !== 'ACTIVE') throw new Error('This order is not actively assigned to your driver account');
        const recordedAt = payload.recordedAt ? new Date(payload.recordedAt) : new Date();
        const location = {
          ride_id: rideId,
          order_import_id: assigned.imported._id,
          driver_id: userId,
          latitude: payload.latitude,
          longitude: payload.longitude,
          accuracy: payload.accuracy ?? null,
          heading: payload.heading ?? null,
          speed: payload.speed ?? null,
          recorded_at: recordedAt,
          expires_at: new Date(Date.now() + LOCATION_TTL_MS),
        };
        await Promise.all([
          DriverLocation.findOneAndUpdate({ ride_id: rideId }, { $set: location }, { upsert: true, new: true, runValidators: true }),
          DriverLocationHistory.create({ ...location, ride_id: rideId, driver_id: userId }),
        ]);
        socket.data.lastLocationUpdateAt = now;
        const event = { rideId, driverId: userId, ...location, recordedAt };
        delete event.ride_id;
        delete event.order_import_id;
        delete event.driver_id;
        delete event.expires_at;
        delete event.recorded_at;
        io.to(`ride:${rideId}`).emit('ride:location', event);
        acknowledge(callback, { ok: true, recordedAt: recordedAt.toISOString() });
      } catch (error) {
        socket.emit('ride:tracking:error', { message: error instanceof Error ? error.message : 'Could not save location' });
        acknowledge(callback, { ok: false, error: error instanceof Error ? error.message : 'Could not save location' });
      }
    });

    socket.on('driver:tracking:stop', async (payload, callback) => {
      try {
        if (role !== 'driver') throw new Error('Only drivers can stop location tracking');
        const rideId = toRideId(payload?.rideId);
        const status = payload?.status === 'CANCELLED' ? 'CANCELLED' : payload?.status === 'COMPLETED' ? 'COMPLETED' : null;
        if (!rideId || !status) throw new Error('An assigned order and final status are required');
        const assigned = await findAssignedRide(rideId, userId);
        const wasActive = assigned?.ride.tracking_status === 'ACTIVE';
        if (!assigned || (status === 'COMPLETED' && !wasActive) || ['COMPLETED', 'CANCELLED'].includes(assigned.ride.tracking_status)) throw new Error('This order is not available to close');
        assigned.ride.tracking_status = status;
        assigned.ride.tracking_stopped_at = new Date();
        await assigned.imported.save();
        io.to(`ride:${rideId}`).emit('ride:tracking:stopped', { rideId, status, stoppedAt: assigned.ride.tracking_stopped_at });
        await socket.leave(`ride:${rideId}`);
        socket.data.trackingRideId = null;
        acknowledge(callback, { ok: true, status });
      } catch (error) {
        socket.emit('ride:tracking:error', { message: error instanceof Error ? error.message : 'Could not stop tracking' });
        acknowledge(callback, { ok: false, error: error instanceof Error ? error.message : 'Could not stop tracking' });
      }
    });

    socket.on('ride:join', async (payload, callback) => {
      try {
        const rideId = toRideId(payload?.rideId);
        if (!rideId || role !== 'admin') throw new Error('Only administrators can view active driver tracking');
        const active = await Order.exists({ status: 'APPROVED', orders: { $elemMatch: { _id: rideId, order_status: 'APPROVED', tracking_status: 'ACTIVE' } } });
        if (!active) throw new Error('Active order not found');
        await socket.join(`ride:${rideId}`);
        const latest = await DriverLocation.findOne({ ride_id: rideId }).lean();
        acknowledge(callback, { ok: true, latestLocation: latest ? {
          rideId, latitude: latest.latitude, longitude: latest.longitude, accuracy: latest.accuracy,
          heading: latest.heading, speed: latest.speed, recordedAt: latest.recorded_at,
        } : null });
      } catch (error) {
        acknowledge(callback, { ok: false, error: error instanceof Error ? error.message : 'Could not join tracking room' });
      }
    });

    socket.on('ride:leave', async (payload) => {
      const rideId = toRideId(payload?.rideId);
      if (role === 'admin' && rideId) await socket.leave(`ride:${rideId}`);
    });

    socket.on('disconnect', async () => {
      if (role !== 'driver') return;
      const remaining = await io.in(`driver:${userId}`).fetchSockets();
      if (!remaining.length) activeDriverIds.delete(userId);
      if (socket.data.trackingRideId) {
        io.to(`ride:${socket.data.trackingRideId}`).emit('ride:tracking:stopped', {
          rideId: socket.data.trackingRideId, status: 'ACTIVE', online: false, stoppedAt: new Date(),
        });
      }
    });
    if (role === 'driver') void socket.join(`driver:${userId}`);
  });
}

export function isDriverOnline(driverId) {
  return activeDriverIds.has(String(driverId));
}
