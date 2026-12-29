import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { Readable } from 'node:stream';
import { PDFParse } from 'pdf-parse';
import { createWorker } from 'tesseract.js';
import ExcelJS from 'exceljs';
import { Driver, DriverLocation, DriverLocationHistory, Order, Upload, Vehicle } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';
import { deleteCloudinaryAssets, uploadBufferToCloudinary, validateUploadedFileSignature } from '../utils/upload.js';

const HEADER_ALIASES = {
  external_order_id: ['externalorderid', 'orderid', 'orderno', 'ordernumber', 'externalid'],
  unit_id: ['unitid', 'storeid', 'warehouseid', 'unitcode', 'storecode'],
  recipient_name: ['recipientname', 'customername', 'customer', 'consigneename'],
  recipient_phone: ['recipientphone', 'customerphone', 'phone', 'mobile', 'contactnumber'],
  pickup_location: ['pickuplocation', 'pickupaddress', 'origin', 'source', 'collectionpoint'],
  drop_location: ['droplocation', 'dropaddress', 'destination', 'deliveryaddress', 'address', 'shippingaddress'],
  pickup_pincode: ['pickuppincode', 'pickuppin', 'originpincode'],
  drop_pincode: ['droppincode', 'deliverypincode', 'destinationpincode', 'shippingpincode'],
  pickup_latitude: ['pickuplatitude', 'pickuplat', 'originlatitude'],
  pickup_longitude: ['pickuplongitude', 'pickuplon', 'originlongitude'],
  drop_latitude: ['droplatitude', 'droplat', 'destinationlatitude'],
  drop_longitude: ['droplongitude', 'droplon', 'destinationlongitude'],
  item_name: ['itemname', 'item', 'product', 'productname', 'orderitems'],
  item_code: ['itemcode', 'sku', 'productcode'],
  quantity: ['quantity', 'qty', 'itemquantity'],
  scheduled_window: ['scheduledwindow', 'deliverywindow', 'scheduleddelivery', 'deliverydate', 'slot'],
};

function normalizeHeader(value) {
  return String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cellText(value) {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    if (Array.isArray(value.richText)) return value.richText.map((part) => part.text).join('').trim();
    if (value.text) return String(value.text).trim();
    if (value.result !== undefined) return cellText(value.result);
    return '';
  }
  return String(value).trim();
}

function coordinate(value, minimum, maximum) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) && number >= minimum && number <= maximum ? number : null;
}

function indianPincode(value) {
  const text = String(value ?? '').trim();
  return /^\d{6}$/.test(text) ? text : '';
}

function headerMap(values) {
  const normalized = values.map(normalizeHeader);
  return Object.fromEntries(Object.entries(HEADER_ALIASES).map(([field, aliases]) => [
    field,
    normalized.findIndex((header) => aliases.includes(header)),
  ]));
}

function rowToOrder(values, headers) {
  const get = (key) => headers[key] >= 0 ? cellText(values[headers[key]]) : '';
  const orderId = get('external_order_id');
  if (!orderId) return null;
  const quantityText = get('quantity');
  const quantity = quantityText ? Number(quantityText) : null;
  return {
    external_order_id: orderId,
    unit_id: get('unit_id'),
    recipient_name: get('recipient_name'),
    recipient_phone: get('recipient_phone'),
    pickup_location: get('pickup_location'),
    drop_location: get('drop_location'),
    pickup_pincode: indianPincode(get('pickup_pincode')),
    drop_pincode: indianPincode(get('drop_pincode')),
    pickup_latitude: coordinate(get('pickup_latitude'), -90, 90),
    pickup_longitude: coordinate(get('pickup_longitude'), -180, 180),
    drop_latitude: coordinate(get('drop_latitude'), -90, 90),
    drop_longitude: coordinate(get('drop_longitude'), -180, 180),
    items: get('item_name') ? [{ item_code: get('item_code') || null, item_name: get('item_name'), quantity: Number.isFinite(quantity) ? quantity : null }] : [],
    scheduled_window: get('scheduled_window'),
    order_status: 'DRAFT',
  };
}

async function extractSpreadsheet(buffer, isCsv) {
  const workbook = new ExcelJS.Workbook();
  if (isCsv) await workbook.csv.read(Readable.from([buffer]));
  else await workbook.xlsx.load(buffer);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) throw new ApiError(422, 'The uploaded spreadsheet has no worksheets');

  let headerRowNumber = 0;
  let headers = null;
  const scanTo = Math.min(worksheet.rowCount, 20);
  for (let rowNumber = 1; rowNumber <= scanTo; rowNumber += 1) {
    const values = worksheet.getRow(rowNumber).values.slice(1);
    const candidate = headerMap(values);
    if (candidate.external_order_id >= 0) {
      headerRowNumber = rowNumber;
      headers = candidate;
      break;
    }
  }
  if (!headers) throw new ApiError(422, 'Could not find an Order ID column in the first worksheet');

  const orders = [];
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber <= headerRowNumber) return;
    const order = rowToOrder(row.values.slice(1), headers);
    if (!order) return;
    const existing = orders.find((item) => item.external_order_id === order.external_order_id);
    if (existing) {
      for (const field of ['unit_id', 'recipient_name', 'recipient_phone', 'pickup_location', 'drop_location', 'scheduled_window']) {
        if (!existing[field] && order[field]) existing[field] = order[field];
      }
      if (order.items.length) existing.items.push(...order.items);
    } else {
      orders.push(order);
    }
  });
  return orders;
}

