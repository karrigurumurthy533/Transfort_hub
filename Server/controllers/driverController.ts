import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import env from '../config/env';
import { pool } from '../config/db';
import ApiError from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  cleanupUploadedFiles,
  getUploadedFile,
  getUploadedFiles,
  validateUploadedFileSignature,
} from '../utils/upload';

const driverOtpRequests = new Map<string, number>();
const DRIVER_OTP_TTL_MS = 5 * 60 * 1000;

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new ApiError(400, `${field} is required`);
  return value.trim();
}

export const registerDriver: RequestHandler = asyncHandler(async (req, res) => {
  const files = getUploadedFiles(req);
  try {
    const body = req.body as Record<string, unknown>;
    const fullName = requiredString(body.full_name, 'full_name');
    const email = requiredString(body.email, 'email').toLowerCase();
    const mobileNumber = requiredString(body.mobile_number, 'mobile_number');
    const gender = requiredString(body.gender, 'gender').toLowerCase();
    const dateOfBirth = requiredString(body.date_of_birth, 'date_of_birth');
    const fullAddress = requiredString(body.full_address, 'full_address');

    if (fullName.length > 160) throw new ApiError(400, 'full_name must be at most 160 characters');
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'email must be a valid email address');
    if (!['male', 'female', 'other'].includes(gender)) throw new ApiError(400, 'gender must be male, female, or other');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(Date.parse(`${dateOfBirth}T00:00:00Z`)) || new Date(`${dateOfBirth}T00:00:00Z`).toISOString().slice(0, 10) !== dateOfBirth) {
      throw new ApiError(400, 'date_of_birth must be a valid date in YYYY-MM-DD format');
    }
    if (fullAddress.length > 2000 || mobileNumber.length > 32) throw new ApiError(400, 'mobile_number or full_address is too long');

    const photo = getUploadedFile(req, 'profile_photo');
    const aadhaar = getUploadedFile(req, 'aadhaar');
    const pan = getUploadedFile(req, 'pan');
    const vehicleRc = getUploadedFile(req, 'vehicle_rc');
    if (photo.mimetype === 'application/pdf') throw new ApiError(400, 'profile_photo must be a JPG or PNG image');
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > 20 * 1024 * 1024) throw new ApiError(413, 'Total upload size must be 20 MB or smaller');
    await Promise.all(files.map(validateUploadedFileSignature));

    const queuedRecords = [
      { document_type: 'profile_photo', file: photo },
      { document_type: 'aadhaar', file: aadhaar },
      { document_type: 'pan', file: pan },
      { document_type: 'vehicle_rc', file: vehicleRc },
    ];
    const userCode = `DRV-${randomBytes(5).toString('hex').toUpperCase()}`;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const userResult = await client.query<{ id: string }>(
        `INSERT INTO users (user_code, full_name, email, gender, role, mobile_number, full_address, date_of_birth, status)
         VALUES ($1, $2, $3, $4, 'driver', $5, $6, $7::date, 'active')
         RETURNING id`,
        [userCode, fullName, email, gender, mobileNumber, fullAddress, dateOfBirth],
      );
      const insertValues: unknown[] = [];
      const rows = queuedRecords.map((upload, index) => {
        const offset = index * 5;
        insertValues.push(
          userResult.rows[0].id,
          upload.document_type,
          path.basename(upload.file.originalname.replaceAll('\\', '/')),
          upload.file.mimetype,
          upload.file.buffer,
        );
        return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5})`;
      });
      await client.query(
        `INSERT INTO driver_upload_jobs (user_id, document_type, file_name, mime_type, file_data) VALUES ${rows.join(', ')}`,
        insertValues,
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    res.status(201).json({
      message: 'Driver registered. Documents are being saved to Cloudinary.',
      documents_status: 'processing',
      user: { user_code: userCode, full_name: fullName, email, role: 'driver' },
    });
  } catch (error) {
    await cleanupUploadedFiles(files);
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') throw new ApiError(409, 'Email is already registered');
    throw error;
  }
});

export const getDriverDocumentUploadStatus: RequestHandler = asyncHandler(async (req, res) => {
  const result = await pool.query<{ pending_count: number; uploaded_count: number }>(
    `SELECT
       (SELECT COUNT(*)::integer FROM driver_upload_jobs WHERE user_id = $1) AS pending_count,
       (SELECT COUNT(*)::integer FROM uploads WHERE user_id = $1) AS uploaded_count`,
    [req.authUser!.id],
  );
  const { pending_count: pendingCount, uploaded_count: uploadedCount } = result.rows[0];
  res.json({
    status: pendingCount > 0 ? 'processing' : uploadedCount === 4 ? 'complete' : 'incomplete',
    uploaded_documents: uploadedCount,
    total_documents: 4,
  });
});

function normalizeMobileNumber(value: unknown): { display: string; digits: string } {
  const display = requiredString(value, 'mobile_number');
  const digits = display.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) throw new ApiError(400, 'mobile_number must contain 7 to 15 digits');
  return { display, digits };
}

export const sendDriverLoginOtp: RequestHandler = asyncHandler(async (req, res) => {
  if (env.nodeEnv !== 'development') throw new ApiError(503, 'SMS OTP delivery is not configured');
  const { digits } = normalizeMobileNumber((req.body as Record<string, unknown>).mobile_number);
  const result = await pool.query<{ id: string }>(
    `SELECT id FROM users
     WHERE role = 'driver' AND status = 'active'
       AND regexp_replace(mobile_number, '[^0-9]', '', 'g') = $1
     LIMIT 2`,
    [digits],
  );
  if (!result.rowCount) throw new ApiError(404, 'No active driver account found for this mobile number');
  if (result.rowCount > 1) throw new ApiError(409, 'This mobile number is linked to more than one driver account');
  driverOtpRequests.set(digits, Date.now() + DRIVER_OTP_TTL_MS);
  res.json({
    message: 'Enter the one-time code sent to your mobile number.',
    expires_in_seconds: DRIVER_OTP_TTL_MS / 1000,
    preview_otp: '111111',
    delivery: 'development_preview_only',
  });
});

export const verifyDriverOtp: RequestHandler = asyncHandler(async (req, res) => {
  if (env.nodeEnv !== 'development') throw new ApiError(503, 'SMS OTP verification is not configured');
  const body = req.body as Record<string, unknown>;
  const { digits } = normalizeMobileNumber(body.mobile_number);
  const otp = requiredString(body.otp, 'otp');
  const otpExpiresAt = driverOtpRequests.get(digits);
  if (!otpExpiresAt || Date.now() > otpExpiresAt || !/^\d{6}$/.test(otp) || otp !== '111111') {
    if (otpExpiresAt && Date.now() > otpExpiresAt) driverOtpRequests.delete(digits);
    throw new ApiError(401, 'Invalid or expired one-time code');
  }

  const result = await pool.query<{
    id: string;
    user_code: string;
    full_name: string;
    email: string;
    gender: string | null;
    role: 'driver';
    mobile_number: string | null;
    full_address: string | null;
    status: string;
    joined_at: Date;
  }>(
    `SELECT id, user_code, full_name, email, gender, role, mobile_number, full_address, status, joined_at
     FROM users
     WHERE role = 'driver' AND status = 'active'
       AND regexp_replace(mobile_number, '[^0-9]', '', 'g') = $1
     LIMIT 2`,
    [digits],
  );
  const user = result.rows[0];
  if (!user || result.rowCount !== 1) throw new ApiError(401, 'Invalid mobile number or one-time code');
  driverOtpRequests.delete(digits);
  if (!env.jwtSecret) throw new ApiError(500, 'JWT_SECRET is not configured');

  const token = jwt.sign({ role: user.role }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: user.id,
    issuer: 'transforthub-api',
    audience: 'transforthub-client',
    expiresIn: '7d',
  });
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await pool.query(
    'INSERT INTO user_sessions (user_id, role, token_hash, expires_at) VALUES ($1, $2, $3, $4)',
    [user.id, user.role, tokenHash, expiresAt],
  );
  res.json({
    message: 'Signed in successfully',
    token_type: 'Bearer',
    access_token: token,
    expires_at: expiresAt.toISOString(),
    user: {
      id: user.id,
      user_code: user.user_code,
      full_name: user.full_name,
      email: user.email,
      gender: user.gender,
      role: user.role,
      mobile_number: user.mobile_number,
      full_address: user.full_address,
      status: user.status,
      joined_at: user.joined_at,
    },
  });
});

export const updateDriverProfile: RequestHandler = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const files = getUploadedFiles(req);
  const userId = req.authUser!.id;
  let dbCommitted = false;
  try {
    const updates: Array<{ column: string; value: unknown }> = [];
    if (body.full_name !== undefined) {
      const fullName = requiredString(body.full_name, 'full_name');
      if (fullName.length > 160) throw new ApiError(400, 'full_name must be at most 160 characters');
      updates.push({ column: 'full_name', value: fullName });
    }
    if (body.email !== undefined) {
      const email = requiredString(body.email, 'email').toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'email must be a valid email address');
      updates.push({ column: 'email', value: email });
    }
    if (body.mobile_number !== undefined) {
      const mobileNumber = requiredString(body.mobile_number, 'mobile_number');
      const digitCount = mobileNumber.replace(/\D/g, '').length;
      if (digitCount < 7 || digitCount > 15 || mobileNumber.length > 32) throw new ApiError(400, 'mobile_number must contain 7 to 15 digits');
      updates.push({ column: 'mobile_number', value: mobileNumber });
    }
    if (body.gender !== undefined) {
      const gender = requiredString(body.gender, 'gender').toLowerCase();
      if (!['male', 'female', 'other'].includes(gender)) throw new ApiError(400, 'gender must be male, female, or other');
      updates.push({ column: 'gender', value: gender });
    }
    if (body.date_of_birth !== undefined) {
      const dateOfBirth = requiredString(body.date_of_birth, 'date_of_birth');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(Date.parse(`${dateOfBirth}T00:00:00Z`)) || new Date(`${dateOfBirth}T00:00:00Z`).toISOString().slice(0, 10) !== dateOfBirth) {
        throw new ApiError(400, 'date_of_birth must be a valid date in YYYY-MM-DD format');
      }
      updates.push({ column: 'date_of_birth', value: dateOfBirth });
    }
    if (body.full_address !== undefined) {
      const fullAddress = requiredString(body.full_address, 'full_address');
      if (fullAddress.length > 2000) throw new ApiError(400, 'full_address must be at most 2000 characters');
      updates.push({ column: 'full_address', value: fullAddress });
    }
    if (!updates.length && !files.length) throw new ApiError(400, 'Send at least one profile field or replacement file');

    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > 20 * 1024 * 1024) throw new ApiError(413, 'Total upload size must be 20 MB or smaller');
    await Promise.all(files.map(validateUploadedFileSignature));

    const client = await pool.connect();
    let updatedUser;
    try {
      await client.query('BEGIN');
      const existingUser = await client.query('SELECT id FROM users WHERE id = $1 AND role = \'driver\' FOR UPDATE', [userId]);
      if (!existingUser.rowCount) throw new ApiError(404, 'Driver account not found');

      if (updates.length) {
        const values = updates.map((update) => update.value);
        const setClause = updates.map((update, index) => `${update.column} = $${index + 1}`).join(', ');
        values.push(userId);
        await client.query(
          `UPDATE users SET ${setClause}, updated_at = NOW() WHERE id = $${values.length} AND role = 'driver'`,
          values,
        );
      }

      if (files.length) {
        const insertValues: unknown[] = [];
        const insertRows = files.map((file, index) => {
          const offset = index * 5;
          insertValues.push(
            userId,
            file.fieldname,
            path.basename(file.originalname.replaceAll('\\', '/')),
            file.mimetype,
            file.buffer,
          );
          return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5})`;
        });
        await client.query(
          `INSERT INTO driver_upload_jobs (user_id, document_type, file_name, mime_type, file_data) VALUES ${insertRows.join(', ')}`,
          insertValues,
        );
      }
      const result = await client.query(
        `SELECT id, user_code, full_name, email, gender, role, mobile_number, full_address, date_of_birth, status, joined_at
         FROM users WHERE id = $1`,
        [userId],
      );
      updatedUser = result.rows[0];
      await client.query('COMMIT');
      dbCommitted = true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    res.json({
      message: files.length
        ? 'Driver profile updated. Replacement documents are being saved to Cloudinary.'
        : 'Driver profile updated successfully',
      ...(files.length ? { documents_status: 'processing' } : {}),
      user: updatedUser,
    });
  } catch (error) {
    if (!dbCommitted) await cleanupUploadedFiles(files);
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      throw new ApiError(409, 'Email is already in use');
    }
    throw error;
  }
});

