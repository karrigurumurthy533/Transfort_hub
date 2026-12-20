import { Driver, DriverLocation, DriverLocationHistory, Order } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isDriverOnline } from '../services/trackingSocket.js';

export const listActiveTracking = asyncHandler(async (req, res) => {
  const imports = await Order.find({
    status: 'APPROVED',
    orders: { $elemMatch: { order_status: 'APPROVED', tracking_status: 'ACTIVE', assigned_driver_id: { $ne: null } } },
  }).select('source_file_name approved_at orders').lean();
  const rides = imports.flatMap((record) => record.orders
    .filter((order) => order.order_status === 'APPROVED' && order.tracking_status === 'ACTIVE' && order.assigned_driver_id)
    .map((order) => ({ ...order, order_import_id: record._id, source_file_name: record.source_file_name })));
  const driverIds = [...new Set(rides.map((ride) => String(ride.assigned_driver_id)))];
  const rideIds = rides.map((ride) => ride._id);
  const [drivers, locations, locationHistory] = await Promise.all([
    Driver.find({ _id: { $in: driverIds } }).select('_id user_code full_name mobile_number').lean(),
    DriverLocation.find({ ride_id: { $in: rideIds } }).lean(),
    DriverLocationHistory.aggregate([
      { $match: { ride_id: { $in: rideIds } } },
      { $sort: { ride_id: 1, recorded_at: -1 } },
      { $group: { _id: '$ride_id', points: { $push: { latitude: '$latitude', longitude: '$longitude', recorded_at: '$recorded_at' } } } },
      { $project: { points: { $slice: ['$points', 500] } } },
    ]),
  ]);
  const driversById = new Map(drivers.map((driver) => [String(driver._id), driver]));
  const locationsByRide = new Map(locations.map((location) => [String(location.ride_id), location]));
  const historyByRide = new Map();
  for (const history of locationHistory) {
    historyByRide.set(String(history._id), history.points.reverse());
  }
  res.json({ drivers: rides.map((ride) => {
    const driver = driversById.get(String(ride.assigned_driver_id));
    const location = locationsByRide.get(String(ride._id));
    return {
      ride_id: String(ride._id),
      order_id: ride.external_order_id || String(ride._id),
      unit_id: ride.unit_id,
      pickup_location: ride.pickup_location,
      drop_location: ride.drop_location,
      pickup_latitude: ride.pickup_latitude,
      pickup_longitude: ride.pickup_longitude,
      drop_latitude: ride.drop_latitude,
      drop_longitude: ride.drop_longitude,
      tracking_started_at: ride.tracking_started_at,
      driver: driver ? { id: String(driver._id), user_code: driver.user_code, full_name: driver.full_name, mobile_number: driver.mobile_number } : null,
      online: Boolean(driver && isDriverOnline(driver._id)),
      location: location ? {
        latitude: location.latitude, longitude: location.longitude, accuracy: location.accuracy,
        heading: location.heading, speed: location.speed, recorded_at: location.recorded_at,
        path: historyByRide.get(String(ride._id)) ?? [],
      } : null,
    };
  }) });
});