function labeledValue(block, labels) {
  const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  const labelPattern = labels.map(escapeRegex).join('|');
  const lines = String(block ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const match = line.match(new RegExp(`^(?:${labelPattern})\\b\\s*(?::|#|-)?\\s*(.*)$`, 'i'));
    if (!match) continue;
    if (match[1]) return match[1].trim();

    // Some generated PDFs place the field value on the line after its label.
    const nextLine = lines[index + 1] ?? '';
    if (nextLine && !new RegExp(`^(?:${labelPattern})\\b`, 'i').test(nextLine)) return nextLine;
  }
  return '';
}

function extractOrdersFromText(text) {
  const orderIdPattern = /(?:^|\n)\s*(?:external\s+)?order\s*(?:id|number|no\.?)[\s:#-]+([^\n]+)/gi;
  const matches = [...text.matchAll(orderIdPattern)];
  if (!matches.length) {
    throw new ApiError(422, text.trim()
      ? 'Could not identify labeled Order ID fields. Check the document labels or upload an Excel/CSV file.'
      : 'No readable text was found. Use a clearer image or a searchable PDF.');
  }
  return matches.map((match, index) => {
    const start = match.index ?? 0;
    const end = matches[index + 1]?.index ?? text.length;
    const block = text.slice(start, end);
    const item = labeledValue(block, ['order items', 'item', 'product']);
    const quantity = labeledValue(block, ['quantity', 'qty']);
    return {
      external_order_id: match[1].trim(),
      unit_id: labeledValue(block, ['unit id', 'store id', 'warehouse id', 'unit code']),
      recipient_name: labeledValue(block, ['recipient name', 'customer name', 'consignee']),
      recipient_phone: labeledValue(block, ['recipient phone', 'customer phone', 'phone', 'mobile']),
      pickup_location: labeledValue(block, ['pickup location', 'pickup address', 'pickup', 'origin', 'source']),
      drop_location: labeledValue(block, ['drop location', 'drop address', 'destination', 'delivery address', 'address']),
      pickup_pincode: indianPincode(labeledValue(block, ['pickup pincode', 'pickup pin', 'origin pincode'])),
      drop_pincode: indianPincode(labeledValue(block, ['drop pincode', 'delivery pincode', 'destination pincode', 'shipping pincode'])),
      pickup_latitude: coordinate(labeledValue(block, ['pickup latitude', 'pickup lat', 'origin latitude']), -90, 90),
      pickup_longitude: coordinate(labeledValue(block, ['pickup longitude', 'pickup lon', 'origin longitude']), -180, 180),
      drop_latitude: coordinate(labeledValue(block, ['drop latitude', 'drop lat', 'destination latitude']), -90, 90),
      drop_longitude: coordinate(labeledValue(block, ['drop longitude', 'drop lon', 'destination longitude']), -180, 180),
      items: item ? [{ item_code: null, item_name: item, quantity: quantity && Number.isFinite(Number(quantity)) ? Number(quantity) : null }] : [],
      scheduled_window: labeledValue(block, ['scheduled window', 'delivery window', 'scheduled delivery', 'delivery date']),
      order_status: 'DRAFT',
    };
  });
}

async function extractPdf(buffer) {
  const parser = new PDFParse({ data: buffer });
  let text;
  try {
    text = (await parser.getText()).text;
  } finally {
    await parser.destroy();
  }
  return extractOrdersFromText(text);
}

async function extractImage(buffer) {
  const worker = await createWorker('eng');
  try {
    const result = await worker.recognize(buffer);
    return extractOrdersFromText(result.data.text);
  } finally {
    await worker.terminate();
  }
}

function hasImageSignature(buffer, extension) {
  if (extension === 'png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (extension === 'jpg' || extension === 'jpeg') return buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (extension === 'webp') return buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP';
  if (extension === 'tif' || extension === 'tiff') {
    const signature = buffer.subarray(0, 4).toString('hex');
    return signature === '49492a00' || signature === '4d4d002a';
  }
  return false;
}

function orderWarnings(orders) {
  const warnings = [];
  const requiredFields = ['unit_id', 'recipient_name', 'recipient_phone', 'pickup_location', 'drop_location'];
  for (const [index, order] of orders.entries()) {
    const missing = requiredFields.filter((field) => !String(order[field] ?? '').trim());
    if (missing.length) warnings.push(`Order ${index + 1} (${order.external_order_id}): review missing ${missing.join(', ')}`);
  }
  return warnings;
}

function canViewImport(importRecord, user) {
  return user.role !== 'unit_manager' || String(importRecord.uploaded_by) === user.id;
}

function importView(record) {
  return {
    id: String(record._id),
    source_file_name: record.source_file_name,
    source_mime_type: record.source_mime_type,
    status: record.status,
    extraction_warnings: record.extraction_warnings,
    orders: record.orders,
    uploaded_by: String(record.uploaded_by),
    uploaded_by_name: record.uploaded_by_name,
    created_at: record.created_at,
    submitted_at: record.submitted_at,
    approved_by: record.approved_by ? String(record.approved_by) : null,
    approved_at: record.approved_at,
  };
}

export const extractOrderDocument = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) throw new ApiError(400, 'document file is required');

  const extension = file.originalname.toLowerCase().split('.').pop();
  const isPdf = extension === 'pdf' && file.mimetype === 'application/pdf' && file.buffer.subarray(0, 5).toString() === '%PDF-';
  const isXlsx = extension === 'xlsx' && file.buffer.subarray(0, 2).toString('hex') === '504b';
  const isCsv = extension === 'csv' && ['text/csv', 'application/vnd.ms-excel', 'text/plain'].includes(file.mimetype);
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'tif', 'tiff'].includes(extension)
    && ['image/png', 'image/jpeg', 'image/webp', 'image/tiff'].includes(file.mimetype)
    && hasImageSignature(file.buffer, extension);
  if (!isPdf && !isXlsx && !isCsv && !isImage) {
    throw new ApiError(400, 'Upload a valid PDF, XLSX, CSV, PNG, JPG, WEBP, or TIFF file');
  }

  const orders = isPdf ? await extractPdf(file.buffer)
    : isImage ? await extractImage(file.buffer)
      : await extractSpreadsheet(file.buffer, isCsv);
  if (!orders.length) throw new ApiError(422, 'No order rows were found in the uploaded document');
  if (orders.length > 500) throw new ApiError(413, 'An import can contain at most 500 orders');
  const record = await Order.create({
    uploaded_by: req.authUser.id,
    uploaded_by_name: req.authUser.full_name ?? 'Unit Manager',
    source_file_name: file.originalname.slice(0, 255),
    source_mime_type: file.mimetype,
    source_sha256: createHash('sha256').update(file.buffer).digest('hex'),
    status: 'DRAFT',
    extraction_warnings: orderWarnings(orders),
    orders,
  });

  res.status(201).json({ message: 'Document text extracted. Review and correct the order data before approval.', import: importView(record) });
});