const attendanceRecordColumns = `id, to_char(attendance_date, 'YYYY-MM-DD') AS attendance_date, check_in_at,
  CASE WHEN check_in_at <= ((attendance_date::timestamp + TIME '09:15') AT TIME ZONE 'Asia/Kolkata')
    THEN 'on_time' ELSE 'late' END AS punctuality_status,
  CASE WHEN check_in_at > ((attendance_date::timestamp + TIME '10:15') AT TIME ZONE 'Asia/Kolkata')
    THEN FLOOR(EXTRACT(EPOCH FROM (
      check_in_at - ((attendance_date::timestamp + TIME '09:15') AT TIME ZONE 'Asia/Kolkata')
    )) / 3600)::integer
    ELSE 0 END AS hours_late,
  CASE WHEN check_in_at > ((attendance_date::timestamp + TIME '10:15') AT TIME ZONE 'Asia/Kolkata')
    THEN FLOOR(EXTRACT(EPOCH FROM (
      check_in_at - ((attendance_date::timestamp + TIME '09:15') AT TIME ZONE 'Asia/Kolkata')
    )) / 60)::integer % 60
    WHEN check_in_at > ((attendance_date::timestamp + TIME '09:15') AT TIME ZONE 'Asia/Kolkata')
    THEN FLOOR(EXTRACT(EPOCH FROM (
      check_in_at - ((attendance_date::timestamp + TIME '09:15') AT TIME ZONE 'Asia/Kolkata')
    )) / 60)::integer
    ELSE 0 END AS minutes_late,
  check_out_at,
  duration_seconds, created_at, updated_at`;

