import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { Driver, Order } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const MANAGEMENT_ROLES = ['admin', 'project_manager', 'unit_manager'];
const ORDER_STATUSES = ['PENDING', 'ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'];
const NEXT_STATUSES = {
  PENDING: ['ASSIGNED', 'CANCELLED'],
  ASSIGNED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PICKED_UP', 'CANCELLED'],
  PICKED_UP: ['IN_TRANSIT'],
  IN_TRANSIT: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

function requiredString(value, field, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new ApiError(400, `${field} is required and must be at most ${maxLength} characters`);
  }
  return value.trim();
}

function optionalString(value, field, maxLength) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new ApiError(400, `${field} must be a string up to ${maxLength} characters`);
  }
  return value.trim() || null;
}

function phoneNumber(value, field) {
  const phone = requiredString(value, field, 32);
  if (!/^[+()\d\s-]+$/.test(phone)) throw new ApiError(400, `${field} contains invalid characters`);
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    throw new ApiError(400, `${field} must contain 7 to 15 digits`);
  }
  return phone;
}

function parseAddress(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, `${field} must be an address object`);
  }
  const location = value.location && typeof value.location === 'object' ? value.location : {};
  const latitude = location.latitude === undefined || location.latitude === null ? null : Number(location.latitude);
  const longitude = location.longitude === undefined || location.longitude === null ? null : Number(location.longitude);
  if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) {
    throw new ApiError(400, `${field}.location.latitude must be between -90 and 90`);
  }
  if (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
    throw new ApiError(400, `${field}.location.longitude must be between -180 and 180`);
  }
  return {
    contact_name: requiredString(value.contact_name, `${field}.contact_name`, 160),
    contact_phone: phoneNumber(value.contact_phone, `${field}.contact_phone`),
    address: requiredString(value.address, `${field}.address`, 1000),
    city: optionalString(value.city, `${field}.city`, 120),
    pincode: optionalString(value.pincode, `${field}.pincode`, 16),
    location: { latitude, longitude },
  };
}

function parseItems(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 100) {
    throw new ApiError(400, 'items must be an array with at most 100 entries');
  }
  return value.map((item, index) => {
    const quantity = Number(item?.quantity);
    const unitPrice = Number(item?.unit_price);
    if (!Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new ApiError(400, `items[${index}] requires a positive integer quantity and non-negative unit_price`);
    }
    return {
      name: requiredString(item?.name, `items[${index}].name`, 160),
      quantity,
      unit_price: unitPrice,
    };
  });
}

async function validateAssignedDriver(driverId) {
  if (driverId === null || driverId === '') return null;
  if (!mongoose.Types.ObjectId.isValid(driverId)) throw new ApiError(400, 'assigned_driver_id must be a valid driver id');
  const driver = await Driver.findById(driverId).select('_id status kyc_status').lean();
  if (!driver || driver.status !== 'active') throw new ApiError(404, 'Active driver not found');
  if (driver.kyc_status !== 'APPROVED') throw new ApiError(409, 'Only KYC-approved drivers can be assigned orders');
  return driver._id;
}

function orderView(order) {
  return {
    id: String(order._id),
    order_number: order.order_number,
    customer_name: order.customer_name,
    customer_phone: order.customer_phone,
    pickup: order.pickup,
    dropoff: order.dropoff,
    items: order.items,
    amount: order.amount,
    currency: order.currency,
    assigned_driver_id: order.assigned_driver_id ? String(order.assigned_driver_id) : null,
    status: order.status,
    scheduled_at: order.scheduled_at,
    notes: order.notes,
    status_history: order.status_history,
    created_by: String(order.created_by),
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}

export const createOrder = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount < 0) throw new ApiError(400, 'amount must be a non-negative number');
  const assignedDriverId = await validateAssignedDriver(body.assigned_driver_id);
  const status = assignedDriverId ? 'ASSIGNED' : 'PENDING';
  const order = await Order.create({
    order_number: `ORD-${randomBytes(5).toString('hex').toUpperCase()}`,
    customer_name: requiredString(body.customer_name, 'customer_name', 160),
    customer_phone: phoneNumber(body.customer_phone, 'customer_phone'),
    pickup: parseAddress(body.pickup, 'pickup'),
    dropoff: parseAddress(body.dropoff, 'dropoff'),
    items: parseItems(body.items),
    amount,
    currency: body.currency === undefined ? 'INR' : requiredString(body.currency, 'currency', 3).toUpperCase(),
    assigned_driver_id: assignedDriverId,
    status,
    scheduled_at: body.scheduled_at ? new Date(body.scheduled_at) : null,
    notes: optionalString(body.notes, 'notes', 2000),
    created_by: req.authUser.id,
    status_history: [{ status, changed_by: req.authUser.id, changed_by_role: req.authUser.role }],
  });

  await recordAuditLog({ actorUserId: req.authUser.id, action: 'ORDER_CREATED', entityType: 'Order', entityId: order._id, metadata: { order_number: order.order_number, status } });
  res.status(201).json({ order: orderView(order) });
});