export const approveOrderImport = asyncHandler(async (req, res) => {
  const { importId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(importId)) throw new ApiError(400, 'importId must be a valid MongoDB id');
  const record = await Order.findById(importId);
  if (!record || !canViewImport(record, req.authUser)) throw new ApiError(404, 'Order import not found');
  if (record.status !== 'DRAFT') throw new ApiError(409, 'This order import has already been submitted');

  const orders = req.body?.orders;
  if (!Array.isArray(orders) || !orders.length || orders.length > 500) {
    throw new ApiError(400, 'orders must contain between 1 and 500 corrected order records');
  }
  const assignedDriverId = req.body?.assigned_driver_id;
  if (!mongoose.Types.ObjectId.isValid(assignedDriverId)) {
    throw new ApiError(400, 'assigned_driver_id is required and must be a valid driver id');
  }
  const assignableDriver = await Driver.findOne({
    _id: assignedDriverId,
    status: 'active',
    kyc_status: 'APPROVED',
  }).select('_id').lean();
  if (!assignableDriver) throw new ApiError(400, 'Assigned driver must be active and have approved KYC');

  const normalizedOrders = orders.map((order, index) => {
    if (!order || typeof order !== 'object' || Array.isArray(order)) throw new ApiError(400, `orders[${index}] must be an object`);
    const required = ['external_order_id', 'unit_id', 'recipient_name', 'recipient_phone', 'pickup_location', 'drop_location'];
    const result = {};
    for (const field of required) {
      const value = order[field];
      if (typeof value !== 'string' || !value.trim() || value.trim().length > ({ external_order_id: 120, unit_id: 120, recipient_name: 160, recipient_phone: 32, pickup_location: 2000, drop_location: 2000 }[field])) {
        throw new ApiError(400, `orders[${index}].${field} is required and has an invalid length`);
      }
      result[field] = value.trim();
    }
    const originalOrder = (order._id && record.orders.find((candidate) => String(candidate._id) === String(order._id)))
      || record.orders.find((candidate) => candidate.external_order_id === order.external_order_id);
    if (!originalOrder) throw new ApiError(400, `orders[${index}] must match an order extracted from this document`);
    for (const field of ['pickup_latitude', 'pickup_longitude', 'drop_latitude', 'drop_longitude']) {
      const value = order[field] == null || order[field] === '' ? null : Number(order[field]);
      const valid = value === null || (Number.isFinite(value)
        && (field.endsWith('latitude') ? value >= -90 && value <= 90 : value >= -180 && value <= 180));
      if (!valid) throw new ApiError(400, `orders[${index}].${field} is outside its valid coordinate range`);
      result[field] = value;
    }
    for (const field of ['pickup_pincode', 'drop_pincode']) {
      const value = typeof order[field] === 'string' ? order[field].trim() : '';
      if (value && !/^\d{6}$/.test(value)) throw new ApiError(400, `orders[${index}].${field} must be a 6-digit Indian pincode`);
      result[field] = value;
    }
    result.assigned_driver_id = String(assignedDriverId);
    result.driver_response_status = 'PENDING';
    if (order.items !== undefined && !Array.isArray(order.items)) throw new ApiError(400, `orders[${index}].items must be an array`);
    result.items = (order.items || []).map((item, itemIndex) => {
      if (!item || typeof item !== 'object') throw new ApiError(400, `orders[${index}].items[${itemIndex}] is invalid`);
      const quantity = item.quantity === null || item.quantity === undefined || item.quantity === '' ? null : Number(item.quantity);
      if (quantity !== null && (!Number.isFinite(quantity) || quantity < 0)) throw new ApiError(400, `orders[${index}].items[${itemIndex}].quantity is invalid`);
      return {
        item_code: item.item_code ? String(item.item_code).trim().slice(0, 120) : null,
        item_name: item.item_name ? String(item.item_name).trim().slice(0, 300) : null,
        quantity,
      };
    });
    result.scheduled_window = typeof order.scheduled_window === 'string' ? order.scheduled_window.trim().slice(0, 160) : '';
    // Unit Manager's reviewed submission is the final approval; there is no second approval step.
    result.order_status = 'APPROVED';
    return result;
  });

  record.orders = normalizedOrders;
  record.extraction_warnings = [];
  record.status = 'APPROVED';
  record.submitted_at = new Date();
  record.approved_by = req.authUser.id;
  record.approved_at = record.submitted_at;
  await record.save();
  void recordAuditLog({
    actorUserId: req.authUser.id,
    actorModel: 'Admin',
    action: 'DMART_ORDER_IMPORT_APPROVED',
    entityType: 'Order',
    entityId: record._id,
    metadata: { order_count: normalizedOrders.length, source_file_name: record.source_file_name },
  });

  res.json({ message: 'Reviewed orders approved and saved successfully. No further approval is required.', import: importView(record) });
});

