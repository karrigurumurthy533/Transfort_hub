import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import { Admin, Attendance, Driver, DriverRequest, Leave, Order, Transaction, Upload, Vehicle } from '../models/index.js';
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

export const getOverviewReport = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  if (!isIsoDate(from) || !isIsoDate(to)) throw new ApiError(400, 'from and to are required and must use YYYY-MM-DD format');
  if (from > to) throw new ApiError(400, 'from must be on or before to');
  const dateRange = dateBounds(from, to);

  let scopedDriverIds = null;
  let unitManagerIds = [];
  if (req.authUser.role === 'unit_manager') {
    scopedDriverIds = await Driver.find({ $or: [{ assigned_unit_manager_id: req.authUser.id }, { assigned_unit_id: req.authUser.id }] }).distinct('_id');
  } else if (req.authUser.role === 'project_manager') {
    unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    scopedDriverIds = unitManagerIds.length ? await Driver.find({ $or: [
      { assigned_unit_manager_id: { $in: unitManagerIds } }, { assigned_unit_id: { $in: unitManagerIds } },
    ] }).distinct('_id') : [];
  }
  const driverFilter = scopedDriverIds ? { _id: { $in: scopedDriverIds } } : {};
  const paymentFilter = scopedDriverIds ? { driver_id: { $in: scopedDriverIds } } : {};
  const attendanceFilter = scopedDriverIds ? { driver_id: { $in: scopedDriverIds } } : {};
  attendanceFilter.attendance_date = { $gte: from, $lte: to };
  const leaveFilter = { start_date: { $lte: to }, end_date: { $gte: from } };
  if (scopedDriverIds) leaveFilter.$or = [
    { applicant_model: 'Driver', applicant_id: { $in: scopedDriverIds } },
    { driver_id: { $in: scopedDriverIds } },
  ];
  const orderFilter = { created_at: dateRange };
  if (req.authUser.role === 'unit_manager') orderFilter.uploaded_by = new mongoose.Types.ObjectId(req.authUser.id);
  if (req.authUser.role === 'project_manager') orderFilter.uploaded_by = { $in: unitManagerIds };
  const vehicleFilter = scopedDriverIds ? { $or: [{ driver_id: { $in: scopedDriverIds } }] } : {};

  const [drivers, attendance, leaves, vehicles, transactions, orderImports, managers, expenseRequests, driverRequests] = await Promise.all([
    Driver.find({ ...driverFilter, joined_at: dateRange }).select('user_code full_name status kyc_status joined_at').sort({ joined_at: -1 }).limit(500).lean(),
    Attendance.find({ ...attendanceFilter }).populate('driver_id', 'user_code full_name').sort({ attendance_date: -1, check_in_at: -1 }).limit(500).lean(),
    Leave.find(leaveFilter).populate('applicant_id', 'full_name user_code').sort({ start_date: -1 }).limit(500).lean(),
    Vehicle.find(vehicleFilter).populate('driver_id', 'user_code full_name').sort({ created_at: -1 }).limit(500).lean(),
    Transaction.find({ ...paymentFilter, created_at: dateRange }).populate('driver_id', 'full_name user_code').sort({ created_at: -1 }).limit(500).lean(),
    Order.find(orderFilter).select('created_at status orders').sort({ created_at: -1 }).limit(500).lean(),
    req.authUser.role === 'admin'
      ? Admin.find({ role: { $in: ['project_manager', 'unit_manager'] }, joined_at: dateRange }).select('user_code full_name email role status joined_at').sort({ joined_at: -1 }).limit(500).lean()
      : req.authUser.role === 'project_manager'
        ? Admin.find({ _id: { $in: unitManagerIds }, role: 'unit_manager' }).select('user_code full_name email role status joined_at').sort({ full_name: 1 }).lean()
        : Promise.resolve([]),
    DriverRequest.find({ ...(scopedDriverIds ? { driver_id: { $in: scopedDriverIds } } : {}), request_type: 'EXTRA_EXPENSE', created_at: dateRange }).populate('driver_id', 'user_code full_name').sort({ created_at: -1 }).limit(500).lean(),
    DriverRequest.find({ ...(scopedDriverIds ? { driver_id: { $in: scopedDriverIds } } : {}), created_at: dateRange }).populate('driver_id', 'user_code full_name').sort({ created_at: -1 }).limit(500).lean(),
  ]);

  const flatOrders = orderImports.flatMap((record) => (record.orders || []).map((order) => ({
    order_id: order.external_order_id || String(order._id), recipient: order.recipient_name || '—',
    driver: order.assigned_driver_id ? String(order.assigned_driver_id) : 'Unassigned',
    status: order.order_status || '—', import_date: record.created_at,
  })));
  const orderDriverIds = [...new Set(orderImports.flatMap((record) => (record.orders || []).map((order) => String(order.assigned_driver_id || '')).filter((id) => mongoose.Types.ObjectId.isValid(id))))];
  const orderDrivers = orderDriverIds.length ? await Driver.find({ _id: { $in: orderDriverIds } }).select('_id full_name').lean() : [];
  const orderDriverMap = new Map(orderDrivers.map((driver) => [String(driver._id), driver.full_name]));
  flatOrders.forEach((order) => { if (order.driver !== 'Unassigned') order.driver = orderDriverMap.get(order.driver) || 'Unknown driver'; });
  const statuses = (records, key) => Object.fromEntries([...new Set(records.map((record) => String(record[key] || 'UNKNOWN').toUpperCase()))].map((status) => [status.toLowerCase(), records.filter((record) => String(record[key] || 'UNKNOWN').toUpperCase() === status).length]));

  const reports = {
    orders: { summary: { total_orders: flatOrders.length, total_imports: orderImports.length, assigned: flatOrders.filter((order) => order.driver !== 'Unassigned').length, pending: flatOrders.filter((order) => order.status === 'PENDING' || order.status === 'DRAFT').length }, records: flatOrders },
    drivers: { summary: { total: drivers.length, active: drivers.filter((driver) => driver.status === 'active').length, inactive: drivers.filter((driver) => driver.status === 'inactive').length, kyc_pending: drivers.filter((driver) => driver.kyc_status !== 'APPROVED').length }, records: drivers.map((driver) => ({ driver_code: driver.user_code, driver: driver.full_name, status: driver.status, kyc_status: driver.kyc_status, joined_at: driver.joined_at })) },
    attendance: { summary: { records: attendance.length, checked_out: attendance.filter((record) => Boolean(record.check_out_at)).length, open_sessions: attendance.filter((record) => !record.check_out_at).length }, records: attendance.map((record) => ({ date: record.attendance_date, driver_code: record.driver_id?.user_code || '—', driver: record.driver_id?.full_name || 'Unknown', check_in: record.check_in_at, check_out: record.check_out_at || '—', duration_seconds: record.duration_seconds ?? '—' })) },
    leaves: { summary: { total: leaves.length, ...statuses(leaves, 'status') }, records: leaves.map((leave) => ({ applicant: leave.applicant_id?.full_name || 'Unknown applicant', applicant_code: leave.applicant_id?.user_code || '—', start_date: leave.start_date, end_date: leave.end_date, leave_type: leave.leave_type, status: leave.status, reason: leave.reason })) },
    vehicles: { summary: { total: vehicles.length, assigned: vehicles.filter((vehicle) => Boolean(vehicle.driver_id)).length, available: vehicles.filter((vehicle) => !vehicle.driver_id && vehicle.status === 'ACTIVE').length, out_of_service: vehicles.filter((vehicle) => ['NEEDS_INSPECTION', 'OUT_OF_SERVICE'].includes(vehicle.status)).length }, records: vehicles.map((vehicle) => ({ vehicle_number: vehicle.vehicle_number, type: vehicle.vehicle_type || '—', model: vehicle.vehicle_model || '—', driver: vehicle.driver_id?.full_name || 'Unassigned', status: vehicle.status })) },
    payments: { summary: { total: transactions.length, paid: transactions.filter((transaction) => transaction.status === 'PROCESSED').length, processing: transactions.filter((transaction) => ['QUEUED', 'PROCESSING'].includes(transaction.status)).length, needs_review: transactions.filter((transaction) => ['FAILED', 'REVERSED'].includes(transaction.status)).length }, records: transactions.map((transaction) => ({ payment_id: transaction.razorpay_payout_id || transaction.reference_id, driver: transaction.driver_id?.full_name || 'Unknown driver', driver_code: transaction.driver_id?.user_code || '—', amount_inr: transaction.amount_paise / 100, method: transaction.mode, status: transaction.status, created_at: transaction.created_at })) },
    managers: { summary: { total: managers.length, active: managers.filter((manager) => manager.status === 'active').length, inactive: managers.filter((manager) => manager.status === 'inactive').length }, records: managers.map((manager) => ({ manager: manager.full_name, code: manager.user_code, role: manager.role, email: manager.email, status: manager.status })) },
    expenses: { summary: { total_requests: expenseRequests.length, amount_requested: expenseRequests.reduce((sum, request) => sum + (Number(request.amount) || 0), 0), pending: expenseRequests.filter((request) => request.status === 'PENDING').length, approved: expenseRequests.filter((request) => request.status === 'APPROVED').length }, records: expenseRequests.map((request) => ({ driver: request.driver_id?.full_name || 'Unknown', expense_type: request.expense_type || '—', amount: request.amount ?? 0, status: request.status, created_at: request.created_at, reason: request.reason })) },
    requests: { summary: { total: driverRequests.length, pending: driverRequests.filter((request) => request.status === 'PENDING').length, approved: driverRequests.filter((request) => request.status === 'APPROVED').length, rejected: driverRequests.filter((request) => request.status === 'REJECTED').length }, records: driverRequests.map((request) => ({ driver: request.driver_id?.full_name || 'Unknown', type: request.request_type, category: request.category || request.expense_type || '—', amount: request.amount ?? '—', status: request.status, created_at: request.created_at, reason: request.reason })) },
  };
  const dateFilter = { from, to, timezone: 'Asia/Kolkata' };
  if (req.query.format === 'xlsx') {
    const reportKey = String(req.query.type || 'orders');
    const report = reports[reportKey];
    if (!report) throw new ApiError(400, 'Unknown report type');

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'TransfortHub';
    workbook.created = new Date();
    const sheet = workbook.addWorksheet(reportKey.slice(0, 31));
    sheet.addRow([`${reportKey.charAt(0).toUpperCase()}${reportKey.slice(1)} report`]);
    sheet.addRow([`Period: ${from} to ${to} (Asia/Kolkata)`]);
    sheet.addRow([]);
    sheet.addRow(['Summary']);
    Object.entries(report.summary).forEach(([key, value]) => sheet.addRow([key.replaceAll('_', ' '), value]));
    sheet.addRow([]);

    const records = report.records || [];
    const columns = records.length ? Object.keys(records[0]) : [];
    if (columns.length) {
      const header = sheet.addRow(columns.map((column) => column.replaceAll('_', ' ')));
      header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF102957' } };
      records.forEach((record) => sheet.addRow(columns.map((column) => {
        const value = record[column];
        return value instanceof Date ? value : value == null ? '' : value;
      })));
      sheet.autoFilter = { from: { row: header.number, column: 1 }, to: { row: header.number, column: columns.length } };
      sheet.views = [{ state: 'frozen', ySplit: header.number }];
    } else {
      sheet.addRow(['No records found for this report and period.']);
    }
    sheet.columns.forEach((column) => { column.width = Math.min(Math.max(column.header?.length || 12, 16), 34); });
    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="transforthub-${reportKey}-${from}-${to}.xlsx"`);
    return res.send(Buffer.from(buffer));
  }

  res.json({ date_filter: dateFilter, reports });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const year = Number(today.slice(0, 4));
  const monthStart = new Date(`${today.slice(0, 7)}-01T00:00:00+05:30`);
  const nextMonthStart = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1));
  let unitManagerIds = [];
  const driverFilter = {};
  const orderFilter = {};
  if (req.authUser.role === 'unit_manager') {
    driverFilter.$or = [{ assigned_unit_manager_id: req.authUser.id }, { assigned_unit_id: req.authUser.id }];
    orderFilter.uploaded_by = new mongoose.Types.ObjectId(req.authUser.id);
  } else if (req.authUser.role === 'project_manager') {
    unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    driverFilter.$or = [
      { assigned_unit_manager_id: { $in: unitManagerIds } },
      { assigned_unit_id: { $in: unitManagerIds } },
    ];
    orderFilter.uploaded_by = { $in: unitManagerIds };
  } else if (req.authUser.role === 'driver') {
    driverFilter._id = new mongoose.Types.ObjectId(req.authUser.id);
    orderFilter['orders.assigned_driver_id'] = new mongoose.Types.ObjectId(req.authUser.id);
  }

  const drivers = await Driver.find(driverFilter).select('_id full_name user_code status joined_at').lean();
  const driverIds = drivers.map((driver) => driver._id);
  if (req.authUser.role === 'unit_manager') {
    delete orderFilter.uploaded_by;
    orderFilter.$or = [
      { uploaded_by: new mongoose.Types.ObjectId(req.authUser.id) },
      { 'orders.assigned_driver_id': { $in: driverIds } },
    ];
  } else if (req.authUser.role === 'project_manager') {
    delete orderFilter.uploaded_by;
    orderFilter.$or = [
      { uploaded_by: { $in: unitManagerIds } },
      { 'orders.assigned_driver_id': { $in: driverIds } },
    ];
  }
  const todayStart = new Date(`${today}T00:00:00+05:30`);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);
  const yearStart = dateBounds(`${year}-01-01`, `${year}-12-31`).$gte;
  const nextYearStart = dateBounds(`${year + 1}-01-01`, `${year + 1}-01-01`).$gte;
  const completedMatch = { $or: [{ 'orders.tracking_status': 'COMPLETED' }, { 'orders.order_status': 'DELIVERED' }] };

  const [orderStatusRows, monthlyRows, topDriverRows, unitRows, paidThisMonth, presentToday, managerUsers, recentImports, recentPayouts, recentDrivers] = await Promise.all([
    Order.aggregate([
      { $match: orderFilter }, { $unwind: '$orders' },
      { $group: { _id: { order_status: '$orders.order_status', tracking_status: '$orders.tracking_status' }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...orderFilter, created_at: { $gte: yearStart, $lt: nextYearStart } } }, { $unwind: '$orders' },
      { $group: { _id: { month: { $month: '$created_at' }, order_status: '$orders.order_status', tracking_status: '$orders.tracking_status' }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...orderFilter, created_at: { $gte: yearStart, $lt: nextYearStart } } }, { $unwind: '$orders' },
      { $match: { 'orders.assigned_driver_id': { $ne: null }, ...completedMatch } },
      { $group: { _id: '$orders.assigned_driver_id', deliveries: { $sum: 1 } } }, { $sort: { deliveries: -1 } }, { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: orderFilter }, { $unwind: '$orders' },
      { $group: { _id: { $ifNull: ['$orders.unit_id', 'Unassigned'] }, total: { $sum: 1 }, delivered: { $sum: { $cond: [{ $or: [{ $eq: ['$orders.tracking_status', 'COMPLETED'] }, { $eq: ['$orders.order_status', 'DELIVERED'] }] }, 1, 0] } } } },
      { $sort: { total: -1 } }, { $limit: 8 },
    ]),
    Transaction.aggregate([
      { $match: { driver_id: { $in: driverIds }, status: 'PROCESSED', processed_at: { $gte: monthStart, $lt: nextMonthStart } } },
      { $group: { _id: null, amount_paise: { $sum: '$amount_paise' }, count: { $sum: 1 } } },
    ]),
    Attendance.countDocuments({ driver_id: { $in: driverIds }, attendance_date: today }),
    req.authUser.role === 'admin'
      ? Admin.countDocuments({ role: { $in: ['project_manager', 'unit_manager'] } })
      : req.authUser.role === 'project_manager'
        ? Admin.countDocuments({ _id: { $in: unitManagerIds }, role: 'unit_manager' })
        : Promise.resolve(0),
    Order.find(orderFilter).sort({ created_at: -1 }).limit(5).select('source_file_name created_at status').lean(),
    Transaction.find({ driver_id: { $in: driverIds } }).sort({ created_at: -1 }).limit(5).select('driver_id amount_paise status created_at').lean(),
    Driver.find(driverFilter).sort({ joined_at: -1 }).limit(5).select('full_name user_code joined_at').lean(),
  ]);

  const totalOrders = orderStatusRows.reduce((sum, row) => sum + row.count, 0);
  const delivered = orderStatusRows.filter(({ _id }) => _id.tracking_status === 'COMPLETED' || _id.order_status === 'DELIVERED').reduce((sum, row) => sum + row.count, 0);
  const pending = orderStatusRows.filter(({ _id }) => ['DRAFT', 'PENDING'].includes(String(_id.order_status || '').toUpperCase())).reduce((sum, row) => sum + row.count, 0);
  const cancelled = orderStatusRows.filter(({ _id }) => _id.tracking_status === 'CANCELLED' || _id.order_status === 'CANCELLED').reduce((sum, row) => sum + row.count, 0);
  const active = Math.max(0, totalOrders - delivered - pending - cancelled);
  const monthly = Array.from({ length: 12 }, (_, index) => ({ month: new Date(Date.UTC(year, index, 1)).toLocaleString('en', { month: 'short', timeZone: 'UTC' }), total: 0, completed: 0, pending: 0 }));
  monthlyRows.forEach(({ _id, count }) => {
    const item = monthly[_id.month - 1];
    if (!item) return;
    item.total += count;
    if (_id.tracking_status === 'COMPLETED' || _id.order_status === 'DELIVERED') item.completed += count;
    if (['DRAFT', 'PENDING'].includes(String(_id.order_status || '').toUpperCase())) item.pending += count;
  });
  const topIds = topDriverRows.map((row) => row._id);
  const topDriverRecords = topIds.length ? await Driver.find({ _id: { $in: topIds } }).select('_id full_name user_code').lean() : [];
  const topDriverMap = new Map(topDriverRecords.map((driver) => [String(driver._id), driver]));
  const deliveryStatus = [
    { name: 'Delivered', value: delivered }, { name: 'Active', value: active }, { name: 'Pending', value: pending }, { name: 'Cancelled', value: cancelled },
  ];
  const activities = [
    ...recentImports.map((record) => ({ kind: 'order', text: `Order import ${record.source_file_name} · ${record.status}`, date: record.created_at })),
    ...recentPayouts.map((payout) => ({ kind: 'payment', text: `Salary payout ${payout.status} · ₹${(payout.amount_paise / 100).toLocaleString('en-IN')}`, date: payout.created_at })),
    ...recentDrivers.map((driver) => ({ kind: 'driver', text: `Driver registered: ${driver.full_name} (${driver.user_code})`, date: driver.joined_at })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6);

  res.json({
    date: today,
    summary: {
      total_drivers: drivers.length,
      active_drivers: drivers.filter((driver) => driver.status === 'active').length,
      delivered_orders: delivered,
      active_orders: active,
      salary_paid_this_month_inr: (paidThisMonth[0]?.amount_paise || 0) / 100,
      salary_payments_this_month: paidThisMonth[0]?.count || 0,
      total_users: drivers.length + managerUsers,
      attendance_present_today: presentToday,
    },
    orders_by_month: monthly,
    delivery_status: deliveryStatus,
    top_drivers: topDriverRows.map((row) => ({ driver_id: String(row._id), driver_name: topDriverMap.get(String(row._id))?.full_name || 'Unknown driver', driver_code: topDriverMap.get(String(row._id))?.user_code || '', deliveries: row.deliveries })),
    unit_performance: unitRows.map((row) => ({ unit_name: row._id || 'Unassigned', orders: row.total, success_rate: row.total ? Math.round((row.delivered / row.total) * 1000) / 10 : 0 })),
    recent_activities: activities,
  });
});