export const checkInDriver: RequestHandler = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `INSERT INTO attendance (driver_id, attendance_date)
     VALUES ($1, (NOW() AT TIME ZONE 'Asia/Kolkata')::date)
     ON CONFLICT (driver_id, attendance_date) DO NOTHING
     RETURNING ${attendanceRecordColumns}`,
    [req.authUser!.id],
  );
  if (!result.rowCount) {
    throw new ApiError(409, 'Attendance is already recorded for today. Use check-out to end the shift.');
  }
  res.status(201).json({ message: 'Checked in successfully', attendance: result.rows[0] });
});

export const checkOutDriver: RequestHandler = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `UPDATE attendance
     SET check_out_at = NOW(),
         duration_seconds = GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (NOW() - check_in_at)))::integer),
         updated_at = NOW()
     WHERE driver_id = $1
       AND attendance_date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date
       AND check_out_at IS NULL
     RETURNING ${attendanceRecordColumns}`,
    [req.authUser!.id],
  );
  if (!result.rowCount) {
    const todayResult = await pool.query(
      `SELECT ${attendanceRecordColumns}
       FROM attendance
       WHERE driver_id = $1 AND attendance_date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date`,
      [req.authUser!.id],
    );
    if (!todayResult.rowCount) throw new ApiError(409, 'Check in before checking out.');
    throw new ApiError(409, 'You have already checked out for today.');
  }
  res.json({ message: 'Checked out successfully', attendance: result.rows[0] });
});