export const createManualOrder = asyncHandler(async (req, res) => {
  const body = req.body ?? {};
  const required = ['external_order_id', 'recipient_name', 'recipient_phone', 'pickup_location', 'drop_location'];
  for (const field of required) {
    const value = body[field];
    const maxLength = { external_order_id: 120, recipient_name: 160, recipient_phone: 32, pickup_location: 2000, drop_location: 2000 }[field];
    if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
      throw new ApiError(400, `${field} is required and has an invalid length`);
    }
  }
  const coordinates = {};
  for (const [field, min, max] of [
    ['pickup_latitude', -90, 90], ['pickup_longitude', -180, 180],
    ['drop_latitude', -90, 90], ['drop_longitude', -180, 180],
  ]) {
    const value = Number(body[field]);
    if (!Number.isFinite(value) || value < min || value > max) throw new ApiError(400, `${field} must be a valid map coordinate`);
    coordinates[field] = value;
  }
  for (const field of ['pickup_pincode', 'drop_pincode']) {
    if (typeof body[field] !== 'string' || !/^\d{6}$/.test(body[field].trim())) {
      throw new ApiError(400, `${field} must be a 6-digit Indian pincode`);
    }
  }
  let assignedDriverId = null;
  if (body.assigned_driver_id) {
    if (!mongoose.Types.ObjectId.isValid(body.assigned_driver_id)) throw new ApiError(400, 'assigned_driver_id is invalid');
    const driverFilter = { _id: body.assigned_driver_id, status: 'active', kyc_status: 'APPROVED' };
    if (req.authUser.role === 'unit_manager') driverFilter.assigned_unit_manager_id = req.authUser.id;
    const driver = await Driver.findOne(driverFilter).select('_id').lean();
    if (!driver) throw new ApiError(400, 'Assigned driver must be active, approved and assigned to your unit');
    assignedDriverId = driver._id;
  }
  const externalOrderId = body.external_order_id.trim();
  const collision = await Order.exists({ 'orders.external_order_id': externalOrderId });
  if (collision) throw new ApiError(409, 'That order ID already exists. Enter a unique order ID.');
  const order = {
    external_order_id: externalOrderId,
    unit_id: typeof body.unit_id === 'string' ? body.unit_id.trim().slice(0, 120) : '',
    recipient_name: body.recipient_name.trim(),
    recipient_phone: body.recipient_phone.trim(),
    pickup_location: body.pickup_location.trim(),
    drop_location: body.drop_location.trim(),
    pickup_pincode: body.pickup_pincode.trim(),
    drop_pincode: body.drop_pincode.trim(),
    ...coordinates,
    assigned_driver_id: assignedDriverId,
    driver_response_status: assignedDriverId ? 'PENDING' : null,
    items: typeof body.order_type === 'string' || typeof body.details === 'string'
      ? [{ item_name: [body.order_type, body.details].filter((value) => typeof value === 'string' && value.trim()).join(' · '), quantity: null }]
      : [],
    scheduled_window: typeof body.scheduled_window === 'string' ? body.scheduled_window.trim().slice(0, 160) : '',
    order_status: assignedDriverId ? 'APPROVED' : 'PENDING',
  };
  const now = new Date();
  const record = await Order.create({
    uploaded_by: req.authUser.id,
    uploaded_by_name: req.authUser.full_name ?? 'Unit Manager',
    source_file_name: 'Manual order entry',
    source_mime_type: 'application/json',
    source_sha256: createHash('sha256').update(JSON.stringify(order)).digest('hex'),
    status: 'APPROVED',
    extraction_warnings: [],
    orders: [order],
    submitted_at: now,
    approved_by: req.authUser.id,
    approved_at: now,
  });
  res.status(201).json({ message: 'Order created successfully.', order: record.orders[0] });
});

