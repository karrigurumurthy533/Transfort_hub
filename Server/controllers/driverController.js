import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { Attendance, Leave, Session, Upload, User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  cleanupUploadedFiles,
  getUploadedFile,
  getUploadedFiles,
  saveDriverDocumentsToCloudinary,
  validateUploadedFileSignature,
} from '../utils/upload.js';

const otpRequests = new Map();
const DRIVER_OTP_TTL_MS = 5 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requiredString(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ApiError(400, `${field} is required`);
  }
  return value.trim();
}

function isIsoDate(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
  );
}

function currentIndiaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function normalizeMobileNumber(value) {
  const display = requiredString(value, 'mobile_number');
  const digits = display.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    throw new ApiError(400, 'mobile_number must contain 7 to 15 digits');
  }
  return { display, digits };
}

function driverUserView(user) {
  return {
    id: String(user._id),
    user_code: user.user_code,
    full_name: user.full_name,
    email: user.email,
    gender: user.gender ?? null,
    role: user.role,
    mobile_number: user.mobile_number ?? null,
    full_address: user.full_address ?? null,
    date_of_birth: user.date_of_birth ?? null,
    status: user.status,
    joined_at: user.joined_at,
  };
}

function attendanceView(record) {
  // 09:15 AM IST (UTC+05:30) corresponds to 03:45:00 UTC on attendance_date
  const graceCutoffMs = new Date(`${record.attendance_date}T03:45:00.000Z`).getTime();
  const checkInMs = new Date(record.check_in_at).getTime();
  const isLate = checkInMs > graceCutoffMs;
  const lateMinutesTotal = isLate ? Math.floor((checkInMs - graceCutoffMs) / 60000) : 0;

  return {
    id: String(record._id),
    attendance_date: record.attendance_date,
    check_in_at: record.check_in_at,
    punctuality_status: isLate ? 'late' : 'on_time',
    hours_late: Math.floor(lateMinutesTotal / 60),
    minutes_late: lateMinutesTotal % 60,
    check_out_at: record.check_out_at ?? null,
    duration_seconds: record.duration_seconds ?? null,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}

function leaveView(leave, driver) {
  return {
    id: String(leave._id),
    driver_id: String(leave.driver_id),
    start_date: leave.start_date,
    end_date: leave.end_date,
    reason: leave.reason,
    status: leave.status,
    reviewed_by: leave.reviewed_by ? String(leave.reviewed_by) : null,
    reviewed_at: leave.reviewed_at ?? null,
    reviewer_note: leave.reviewer_note ?? null,
    created_at: leave.created_at,
    updated_at: leave.updated_at,
    ...(driver ? { driver_name: driver.full_name, driver_code: driver.user_code } : {}),
  };
}

export const registerDriver = asyncHandler(async (req, res) => {
  const files = getUploadedFiles(req);
  let createdUserId = null;

  try {
    const body = req.body || {};
    const fullName = requiredString(body.full_name, 'full_name');
    const email = requiredString(body.email, 'email').toLowerCase();
    const mobileNumber = requiredString(body.mobile_number, 'mobile_number');
    const gender = requiredString(body.gender, 'gender').toLowerCase();
    const dateOfBirth = requiredString(body.date_of_birth, 'date_of_birth');
    const fullAddress = requiredString(body.full_address, 'full_address');

    if (fullName.length > 160) {
      throw new ApiError(400, 'full_name must be at most 160 characters');
    }
    if (email.length > 254 || !EMAIL_REGEX.test(email)) {
      throw new ApiError(400, 'email must be a valid email address');
    }
    if (!['male', 'female', 'other'].includes(gender)) {
      throw new ApiError(400, 'gender must be male, female, or other');
    }
    if (!isIsoDate(dateOfBirth)) {
      throw new ApiError(400, 'date_of_birth must be a valid date in YYYY-MM-DD format');
    }
    if (fullAddress.length > 2000 || mobileNumber.length > 32) {
      throw new ApiError(400, 'mobile_number or full_address is too long');
    }

    const photo = getUploadedFile(req, 'profile_photo');
    const aadhaar = getUploadedFile(req, 'aadhaar');
    const pan = getUploadedFile(req, 'pan');
    const vehicleRc = getUploadedFile(req, 'vehicle_rc');

    if (photo.mimetype === 'application/pdf') {
      throw new ApiError(400, 'profile_photo must be a JPG or PNG image');
    }
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > 20 * 1024 * 1024) {
      throw new ApiError(413, 'Total upload size must be 20 MB or smaller');
    }
    await Promise.all(files.map(validateUploadedFileSignature));

    const userCode = `DRV-${randomBytes(5).toString('hex').toUpperCase()}`;
    const user = await User.create({
      user_code: userCode,
      full_name: fullName,
      email,
      gender,
      role: 'driver',
      mobile_number: mobileNumber,
      full_address: fullAddress,
      date_of_birth: dateOfBirth,
      status: 'active',
    });
    createdUserId = user._id;

    const documents = [
      { file: photo, document_type: 'profile_photo' },
      { file: aadhaar, document_type: 'aadhaar' },
      { file: pan, document_type: 'pan' },
      { file: vehicleRc, document_type: 'vehicle_rc' },
    ];

    await saveDriverDocumentsToCloudinary(user._id, documents);

    res.status(201).json({
      message: 'Driver registered successfully.',
      documents_status: 'complete',
      user: {
        user_code: user.user_code,
        full_name: user.full_name,
        email: user.email,
        role: 'driver',
      },
    });
  } catch (error) {
    if (createdUserId) {
      await User.deleteOne({ _id: createdUserId }).catch(() => undefined);
    }
    await cleanupUploadedFiles(files);
    if (error?.code === 11000) {
      throw new ApiError(409, 'Email is already registered');
    }
    throw error;
  }
});

