import { randomBytes } from 'node:crypto';
import type { RequestHandler } from 'express';
import { pool } from '../config/db';
import ApiError from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

type ServiceRow = {
  service_code: string;
  service_name: string;
  location: string;
  status: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
};

function requiredString(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new ApiError(400, `${field} is required and must be at most ${maxLength} characters`);
  }
  return value.trim();
}

export const listServices: RequestHandler = asyncHandler(async (_req, res) => {
  const result = await pool.query<ServiceRow>(
    `SELECT service_code, service_name, location, status, city, state, country, pincode
     FROM services ORDER BY created_at DESC, id DESC`,
  );
  res.json({ services: result.rows });
});

export const createService: RequestHandler = asyncHandler(async (req, res) => {
  const serviceName = requiredString(req.body?.service_name, 'service_name', 160);
  const location = requiredString(req.body?.location, 'location', 200);
  const status = requiredString(req.body?.status, 'status', 16);
  if (!['Active', 'Inactive'].includes(status)) throw new ApiError(400, 'status must be Active or Inactive');
  const city = requiredString(req.body?.city, 'city', 120);
  const state = requiredString(req.body?.state, 'state', 120);
  const country = requiredString(req.body?.country, 'country', 120);
  const pincode = requiredString(req.body?.pincode, 'pincode', 16);
  const serviceCode = `SER-${randomBytes(4).toString('hex').toUpperCase()}`;
  const result = await pool.query<ServiceRow>(
    `INSERT INTO services (service_code, service_name, location, status, city, state, country, pincode)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING service_code, service_name, location, status, city, state, country, pincode`,
    [serviceCode, serviceName, location, status, city, state, country, pincode],
  );
  res.status(201).json({ service: result.rows[0] });
});