export const listOrderImports = asyncHandler(async (req, res) => {
  const filter = req.authUser.role === 'unit_manager' ? { uploaded_by: req.authUser.id } : {};
  if (req.query.status) filter.status = String(req.query.status).toUpperCase();
  const search = String(req.query.search ?? '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.source_file_name = { $regex: escaped, $options: 'i' };
  }
  const sortFields = { created_at: 'created_at', submitted_at: 'submitted_at', approved_at: 'approved_at', status: 'status', source_file_name: 'source_file_name' };
  const sortField = sortFields[String(req.query.sortBy || 'created_at')] || 'created_at';
  const direction = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  let query = Order.find(filter).sort({ [sortField]: direction, _id: direction });
  if (hasPagination) query = query.skip((page - 1) * limit).limit(limit);
  const records = await query.lean();
  const total = hasPagination ? await Order.countDocuments(filter) : undefined;
  res.json({ ...(hasPagination ? { page, limit, total, count: records.length } : { count: records.length }), imports: records.map(importView) });
});

export const listAllOrders = asyncHandler(async (req, res) => {
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  const sortFields = { approved_at: 'approved_at', external_order_id: 'orders.external_order_id', unit_id: 'orders.unit_id', recipient_name: 'orders.recipient_name', status: 'orders.order_status' };
  const sortField = sortFields[String(req.query.sortBy || 'approved_at')] || 'approved_at';
  const direction = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const orderMatch = {};
  const isUnitManager = req.authUser.role === 'unit_manager';
  const unitManagerDriverIds = isUnitManager
    ? await Driver.find({ assigned_unit_manager_id: req.authUser.id }).distinct('_id')
    : null;
  if (req.query.status) orderMatch['orders.order_status'] = String(req.query.status).trim().toUpperCase();
  else orderMatch['orders.order_status'] = { $ne: 'DRAFT' };
  if (req.query.assigned_driver_id) {
    if (!mongoose.Types.ObjectId.isValid(req.query.assigned_driver_id)) {
      throw new ApiError(400, 'assigned_driver_id must be a valid MongoDB id');
    }
    const requestedDriverId = new mongoose.Types.ObjectId(req.query.assigned_driver_id);
    orderMatch['orders.assigned_driver_id'] = isUnitManager
      ? { $in: unitManagerDriverIds.some((id) => String(id) === String(requestedDriverId)) ? [requestedDriverId] : [] }
      : requestedDriverId;
  } else if (isUnitManager) {
    orderMatch.$and = [{ $or: [
      { 'orders.assigned_driver_id': { $in: unitManagerDriverIds } },
      { uploaded_by: new mongoose.Types.ObjectId(req.authUser.id) },
    ] }];
  }
  const search = String(req.query.search ?? '').trim();
  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    orderMatch.$or = [
      { 'orders.external_order_id': { $regex: escapedSearch, $options: 'i' } },
      { 'orders.recipient_name': { $regex: escapedSearch, $options: 'i' } },
      { 'orders.recipient_phone': { $regex: escapedSearch, $options: 'i' } },
      { 'orders.unit_id': { $regex: escapedSearch, $options: 'i' } },
    ];
  }
  const summaryMatch = { ...orderMatch };
  delete summaryMatch['orders.order_status'];

  const [result] = await Order.aggregate([
    { $match: { status: 'APPROVED' } },
    { $unwind: '$orders' },
    { $match: orderMatch },
    { $sort: { [sortField]: direction, 'orders.external_order_id': 1 } },
    {
      $facet: {
        metadata: [{ $count: 'total' }],
        orders: [
          ...(hasPagination ? [{ $skip: (page - 1) * limit }, { $limit: limit }] : []),
          {
            $lookup: {
              from: Upload.collection.name,
              localField: 'orders._id',
              foreignField: 'order_id',
              pipeline: [
                { $match: { document_type: 'pickup_photo' } },
                { $project: { _id: 1, storage_path: 1, created_at: 1 } },
              ],
              as: 'pickup_photos',
            },
          },
          {
            $lookup: {
              from: Driver.collection.name,
              localField: 'orders.assigned_driver_id',
              foreignField: '_id',
              pipeline: [{ $project: { full_name: 1, mobile_number: 1, user_code: 1 } }],
              as: 'assigned_driver',
            },
          },
          {
            $project: {
              _id: '$orders._id',
              import_id: '$_id',
              external_order_id: '$orders.external_order_id',
              unit_id: '$orders.unit_id',
              recipient_name: '$orders.recipient_name',
              recipient_phone: '$orders.recipient_phone',
              pickup_location: '$orders.pickup_location',
              drop_location: '$orders.drop_location',
              pickup_pincode: '$orders.pickup_pincode',
              drop_pincode: '$orders.drop_pincode',
              pickup_latitude: '$orders.pickup_latitude',
              pickup_longitude: '$orders.pickup_longitude',
              drop_latitude: '$orders.drop_latitude',
              drop_longitude: '$orders.drop_longitude',
              assigned_driver_id: '$orders.assigned_driver_id',
              driver_name: { $ifNull: [{ $arrayElemAt: ['$assigned_driver.full_name', 0] }, null] },
              driver_phone: { $ifNull: [{ $arrayElemAt: ['$assigned_driver.mobile_number', 0] }, null] },
              items: '$orders.items',
              scheduled_window: '$orders.scheduled_window',
              status: '$orders.order_status',
              pickup_photos: {
                $map: {
                  input: '$pickup_photos',
                  as: 'photo',
                  in: { id: '$$photo._id', url: '$$photo.storage_path', uploaded_at: '$$photo.created_at' },
                },
              },
              source_file_name: '$source_file_name',
              uploaded_by: 1,
              uploaded_by_name: 1,
              approved_at: 1,
            },
          },
        ],
      },
    },
  ]);
  const total = result?.metadata?.[0]?.total ?? 0;
  const orders = result?.orders ?? [];
  const statusCounts = await Order.aggregate([
    { $match: { status: 'APPROVED' } },
    { $unwind: '$orders' },
    { $match: summaryMatch },
    { $group: { _id: { order_status: '$orders.order_status', tracking_status: '$orders.tracking_status' }, count: { $sum: 1 } } },
  ]);
  const countsByStatus = Object.fromEntries(statusCounts.map(({ _id, count }) => [`${String(_id?.order_status || '').toUpperCase()}:${String(_id?.tracking_status || '').toUpperCase()}`, count]));
  const assignedDriverIds = [...new Set(orders.map((order) => String(order.assigned_driver_id ?? '')).filter((id) => mongoose.Types.ObjectId.isValid(id)))];
  const assignedDrivers = assignedDriverIds.length
    ? await Driver.find({ _id: { $in: assignedDriverIds } })
      .select('_id full_name user_code mobile_number status kyc_status')
      .lean()
    : [];
  const driversById = new Map(assignedDrivers.map((driver) => [String(driver._id), driver]));
  const ordersWithDriver = orders.map((order) => {
    const driver = driversById.get(String(order.assigned_driver_id ?? ''));
    return {
      ...order,
      assigned_driver: driver ? {
        id: String(driver._id),
        full_name: driver.full_name,
        user_code: driver.user_code,
        mobile_number: driver.mobile_number,
        status: driver.status,
        kyc_status: driver.kyc_status,
      } : null,
      driver_name: driver?.full_name ?? order.driver_name ?? null,
      driver_phone: driver?.mobile_number ?? order.driver_phone ?? null,
    };
  });
  res.json({
    ...(hasPagination ? { page, limit, total } : {}),
    count: ordersWithDriver.length,
    summary: {
      total: statusCounts.reduce((sum, item) => sum + item.count, 0),
      active: statusCounts.filter(({ _id }) => !['PENDING', 'DRAFT'].includes(String(_id?.order_status || '').toUpperCase()) && !['COMPLETED', 'CANCELLED'].includes(String(_id?.tracking_status || '').toUpperCase())).reduce((sum, item) => sum + item.count, 0),
      completed: statusCounts.filter(({ _id }) => String(_id?.tracking_status || '').toUpperCase() === 'COMPLETED' || String(_id?.order_status || '').toUpperCase() === 'DELIVERED').reduce((sum, item) => sum + item.count, 0),
      pending: statusCounts.filter(({ _id }) => ['PENDING', 'DRAFT'].includes(String(_id?.order_status || '').toUpperCase())).reduce((sum, item) => sum + item.count, 0),
      by_status: countsByStatus,
    },
    orders: ordersWithDriver,
  });
});