export const getDriverDocumentUploadStatus = asyncHandler(async (req, res) => {
  const uploadedCount = await Upload.countDocuments({ user_id: req.authUser.id });

  res.json({
    status: uploadedCount >= 4 ? 'complete' : 'incomplete',
    uploaded_documents: uploadedCount,
    total_documents: 4,
  });
});

export const sendDriverLoginOtp = asyncHandler(async (req, res) => {
  if (env.nodeEnv !== 'development') {
    throw new ApiError(503, 'SMS OTP delivery is not configured');
  }

  const { digits } = normalizeMobileNumber(req.body?.mobile_number);
  const drivers = await User.find({ role: 'driver', status: 'active' }).lean();
  const matches = drivers.filter((u) => (u.mobile_number || '').replace(/\D/g, '') === digits);

  if (!matches.length) {
    throw new ApiError(404, 'No active driver account found for this mobile number');
  }
  if (matches.length > 1) {
    throw new ApiError(409, 'This mobile number is linked to more than one driver account');
  }

  otpRequests.set(digits, Date.now() + DRIVER_OTP_TTL_MS);
  res.json({
    message: 'Enter the one-time code sent to your mobile number.',
    expires_in_seconds: DRIVER_OTP_TTL_MS / 1000,
    preview_otp: '111111',
    delivery: 'development_preview_only',
  });
});

export const verifyDriverOtp = asyncHandler(async (req, res) => {
  if (env.nodeEnv !== 'development') {
    throw new ApiError(503, 'SMS OTP verification is not configured');
  }

  const { digits } = normalizeMobileNumber(req.body?.mobile_number);
  const otp = requiredString(req.body?.otp, 'otp');
  const otpExpiresAt = otpRequests.get(digits);

  if (!otpExpiresAt || Date.now() > otpExpiresAt || !/^\d{6}$/.test(otp) || otp !== '111111') {
    if (otpExpiresAt && Date.now() > otpExpiresAt) {
      otpRequests.delete(digits);
    }
    throw new ApiError(401, 'Invalid or expired one-time code');
  }

  const drivers = await User.find({ role: 'driver', status: 'active' });
  const matches = drivers.filter((u) => (u.mobile_number || '').replace(/\D/g, '') === digits);

  if (matches.length !== 1) {
    throw new ApiError(401, 'Invalid mobile number or one-time code');
  }

  const user = matches[0];
  otpRequests.delete(digits);

  if (!env.jwtSecret) {
    throw new ApiError(500, 'JWT_SECRET is not configured');
  }

  const token = jwt.sign({ role: 'driver' }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: String(user._id),
    issuer: 'transforthub-api',
    audience: 'transforthub-client',
    expiresIn: '7d',
  });
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await Session.create({
    user_id: user._id,
    role: 'driver',
    token_hash: createHash('sha256').update(token).digest('hex'),
    expires_at: expiresAt,
  });

  res.json({
    message: 'Signed in successfully',
    token_type: 'Bearer',
    access_token: token,
    expires_at: expiresAt.toISOString(),
    user: driverUserView(user),
  });
});

