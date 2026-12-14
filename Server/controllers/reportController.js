import mongoose from 'mongoose';
import { Admin, Driver, Order, Upload } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const isIsoDate = (value) => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

function dateBounds(from, to) {
  // Report dates are interpreted in India Standard Time.
  const start = new Date(`${from}T00:00:00+05:30`);
  const endExclusive = new Date(`${to}T00:00:00+05:30`);
  endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
  return { $gte: start, $lt: endExclusive };
}

export const getOrderOperationsReport = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  if (!isIsoDate(from) || !isIsoDate(to)) {
    throw new ApiError(400, 'from and to are required and must use YYYY-MM-DD format');
  }
  if (from > to) throw new ApiError(400, 'from must be on or before to');

  const importFilter = { created_at: dateBounds(from, to) };
  if (req.authUser.role === 'unit_manager') {
    importFilter.uploaded_by = new mongoose.Types.ObjectId(req.authUser.id);
  } else if (req.authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    importFilter.uploaded_by = { $in: unitManagerIds };
  }

  const imports = await Order.find(importFilter)
    .select('_id source_file_name status uploaded_by_name created_at approved_at orders')
    .sort({ created_at: -1, _id: -1 })
    .lean();
  const flattened = imports.flatMap((record) => (record.orders || []).map((order) => ({
    order,
    import: record,
  })));
  const orderIds = flattened.map(({ order }) => order._id).filter(Boolean);
  const driverIds = [...new Set(flattened.map(({ order }) => String(order.assigned_driver_id || '')).filter((id) => mongoose.Types.ObjectId.isValid(id)))];

  const [drivers, pickupProofOrderIds, destinationProofOrderIds] = await Promise.all([
    driverIds.length ? Driver.find({ _id: { $in: driverIds } }).select('_id full_name user_code mobile_number').lean() : [],
    orderIds.length ? Upload.distinct('order_id', { order_id: { $in: orderIds }, document_type: 'pickup_photo' }) : [],
    orderIds.length ? Upload.distinct('order_id', { order_id: { $in: orderIds }, document_type: 'destination_photo' }) : [],
  ]);
  const driversById = new Map(drivers.map((driver) => [String(driver._id), driver]));
  const pickupProofOrderIdSet = new Set(pickupProofOrderIds.map(String));
  const destinationProofOrderIdSet = new Set(destinationProofOrderIds.map(String));

  const orders = flattened.map(({ order, import: importRecord }) => {
    const orderId = String(order._id);
    const driverId = order.assigned_driver_id ? String(order.assigned_driver_id) : null;
    const driver = driverId ? driversById.get(driverId) : null;
    const hasPickupProof = pickupProofOrderIdSet.has(orderId);
    const hasDestinationPhoto = destinationProofOrderIdSet.has(orderId);
    const dispatchStatus = !driverId
      ? 'Pending assignment'
      : hasDestinationPhoto
        ? 'Delivered'
        : hasPickupProof
          ? 'In transit'
          : 'Pending pickup';
    return {
      id: orderId,
      import_id: String(importRecord._id),
      external_order_id: order.external_order_id,
      unit_id: order.unit_id,
      recipient_name: order.recipient_name,
      recipient_phone: order.recipient_phone,
      pickup_location: order.pickup_location,
      drop_location: order.drop_location,
      scheduled_window: order.scheduled_window,
      import_date: importRecord.created_at,
      import_status: importRecord.status,
      order_status: order.order_status,
      source_file_name: importRecord.source_file_name,
      assigned_driver_id: driverId,
      assigned_driver_name: driver?.full_name ?? null,
      assigned_driver_code: driver?.user_code ?? null,
      assigned_driver_phone: driver?.mobile_number ?? null,
      assignment_status: driverId ? 'Assigned' : 'Pending assignment',
      pickup_proof_uploaded: hasPickupProof,
      destination_photo_uploaded: hasDestinationPhoto,
      dispatch_status: dispatchStatus,
    };
  });

  const driverSummaryMap = new Map();
  for (const order of orders) {
    if (!order.assigned_driver_id) continue;
    const current = driverSummaryMap.get(order.assigned_driver_id) || {
      driver_id: order.assigned_driver_id,
      driver_name: order.assigned_driver_name || 'Driver record unavailable',
      driver_code: order.assigned_driver_code,
      driver_phone: order.assigned_driver_phone,
      assigned_orders: 0,
      pending_pickup: 0,
      in_transit: 0,
      delivered: 0,
    };
    current.assigned_orders += 1;
    if (order.dispatch_status === 'Pending pickup') current.pending_pickup += 1;
    if (order.dispatch_status === 'In transit') current.in_transit += 1;
    if (order.dispatch_status === 'Delivered') current.delivered += 1;
    driverSummaryMap.set(order.assigned_driver_id, current);
  }

  const assignedOrders = orders.filter((order) => order.assigned_driver_id);
  const pendingApprovalOrders = orders.filter((order) => order.import_status === 'DRAFT' || order.order_status === 'DRAFT').length;
  const pendingAssignmentOrders = orders.filter((order) => !order.assigned_driver_id).length;
  const pendingPickupOrders = orders.filter((order) => order.dispatch_status === 'Pending pickup').length;
  const inTransitOrders = orders.filter((order) => order.dispatch_status === 'In transit').length;
  const deliveredOrders = orders.filter((order) => order.dispatch_status === 'Delivered').length;

  res.json({
    date_filter: { from, to, field: 'import created date (IST)' },
    summary: {
      total_orders: orders.length,
      total_imports: imports.length,
      assigned_orders: assignedOrders.length,
      assigned_driver_count: driverSummaryMap.size,
      pending_approval_orders: pendingApprovalOrders,
      pending_assignment_orders: pendingAssignmentOrders,
      pending_pickup_orders: pendingPickupOrders,
      in_transit_orders: inTransitOrders,
      delivered_orders: deliveredOrders,
      dispatched_orders: inTransitOrders + deliveredOrders,
    },
    drivers: [...driverSummaryMap.values()].sort((a, b) => b.assigned_orders - a.assigned_orders || a.driver_name.localeCompare(b.driver_name)),
    orders,
    dispatch_metric_note: 'Status rules: no driver = Pending assignment; assigned with no pickup photo = Pending pickup; pickup photo and no destination photo = In transit; destination photo = Delivered.',
  });
});