export const getOrderImport = asyncHandler(async (req, res) => {
  const { importId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(importId)) throw new ApiError(400, 'importId must be a valid MongoDB id');
  const record = await Order.findById(importId).lean();
  if (!record || !canViewImport(record, req.authUser)) throw new ApiError(404, 'Order import not found');
  res.json({ import: importView(record) });
});

export const getOrderDetails = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, 'orderId must be a valid MongoDB id');
  const importRecord = await Order.findOne({ status: 'APPROVED', 'orders._id': orderId }).lean();
  if (!importRecord || !canViewImport(importRecord, req.authUser)) throw new ApiError(404, 'Order not found');
  const order = importRecord.orders.find((item) => String(item._id) === orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  const driver = order.assigned_driver_id
    ? await Driver.findById(order.assigned_driver_id).select('user_code full_name email mobile_number gender status kyc_status joined_at').lean()
    : null;
  const vehicle = driver ? await Vehicle.findOne({ driver_id: driver._id }).lean() : null;
  const driverPhoto = driver
    ? await Upload.findOne({ user_id: driver._id, document_type: 'profile_photo' }).select('storage_path').lean()
    : null;
  const [latestLocation, history] = await Promise.all([
    DriverLocation.findOne({ ride_id: order._id }).select('latitude longitude heading recorded_at').lean(),
    DriverLocationHistory.find({ ride_id: order._id }).sort({ recorded_at: -1 }).limit(500).select('latitude longitude recorded_at').lean(),
  ]);
  const trackingPath = history.reverse().map((point) => ({
    latitude: point.latitude,
    longitude: point.longitude,
    recorded_at: point.recorded_at,
  }));
  const lastPathPoint = trackingPath.at(-1) ?? null;
  res.json({
    order: {
      id: String(order._id),
      import_id: String(importRecord._id),
      external_order_id: order.external_order_id,
      unit_id: order.unit_id,
      items: order.items,
      pickup_location: order.pickup_location,
      drop_location: order.drop_location,
      pickup_latitude: order.pickup_latitude,
      pickup_longitude: order.pickup_longitude,
      pickup_pincode: order.pickup_pincode,
      drop_latitude: order.drop_latitude,
      drop_longitude: order.drop_longitude,
      drop_pincode: order.drop_pincode,
      scheduled_window: order.scheduled_window,
      status: order.order_status,
      tracking_status: order.tracking_status,
      source_file_name: importRecord.source_file_name,
      approved_at: importRecord.approved_at,
    },
    tracking: {
      status: order.tracking_status,
      location: latestLocation ? {
        latitude: latestLocation.latitude,
        longitude: latestLocation.longitude,
        heading: latestLocation.heading,
        recorded_at: latestLocation.recorded_at,
      } : lastPathPoint ? { ...lastPathPoint, heading: null } : null,
      path: trackingPath,
    },
    customer: {
      full_name: order.recipient_name,
      mobile_number: order.recipient_phone,
    },
    driver: driver ? {
      id: String(driver._id),
      user_code: driver.user_code,
      full_name: driver.full_name,
      email: driver.email,
      mobile_number: driver.mobile_number,
      gender: driver.gender,
      joined_at: driver.joined_at,
      status: driver.status,
      kyc_status: driver.kyc_status,
      profile_photo_url: driverPhoto?.storage_path ?? null,
    } : null,
    vehicle: vehicle ? {
      id: String(vehicle._id),
      vehicle_number: vehicle.vehicle_number,
      vehicle_type: vehicle.vehicle_type,
      rc_document_url: vehicle.rc_document_url,
      status: vehicle.status,
    } : null,
  });
});