export const updateDriverProfile = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const files = getUploadedFiles(req);
  const updates = {};

  if (body.full_name !== undefined) {
    const fullName = requiredString(body.full_name, 'full_name');
    if (fullName.length > 160) {
      throw new ApiError(400, 'full_name must be at most 160 characters');
    }
    updates.full_name = fullName;
  }

  if (body.email !== undefined) {
    const email = requiredString(body.email, 'email').toLowerCase();
    if (email.length > 254 || !EMAIL_REGEX.test(email)) {
      throw new ApiError(400, 'email must be a valid email address');
    }
    updates.email = email;
  }

  if (body.mobile_number !== undefined) {
    const mobileNumber = requiredString(body.mobile_number, 'mobile_number');
    const digitCount = mobileNumber.replace(/\D/g, '').length;
    if (digitCount < 7 || digitCount > 15 || mobileNumber.length > 32) {
      throw new ApiError(400, 'mobile_number must contain 7 to 15 digits');
    }
    updates.mobile_number = mobileNumber;
  }

  if (body.gender !== undefined) {
    const gender = requiredString(body.gender, 'gender').toLowerCase();
    if (!['male', 'female', 'other'].includes(gender)) {
      throw new ApiError(400, 'gender must be male, female, or other');
    }
    updates.gender = gender;
  }

  if (body.date_of_birth !== undefined) {
    const dateOfBirth = requiredString(body.date_of_birth, 'date_of_birth');
    if (!isIsoDate(dateOfBirth)) {
      throw new ApiError(400, 'date_of_birth must be a valid date in YYYY-MM-DD format');
    }
    updates.date_of_birth = dateOfBirth;
  }

  if (body.full_address !== undefined) {
    const fullAddress = requiredString(body.full_address, 'full_address');
    if (fullAddress.length > 2000) {
      throw new ApiError(400, 'full_address must be at most 2000 characters');
    }
    updates.full_address = fullAddress;
  }

  if (!Object.keys(updates).length && !files.length) {
    throw new ApiError(400, 'Send at least one profile field or replacement file');
  }

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  if (totalBytes > 20 * 1024 * 1024) {
    throw new ApiError(413, 'Total upload size must be 20 MB or smaller');
  }
  await Promise.all(files.map(validateUploadedFileSignature));

  try {
    const user = await User.findOneAndUpdate(
      { _id: req.authUser.id, role: 'driver' },
      { $set: updates },
      { returnDocument: 'after', runValidators: true },
    );

    if (!user) {
      throw new ApiError(404, 'Driver account not found');
    }

    if (files.length) {
      await saveDriverDocumentsToCloudinary(
        user._id,
        files.map((file) => ({ document_type: file.fieldname, file })),
      );
    }

    res.json({
      message: files.length
        ? 'Driver profile and documents updated successfully'
        : 'Driver profile updated successfully',
      ...(files.length ? { documents_status: 'complete' } : {}),
      user: driverUserView(user),
    });
  } catch (error) {
    await cleanupUploadedFiles(files);
    if (error?.code === 11000) {
      throw new ApiError(409, 'Email is already in use');
    }
    throw error;
  }
});

