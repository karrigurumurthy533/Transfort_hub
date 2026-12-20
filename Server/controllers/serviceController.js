import { randomBytes } from 'node:crypto';
import { Service } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function requiredField(value, field, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new ApiError(400, `${field} is required and must be at most ${maxLength} characters`);
  }
  return value.trim();
}

function serviceView(service) {
  return {
    service_code: service.service_code,
    service_name: service.service_name,
    location: service.location,
    status: service.status,
    city: service.city,
    state: service.state,
    country: service.country,
    pincode: service.pincode,
  };
}

export const listServices = asyncHandler(async (req, res) => {
  const filter = {};
  const search = String(req.query.search ?? '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = ['service_code', 'service_name', 'location', 'city', 'state', 'country', 'pincode']
      .map((field) => ({ [field]: { $regex: escaped, $options: 'i' } }));
  }
  const sortFields = { created_at: 'created_at', service_code: 'service_code', service_name: 'service_name', location: 'location', status: 'status', city: 'city' };
  const sortField = sortFields[String(req.query.sortBy || 'created_at')] || 'created_at';
  const direction = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  let servicesQuery = Service.find(filter).sort({ [sortField]: direction, _id: direction });
  if (hasPagination) servicesQuery = servicesQuery.skip((page - 1) * limit).limit(limit);
  const services = await servicesQuery.lean();
  res.json({ services: services.map(serviceView) });
});

export const createService = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const status = requiredField(body.status, 'status', 16);
  if (!['Active', 'Inactive'].includes(status)) {
    throw new ApiError(400, 'status must be Active or Inactive');
  }

  const service = await Service.create({
    service_code: `SER-${randomBytes(4).toString('hex').toUpperCase()}`,
    service_name: requiredField(body.service_name, 'service_name', 160),
    location: requiredField(body.location, 'location', 200),
    status,
    city: requiredField(body.city, 'city', 120),
    state: requiredField(body.state, 'state', 120),
    country: requiredField(body.country, 'country', 120),
    pincode: requiredField(body.pincode, 'pincode', 16),
  });

  res.status(201).json({ service: serviceView(service) });
});