export const listDriverOrders = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.authUser.id)) throw new ApiError(401, 'Invalid driver account');
  const driverId = new mongoose.Types.ObjectId(req.authUser.id);
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  const search = String(req.query.search ?? '').trim();
  const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const orderMatch = { 'orders.order_status': 'APPROVED', 'orders.assigned_driver_id': driverId };
  if (search) orderMatch.$or = [
    { 'orders.external_order_id': { $regex: escapedSearch, $options: 'i' } },
    { 'orders.recipient_name': { $regex: escapedSearch, $options: 'i' } },
    { 'orders.recipient_phone': { $regex: escapedSearch, $options: 'i' } },
    { 'orders.unit_id': { $regex: escapedSearch, $options: 'i' } },
  ];
  const sortFields = { approved_at: 'approved_at', external_order_id: 'external_order_id', unit_id: 'unit_id', recipient_name: 'recipient_name' };
  const sortField = sortFields[String(req.query.sortBy || 'approved_at')] || 'approved_at';
  const direction = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const pipeline = [
    { $match: { status: 'APPROVED', 'orders.assigned_driver_id': driverId } },
    { $unwind: '$orders' },
    { $match: orderMatch },
    {
      $project: {
        _id: '$orders._id',
        order_id: '$orders.external_order_id',
        import_id: '$_id',
        external_order_id: '$orders.external_order_id',
        unit_id: '$orders.unit_id',
        recipient_name: '$orders.recipient_name',
        recipient_phone: '$orders.recipient_phone',
        pickup_location: '$orders.pickup_location',
        drop_location: '$orders.drop_location',
        pickup_pincode: '$orders.pickup_pincode',
        drop_pincode: '$orders.drop_pincode',
        pickup_latitude: '$orders.pickup_latitude',
        pickup_longitude: '$orders.pickup_longitude',
        drop_latitude: '$orders.drop_latitude',
        drop_longitude: '$orders.drop_longitude',
        items: '$orders.items',
        scheduled_window: '$orders.scheduled_window',
        status: '$orders.order_status',
        tracking_status: '$orders.tracking_status',
        driver_response_status: { $ifNull: ['$orders.driver_response_status', 'ACCEPTED'] },
        tracking_started_at: '$orders.tracking_started_at',
        tracking_stopped_at: '$orders.tracking_stopped_at',
        approved_at: 1,
      },
    },
    { $sort: { [sortField]: direction, external_order_id: 1 } },
  ];
  if (hasPagination) pipeline.push({ $skip: (page - 1) * limit }, { $limit: limit });
  const orders = await Order.aggregate(pipeline);

  res.json({ ...(hasPagination ? { page, limit } : {}), count: orders.length, orders });
});

export const respondToAssignedDriverOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, 'orderId must be a valid order id');
  if (!mongoose.Types.ObjectId.isValid(req.authUser.id)) throw new ApiError(401, 'Invalid driver account');
  const response = String(req.body?.response ?? '').trim().toUpperCase();
  if (!['ACCEPTED', 'REJECTED'].includes(response)) throw new ApiError(400, 'response must be ACCEPTED or REJECTED');

  const driverId = new mongoose.Types.ObjectId(req.authUser.id);
  const record = await Order.findOne({
    status: 'APPROVED',
    orders: { $elemMatch: {
      _id: new mongoose.Types.ObjectId(orderId),
      assigned_driver_id: driverId,
      order_status: 'APPROVED',
      tracking_status: { $in: ['NOT_STARTED', null] },
      driver_response_status: { $in: ['PENDING', null] },
    } },
  });
  const order = record?.orders.id(orderId);
  if (!record || !order) throw new ApiError(409, 'This order is no longer awaiting your response');

  order.driver_response_status = response;
  if (response === 'REJECTED') order.assigned_driver_id = null;
  await record.save();
  res.json({ message: response === 'ACCEPTED' ? 'Order accepted successfully' : 'Order rejected successfully', order_id: orderId, response });
});