export const checkInDriver = asyncHandler(async (req, res) => {
  const today = currentIndiaDate();

  try {
    const attendance = await Attendance.create({
      driver_id: req.authUser.id,
      attendance_date: today,
    });
    res.status(201).json({
      message: 'Checked in successfully',
      attendance: attendanceView(attendance),
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(
        409,
        'Attendance is already recorded for today. Use check-out to end the shift.',
      );
    }
    throw error;
  }
});

export const checkOutDriver = asyncHandler(async (req, res) => {
  const attendance = await Attendance.findOne({
    driver_id: req.authUser.id,
    attendance_date: currentIndiaDate(),
  });

  if (!attendance) {
    throw new ApiError(409, 'Check in before checking out.');
  }
  if (attendance.check_out_at) {
    throw new ApiError(409, 'You have already checked out for today.');
  }

  attendance.check_out_at = new Date();
  attendance.duration_seconds = Math.max(
    0,
    Math.floor((attendance.check_out_at.getTime() - attendance.check_in_at.getTime()) / 1000),
  );
  await attendance.save();

  res.json({
    message: 'Checked out successfully',
    attendance: attendanceView(attendance),
  });
});

export const getDriverAttendanceHistory = asyncHandler(async (req, res) => {
  const { from, to } = req.query;

  if ((from !== undefined && !isIsoDate(from)) || (to !== undefined && !isIsoDate(to))) {
    throw new ApiError(400, 'from and to must be valid dates in YYYY-MM-DD format');
  }
  if (isIsoDate(from) && isIsoDate(to) && from > to) {
    throw new ApiError(400, 'from must be on or before to');
  }

  const filter = { driver_id: req.authUser.id };
  if (isIsoDate(from) || isIsoDate(to)) {
    filter.attendance_date = {
      ...(isIsoDate(from) ? { $gte: from } : {}),
      ...(isIsoDate(to) ? { $lte: to } : {}),
    };
  }

  const records = await Attendance.find(filter).sort({ attendance_date: -1 }).limit(366).lean();
  res.json({ attendance: records.map(attendanceView) });
});

export const applyForDriverLeave = asyncHandler(async (req, res) => {
  const { start_date: startDate, end_date: endDate, reason: rawReason } = req.body || {};

  if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
    throw new ApiError(400, 'start_date and end_date are required in YYYY-MM-DD format');
  }
  if (endDate < startDate) {
    throw new ApiError(400, 'end_date must be on or after start_date');
  }
  if (typeof rawReason !== 'string' || !rawReason.trim()) {
    throw new ApiError(400, 'reason is required');
  }
  const reason = rawReason.trim();
  if (reason.length > 2000) {
    throw new ApiError(400, 'reason must be at most 2000 characters');
  }

  const overlap = await Leave.exists({
    driver_id: req.authUser.id,
    status: { $in: ['pending', 'approved'] },
    start_date: { $lte: endDate },
    end_date: { $gte: startDate },
  });

  if (overlap) {
    throw new ApiError(409, 'A pending or approved leave already overlaps these dates');
  }

  const leave = await Leave.create({
    driver_id: req.authUser.id,
    start_date: startDate,
    end_date: endDate,
    reason,
  });

  res.status(201).json({
    message: 'Leave request submitted and is pending review',
    leave: leaveView(leave),
  });
});

export const listDriverLeaves = asyncHandler(async (req, res) => {
  const status = req.query.status;
  if (status !== undefined && !['pending', 'approved', 'rejected'].includes(String(status))) {
    throw new ApiError(400, 'status must be pending, approved, or rejected');
  }

  const filter = {};
  if (status) filter.status = status;
  if (req.authUser.role === 'driver') {
    filter.driver_id = req.authUser.id;
  }

  const leaves = await Leave.find(filter).sort({ start_date: -1, created_at: -1 }).limit(200).lean();
  const driverIds = [...new Set(leaves.map((item) => String(item.driver_id)))];
  const drivers = await User.find({ _id: { $in: driverIds } })
    .select('full_name user_code')
    .lean();
  const driverById = new Map(drivers.map((item) => [String(item._id), item]));

  res.json({
    leaves: leaves.map((item) => leaveView(item, driverById.get(String(item.driver_id)))),
  });
});

export const reviewDriverLeave = asyncHandler(async (req, res) => {
  const { leaveId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(leaveId)) {
    throw new ApiError(400, 'leaveId must be a valid MongoDB id');
  }

  const { status, reviewer_note: reviewerNote } = req.body || {};
  if (status !== 'approved' && status !== 'rejected') {
    throw new ApiError(400, 'status must be approved or rejected');
  }
  if (reviewerNote != null && (typeof reviewerNote !== 'string' || reviewerNote.length > 2000)) {
    throw new ApiError(400, 'reviewer_note must be a string up to 2000 characters');
  }

  const leave = await Leave.findOneAndUpdate(
    { _id: leaveId, status: 'pending' },
    {
      $set: {
        status,
        reviewed_by: req.authUser.id,
        reviewed_at: new Date(),
        reviewer_note: typeof reviewerNote === 'string' ? reviewerNote.trim() || null : null,
      },
    },
    { returnDocument: 'after' },
  );

  if (!leave) {
    throw new ApiError(404, 'Pending leave request not found');
  }

  res.json({
    message: `Leave request ${status}`,
    leave: leaveView(leave),
  });
});