export const listOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.authUser.role === 'driver') filter.assigned_driver_id = req.authUser.id;
  if (req.query.status !== undefined) {
    const status = String(req.query.status).toUpperCase();
    if (!ORDER_STATUSES.includes(status)) throw new ApiError(400, `status must be one of: ${ORDER_STATUSES.join(', ')}`);
    filter.status = status;
  }
  if (req.query.driver_id && MANAGEMENT_ROLES.includes(req.authUser.role)) {
    if (!mongoose.Types.ObjectId.isValid(String(req.query.driver_id))) throw new ApiError(400, 'driver_id must be a valid MongoDB id');
    filter.assigned_driver_id = String(req.query.driver_id);
  }
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ created_at: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ orders: orders.map(orderView), page, limit, total });
});

export const getOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, 'orderId must be a valid MongoDB id');
  const filter = { _id: orderId };
  if (req.authUser.role === 'driver') filter.assigned_driver_id = req.authUser.id;
  const order = await Order.findOne(filter).lean();
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ order: orderView(order) });
});

export const updateOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, 'orderId must be a valid MongoDB id');
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (['DELIVERED', 'CANCELLED'].includes(order.status)) throw new ApiError(409, 'Completed orders cannot be edited');

  const body = req.body || {};
  if (body.customer_name !== undefined) order.customer_name = requiredString(body.customer_name, 'customer_name', 160);
  if (body.customer_phone !== undefined) order.customer_phone = phoneNumber(body.customer_phone, 'customer_phone');
  if (body.pickup !== undefined) order.pickup = parseAddress(body.pickup, 'pickup');
  if (body.dropoff !== undefined) order.dropoff = parseAddress(body.dropoff, 'dropoff');
  if (body.items !== undefined) order.items = parseItems(body.items);
  if (body.amount !== undefined) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0) throw new ApiError(400, 'amount must be a non-negative number');
    order.amount = amount;
  }
  if (body.currency !== undefined) order.currency = requiredString(body.currency, 'currency', 3).toUpperCase();
  if (body.scheduled_at !== undefined) {
    const date = body.scheduled_at ? new Date(body.scheduled_at) : null;
    if (date && Number.isNaN(date.getTime())) throw new ApiError(400, 'scheduled_at must be a valid date');
    order.scheduled_at = date;
  }
  if (body.notes !== undefined) order.notes = optionalString(body.notes, 'notes', 2000);
  if (body.assigned_driver_id !== undefined) {
    const oldDriverId = order.assigned_driver_id ? String(order.assigned_driver_id) : null;
    const newDriverId = await validateAssignedDriver(body.assigned_driver_id);
    order.assigned_driver_id = newDriverId;
    if (newDriverId && order.status === 'PENDING') {
      order.status = 'ASSIGNED';
      order.status_history.push({ status: 'ASSIGNED', changed_by: req.authUser.id, changed_by_role: req.authUser.role });
    } else if (!newDriverId && order.status === 'ASSIGNED') {
      order.status = 'PENDING';
      order.status_history.push({ status: 'PENDING', changed_by: req.authUser.id, changed_by_role: req.authUser.role, note: 'Driver assignment removed' });
    }
    await recordAuditLog({ actorUserId: req.authUser.id, action: 'ORDER_DRIVER_ASSIGNMENT_UPDATED', entityType: 'Order', entityId: order._id, metadata: { old_driver_id: oldDriverId, new_driver_id: newDriverId ? String(newDriverId) : null } });
  }
  await order.save();
  await recordAuditLog({ actorUserId: req.authUser.id, action: 'ORDER_UPDATED', entityType: 'Order', entityId: order._id, metadata: { order_number: order.order_number } });
  res.json({ order: orderView(order) });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, 'orderId must be a valid MongoDB id');
  const nextStatus = String(req.body?.status || '').trim().toUpperCase();
  if (!ORDER_STATUSES.includes(nextStatus)) throw new ApiError(400, `status must be one of: ${ORDER_STATUSES.join(', ')}`);
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  if (req.authUser.role === 'driver' && String(order.assigned_driver_id) !== req.authUser.id) {
    throw new ApiError(404, 'Order not found');
  }
  if (req.authUser.role === 'driver' && nextStatus === 'CANCELLED') {
    throw new ApiError(403, 'Drivers cannot cancel an order');
  }
  if (!NEXT_STATUSES[order.status]?.includes(nextStatus)) {
    throw new ApiError(409, `Order cannot move from ${order.status} to ${nextStatus}`);
  }
  if (nextStatus === 'ASSIGNED' && !order.assigned_driver_id) {
    throw new ApiError(409, 'Assign a driver before setting the order to ASSIGNED');
  }
  const note = optionalString(req.body?.note, 'note', 1000);
  order.status = nextStatus;
  order.status_history.push({ status: nextStatus, changed_by: req.authUser.id, changed_by_role: req.authUser.role, note });
  await order.save();
  await recordAuditLog({ actorUserId: req.authUser.id, actorModel: req.authUser.role === 'driver' ? 'Driver' : 'User', action: `ORDER_${nextStatus}`, entityType: 'Order', entityId: order._id, metadata: { order_number: order.order_number, note } });
  res.json({ order: orderView(order) });
});