export const getDriverAttendanceHistory: RequestHandler = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const validDate = (value: unknown): value is string =>
    typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
    && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  if ((from !== undefined && !validDate(from)) || (to !== undefined && !validDate(to))) {
    throw new ApiError(400, 'from and to must be valid dates in YYYY-MM-DD format');
  }
  if (validDate(from) && validDate(to) && from > to) {
    throw new ApiError(400, 'from must be on or before to');
  }
  const result = await pool.query(
    `SELECT ${attendanceRecordColumns}
     FROM attendance
     WHERE driver_id = $1
       AND ($2::date IS NULL OR attendance_date >= $2::date)
       AND ($3::date IS NULL OR attendance_date <= $3::date)
     ORDER BY attendance_date DESC
     LIMIT 366`,
    [req.authUser!.id, validDate(from) ? from : null, validDate(to) ? to : null],
  );
  res.json({ attendance: result.rows });
});

const leaveRecordColumns = `id, driver_id,
  to_char(start_date, 'YYYY-MM-DD') AS start_date,
  to_char(end_date, 'YYYY-MM-DD') AS end_date,
  reason, status, reviewed_by, reviewed_at, reviewer_note, created_at, updated_at`;

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
    && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

export const applyForDriverLeave: RequestHandler = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const { start_date: startDate, end_date: endDate, reason: rawReason } = body;
  if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
    throw new ApiError(400, 'start_date and end_date are required in YYYY-MM-DD format');
  }
  if (endDate < startDate) throw new ApiError(400, 'end_date must be on or after start_date');
  if (typeof rawReason !== 'string' || !rawReason.trim()) throw new ApiError(400, 'reason is required');
  const reason = rawReason.trim();
  if (reason.length > 2000) throw new ApiError(400, 'reason must be at most 2000 characters');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM users WHERE id = $1 AND role = \'driver\' FOR UPDATE', [req.authUser!.id]);
    const overlap = await client.query(
      `SELECT id FROM leaves
       WHERE driver_id = $1 AND status IN ('pending', 'approved')
         AND start_date <= $3::date AND end_date >= $2::date
       LIMIT 1`,
      [req.authUser!.id, startDate, endDate],
    );
    if (overlap.rowCount) throw new ApiError(409, 'A pending or approved leave already overlaps these dates');

    const result = await client.query(
      `INSERT INTO leaves (driver_id, start_date, end_date, reason)
       VALUES ($1, $2::date, $3::date, $4)
       RETURNING ${leaveRecordColumns}`,
      [req.authUser!.id, startDate, endDate, reason],
    );
    await client.query('COMMIT');
    res.status(201).json({ message: 'Leave request submitted and is pending review', leave: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

export const listDriverLeaves: RequestHandler = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const validStatuses = ['pending', 'approved', 'rejected'] as const;
  if (status !== undefined && (typeof status !== 'string' || !validStatuses.includes(status as typeof validStatuses[number]))) {
    throw new ApiError(400, 'status must be pending, approved, or rejected');
  }
  const isDriver = req.authUser!.role === 'driver';
  const result = await pool.query(
    `SELECT l.id, l.driver_id,
            to_char(l.start_date, 'YYYY-MM-DD') AS start_date,
            to_char(l.end_date, 'YYYY-MM-DD') AS end_date,
            l.reason, l.status, l.reviewed_by, l.reviewed_at, l.reviewer_note,
            l.created_at, l.updated_at,
            u.full_name AS driver_name, u.user_code AS driver_code
     FROM leaves l
     JOIN users u ON u.id = l.driver_id
     WHERE ($1::varchar IS NULL OR l.status = $1)
       AND ($2::boolean = FALSE OR l.driver_id = $3)
     ORDER BY l.start_date DESC, l.created_at DESC
     LIMIT 200`,
    [status ?? null, isDriver, req.authUser!.id],
  );
  res.json({ leaves: result.rows });
});