export const uploadOrderPickupPhotos = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, 'orderId must be a valid order id');
  const files = req.files ?? [];
  if (!files.length) throw new ApiError(400, 'Add at least one pickup photo using the pickup_photos field');
  if (!mongoose.Types.ObjectId.isValid(req.authUser.id)) throw new ApiError(401, 'Invalid driver account');

  const driverId = new mongoose.Types.ObjectId(req.authUser.id);
  const importRecord = await Order.findOne({
    status: 'APPROVED',
    orders: { $elemMatch: { _id: orderId, assigned_driver_id: driverId, order_status: 'APPROVED' } },
  });
  const order = importRecord?.orders.id(orderId);
  if (!order) throw new ApiError(404, 'Assigned order not found');

  for (const file of files) await validateUploadedFileSignature(file);

  const uploadedAssets = [];
  try {
    const records = await Promise.all(files.map(async (file) => {
      const asset = await uploadBufferToCloudinary(
        file.buffer,
        file.mimetype,
        `transforthub/orders/${orderId}/pickup`,
      );
      uploadedAssets.push({ public_id: asset.public_id, resource_type: asset.resource_type });
      return {
        user_id: driverId,
        order_import_id: importRecord._id,
        order_id: order._id,
        document_type: 'pickup_photo',
        file_name: file.originalname.replaceAll('\\', '/').split('/').pop().slice(0, 255),
        mime_type: file.mimetype,
        storage_path: asset.secure_url,
        cloudinary_public_id: asset.public_id,
        verification_status: 'PENDING',
      };
    }));
    const saved = await Upload.insertMany(records);
    res.status(201).json({
      message: 'Pickup photos uploaded successfully',
      order_id: String(order._id),
      photos: saved.map((photo) => ({ id: String(photo._id), url: photo.storage_path, uploaded_at: photo.created_at })),
    });
  } catch (error) {
    await deleteCloudinaryAssets(uploadedAssets);
    throw error;
  }
});

export const uploadOrderDestinationPhotos = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, 'orderId must be a valid order id');
  const files = req.files ?? [];
  if (!files.length) throw new ApiError(400, 'Add at least one destination photo using the destination_photos field');
  if (!mongoose.Types.ObjectId.isValid(req.authUser.id)) throw new ApiError(401, 'Invalid driver account');

  const driverId = new mongoose.Types.ObjectId(req.authUser.id);
  const importRecord = await Order.findOne({
    status: 'APPROVED',
    orders: { $elemMatch: { _id: orderId, assigned_driver_id: driverId, order_status: 'APPROVED' } },
  });
  const order = importRecord?.orders.id(orderId);
  if (!order) throw new ApiError(404, 'Assigned order not found');

  for (const file of files) await validateUploadedFileSignature(file);

  const uploadedAssets = [];
  try {
    const records = await Promise.all(files.map(async (file) => {
      const asset = await uploadBufferToCloudinary(
        file.buffer,
        file.mimetype,
        `transforthub/orders/${orderId}/destination`,
      );
      uploadedAssets.push({ public_id: asset.public_id, resource_type: asset.resource_type });
      return {
        user_id: driverId,
        order_import_id: importRecord._id,
        order_id: order._id,
        document_type: 'destination_photo',
        file_name: file.originalname.replaceAll('\\', '/').split('/').pop().slice(0, 255),
        mime_type: file.mimetype,
        storage_path: asset.secure_url,
        cloudinary_public_id: asset.public_id,
        verification_status: 'PENDING',
      };
    }));
    const saved = await Upload.insertMany(records);
    res.status(201).json({
      message: 'Destination photos uploaded successfully',
      order_id: String(order._id),
      photos: saved.map((photo) => ({ id: String(photo._id), url: photo.storage_path, uploaded_at: photo.created_at })),
    });
  } catch (error) {
    await deleteCloudinaryAssets(uploadedAssets);
    throw error;
  }
});

export const completeAssignedDriverOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, 'orderId must be a valid order id');
  if (!mongoose.Types.ObjectId.isValid(req.authUser.id)) throw new ApiError(401, 'Invalid driver account');

  const driverId = new mongoose.Types.ObjectId(req.authUser.id);
  const importRecord = await Order.findOne({
    status: 'APPROVED',
    orders: { $elemMatch: { _id: orderId, assigned_driver_id: driverId, order_status: 'APPROVED' } },
  });
  const order = importRecord?.orders.id(orderId);
  if (!order) throw new ApiError(404, 'Assigned order not found');
  if (order.tracking_status === 'CANCELLED') throw new ApiError(409, 'Cancelled deliveries cannot be completed');

  const hasDestinationPhoto = await Upload.exists({ order_id: order._id, user_id: driverId, document_type: 'destination_photo' });
  if (!hasDestinationPhoto) throw new ApiError(409, 'Upload destination photos before completing this delivery');

  if (order.tracking_status !== 'COMPLETED') {
    order.tracking_status = 'COMPLETED';
    order.tracking_stopped_at = new Date();
    await importRecord.save();
  }
  res.json({ message: 'Delivery completed successfully', order_id: String(order._id), tracking_status: order.tracking_status });
});