export const reviewDriverLeave: RequestHandler = asyncHandler(async (req, res) => {
  const leaveId = req.params.leaveId;
  if (typeof leaveId !== 'string' || !/^\d+$/.test(leaveId) || BigInt(leaveId) < 1n) throw new ApiError(400, 'leaveId must be a positive integer');
  const body = req.body as Record<string, unknown>;
  const decision = body.status;
  if (decision !== 'approved' && decision !== 'rejected') {
    throw new ApiError(400, 'status must be approved or rejected');
  }
  const reviewerNote = body.reviewer_note === undefined ? null : body.reviewer_note;
  if (reviewerNote !== null && (typeof reviewerNote !== 'string' || reviewerNote.length > 2000)) {
    throw new ApiError(400, 'reviewer_note must be a string up to 2000 characters');
  }
  const result = await pool.query(
    `UPDATE leaves
     SET status = $1, reviewed_by = $2, reviewed_at = NOW(), reviewer_note = $3, updated_at = NOW()
     WHERE id = $4 AND status = 'pending'
     RETURNING ${leaveRecordColumns}`,
    [decision, req.authUser!.id, typeof reviewerNote === 'string' ? reviewerNote.trim() || null : null, leaveId],
  );
  if (!result.rowCount) throw new ApiError(404, 'Pending leave request not found');
  res.json({ message: `Leave request ${decision}`, leave: result.rows[0] });
});

