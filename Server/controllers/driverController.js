import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { Admin, Attendance, Bank, Driver, DriverRequest, Leave, Session, Upload, Vehicle } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';
import { logEvent } from '../utils/structuredLogger.js';
import {
  attendanceView,
  currentIndiaDate,
  buildDriverFilter,
  driverUserView,
  fetchBasicDriversList,
  fetchSingleDriverDetails,
  formatBankDetails,
  vehicleView,
} from '../utils/driverDetails.js';
import {
  cleanupUploadedFiles,
  deleteCloudinaryAssets,
  extractSignaturePayload,
  getUploadedFile,
  getUploadedFiles,
  saveDriverDocumentsToCloudinary,
  uploadBufferToCloudinary,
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

function normalizeMobileNumber(value) {
  const mobileNumber = requiredString(value, 'mobile_number');
  if (!/^[+()\d\s-]+$/.test(mobileNumber)) {
    throw new ApiError(400, 'mobile_number must contain only digits and phone separators');
  }

  const digits = mobileNumber.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    throw new ApiError(400, 'mobile_number must contain 7 to 15 digits');
  }

  return { digits };
}

function isIsoDate(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
  );
}

function parseTcAccept(value) {
  if (value === undefined || value === null || value === '') return false;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  throw new ApiError(400, 'tcaccept must be true or false');
}

function leaveView(leave, driver) {
  return {
    id: String(leave._id),
    ...(leave.driver_id ? { driver_id: String(leave.driver_id) } : {}),
    applicant_id: String(leave.applicant_id ?? leave.driver_id),
    applicant_role: leave.applicant_role ?? 'driver',
    applicant_name: driver?.full_name ?? null,
    start_date: leave.start_date,
    end_date: leave.end_date,
    leave_type: leave.leave_type ?? 'Other',
    reason: leave.reason,
    status: leave.status,
    reviewed_by: leave.reviewed_by ? String(leave.reviewed_by) : null,
    reviewed_at: leave.reviewed_at ?? null,
    reviewer_note: leave.reviewer_note ?? null,
    current_reviewer_role: leave.current_reviewer_role ?? null,
    review_history: (leave.review_history ?? []).map((step) => ({
      reviewer_id: String(step.reviewer_id),
      reviewer_role: step.reviewer_role,
      decision: step.decision,
      reviewer_note: step.reviewer_note ?? null,
      reviewed_at: step.reviewed_at,
    })),
    created_at: leave.created_at,
    updated_at: leave.updated_at,
    ...(driver ? { driver_name: driver.full_name, driver_code: driver.user_code } : {}),
  };
}

function parseBankDetails(body, { requireComplete = false } = {}) {
  let raw = body.bank_details;
  if (typeof raw === 'string') {
    if (!raw.trim()) {
      raw = undefined;
    } else {
      try {
        raw = JSON.parse(raw);
      } catch {
        throw new ApiError(400, 'bank_details must be a valid JSON object');
      }
    }
  }
  if (raw !== undefined && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new ApiError(400, 'bank_details must be an object');
  }

    const branchValue = body.branch_name !== undefined
      ? body.branch_name
      : body.bank_branch !== undefined
        ? body.bank_branch
        : body.branch;
  const source = {
    ...(raw || {}),
    ...(body.account_holder_name !== undefined ? { account_holder_name: body.account_holder_name } : {}),
    ...(body.account_holder !== undefined ? { account_holder_name: body.account_holder } : {}),
    ...(body.account_number !== undefined ? { account_number: body.account_number } : {}),
    ...(body.ifsc_code !== undefined ? { ifsc_code: body.ifsc_code } : {}),
    ...(body.bank_name !== undefined ? { bank_name: body.bank_name } : {}),
    ...(branchValue !== undefined ? { branch_name: branchValue } : {}),
    ...(body.upi_id !== undefined ? { upi_id: body.upi_id } : {}),
  };

  if (requireComplete) {
    for (const field of ['account_holder_name', 'account_number', 'ifsc_code', 'bank_name']) {
      if (typeof source[field] !== 'string' || !source[field].trim()) {
        throw new ApiError(400, `${field} is required`);
      }
    }
  }

  if (!Object.keys(source).length) return null;

  const bankUpdates = {};
  if (source.account_holder_name !== undefined && source.account_holder_name !== '') {
    const val = requiredString(source.account_holder_name, 'account_holder_name');
    if (val.length > 160) throw new ApiError(400, 'account_holder_name must be at most 160 characters');
    bankUpdates.account_holder_name = val;
  }
  if (source.account_number !== undefined && source.account_number !== '') {
    const val = requiredString(source.account_number, 'account_number').replace(/\s+/g, '');
    if (!/^\d{6,20}$/.test(val)) {
      throw new ApiError(400, 'account_number must contain 6 to 20 digits');
    }
    bankUpdates.account_number = val;
  }
  if (source.ifsc_code !== undefined && source.ifsc_code !== '') {
    const val = requiredString(source.ifsc_code, 'ifsc_code').toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(val)) {
      throw new ApiError(400, 'ifsc_code must be a valid 11-character IFSC code');
    }
    bankUpdates.ifsc_code = val;
  }
  if (source.bank_name !== undefined && source.bank_name !== '') {
    const val = requiredString(source.bank_name, 'bank_name');
    if (val.length > 120) throw new ApiError(400, 'bank_name must be at most 120 characters');
    bankUpdates.bank_name = val;
  }
  const branchInput = source.branch_name ?? source.branch;
  if (branchInput !== undefined && branchInput !== '') {
    const val = requiredString(branchInput, 'branch_name');
    if (val.length > 120) throw new ApiError(400, 'branch_name must be at most 120 characters');
    bankUpdates.branch_name = val;
  }
  if (source.upi_id !== undefined && source.upi_id !== '') {
    const val = requiredString(source.upi_id, 'upi_id');
    if (val.length > 100 || !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(val)) {
      throw new ApiError(400, 'upi_id must be a valid UPI ID');
    }
    bankUpdates.upi_id = val;
  }

  return Object.keys(bankUpdates).length ? bankUpdates : null;
}

export const registerDriver = asyncHandler(async (req, res) => {
  const files = getUploadedFiles(req);
  const uploadedAssets = [];
  let createdDriverId = null;
  let createdBankId = null;

  try {
    const body = req.body || {};
    const fullName = requiredString(body.full_name, 'full_name');
    const email = requiredString(body.email, 'email').toLowerCase();
    const mobileNumber = requiredString(body.mobile_number, 'mobile_number');
    const gender = requiredString(body.gender, 'gender').toLowerCase();
    const dateOfBirth = requiredString(body.date_of_birth, 'date_of_birth');
    const fullAddress = requiredString(body.full_address, 'full_address');
    const signatureText = body.signature_text
      ? requiredString(body.signature_text, 'signature_text')
      : null;
    const signatureSvg = body.signature_svg
      ? requiredString(body.signature_svg, 'signature_svg')
      : null;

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
    if (signatureText && signatureText.length > 160) {
      throw new ApiError(400, 'signature_text must be at most 160 characters');
    }
    if (
      signatureSvg &&
      (signatureSvg.length > 200000 || !signatureSvg.startsWith('<svg ') || !signatureSvg.endsWith('</svg>'))
    ) {
      throw new ApiError(400, 'signature_svg must be a valid SVG up to 200 KB');
    }

    const tcaccept = parseTcAccept(body.tcaccept ?? body.tc_accept);
    const bankDetails = parseBankDetails(body, { requireComplete: true });
    const signaturePayload = extractSignaturePayload(req);

    const photo = req.files?.profile_photo?.[0] || null;
    const aadhaar = getUploadedFile(req, 'aadhaar');
    const pan = getUploadedFile(req, 'pan');
    const drivingLicense = getUploadedFile(req, 'driving_license');

    if (photo && photo.mimetype === 'application/pdf') {
      throw new ApiError(400, 'profile_photo must be a JPG or PNG image');
    }
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > 20 * 1024 * 1024) {
      throw new ApiError(413, 'Total upload size must be 20 MB or smaller');
    }
    await Promise.all(files.map(validateUploadedFileSignature));

    const userCode = `DRV-${randomBytes(5).toString('hex').toUpperCase()}`;
    const driver = await Driver.create({
      user_code: userCode,
      role: 'driver',
      full_name: fullName,
      email,
      mobile_number: mobileNumber,
      gender,
      date_of_birth: dateOfBirth,
      full_address: fullAddress,
      signature_text: signatureText,
      signature_svg: signatureSvg,
      tcaccept,
      kyc_status: 'PENDING',
      registration_step: 'DOCUMENTS_SUBMITTED',
    });

    const documents = [
      ...(photo ? [{ file: photo, document_type: 'profile_photo' }] : []),
      { file: aadhaar, document_type: 'aadhaar' },
      { file: pan, document_type: 'pan' },
      ...(drivingLicense ? [{ file: drivingLicense, document_type: 'driving_license' }] : []),
    ];

    createdDriverId = driver._id;
    const bank = await Bank.create({ driver_id: driver._id, ...bankDetails });
    createdBankId = bank._id;
    const storedDocuments = await saveDriverDocumentsToCloudinary(driver._id, documents);

    if (signaturePayload) {
      const sigAsset = await uploadBufferToCloudinary(
        signaturePayload.buffer,
        signaturePayload.mimeType,
        'transforthub/drivers/signatures',
        `signature-${driver._id}-${Date.now()}`,
      );
      uploadedAssets.push({ public_id: sigAsset.public_id, resource_type: sigAsset.resource_type });
      driver.signature_url = sigAsset.secure_url;
      driver.signature_public_id = sigAsset.public_id;
    }
    await driver.save();

    await recordAuditLog({
      actorUserId: driver._id,
      actorModel: 'Driver',
      action: 'DRIVER_REGISTERED',
      entityType: 'Driver',
      entityId: driver._id,
      metadata: {
        user_code: driver.user_code,
        documents: documents.map((d) => d.document_type),
        has_signature: Boolean(driver.signature_url),
      },
    });
    await recordAuditLog({
      actorUserId: driver._id,
      actorModel: 'Driver',
      actorRole: 'driver',
      action: 'DRIVER_BANK_DETAILS_CREATED',
      entityType: 'Bank',
      entityId: bank._id,
      severity: 'SECURITY',
      metadata: { driver_id: String(driver._id), fields: ['account_holder_name', 'account_number', 'ifsc_code', 'bank_name'] },
      throwOnFailure: true,
    });

    res.status(201).json({
      message: 'Driver registered. Documents submitted for KYC verification.',
      documents_status: 'complete',
      kyc_status: driver.kyc_status,
      user: driverUserView(
        driver,
        storedDocuments.find((document) => document.document_type === 'profile_photo')?.storage_path ?? null,
      ),
    });
  } catch (error) {
    const clientDisconnected = Boolean(req.aborted || res.destroyed);
    if (createdDriverId && !clientDisconnected) {
      if (createdBankId) await Bank.deleteOne({ _id: createdBankId }).catch(() => undefined);
      await Upload.deleteMany({ user_id: createdDriverId }).catch(() => undefined);
      await Driver.deleteOne({ _id: createdDriverId }).catch(() => undefined);
    }
    await deleteCloudinaryAssets(uploadedAssets);
    await cleanupUploadedFiles(files);
    if (error?.code === 11000) {
      const duplicateFields = Object.keys(error.keyPattern || {});
      const isEmailDuplicate = duplicateFields.includes('email') ||
        (error.keyValue && Object.hasOwn(error.keyValue, 'email')) ||
        /index:\s*email_1\s+dup key/i.test(error.message || '');
      if (isEmailDuplicate) {
        throw new ApiError(409, 'Email is already registered');
      }
      throw new ApiError(409, 'Registration conflicts with an existing record. Please try again.');
    }
    throw error;
  }
});

export const getDriverProfile = asyncHandler(async (req, res) => {
  const requestedDriverId =
    req.params.driverId || req.query.driverId || req.query.driver_id || req.query.id;

  if (req.authUser.role === 'driver') {
    if (requestedDriverId && String(requestedDriverId) !== req.authUser.id) {
      throw new ApiError(403, 'You can only view your own driver profile');
    }
    const profile = await fetchSingleDriverDetails(req.authUser.id);
    res.json(profile);
    return;
  }

  if (requestedDriverId) {
    if (req.authUser.role === 'unit_manager' && !await Driver.exists({ _id: requestedDriverId, assigned_unit_manager_id: req.authUser.id })) {
      throw new ApiError(404, 'Driver not found in your assigned team');
    }
    if (req.authUser.role === 'project_manager') {
      const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
      const withinScope = unitManagerIds.length && await Driver.exists({
        _id: requestedDriverId,
        $or: [
          { assigned_unit_manager_id: { $in: unitManagerIds } },
          { assigned_unit_id: { $in: unitManagerIds } },
        ],
      });
      if (!withinScope) throw new ApiError(404, 'Driver not found in your assigned units');
    }
    const profile = await fetchSingleDriverDetails(String(requestedDriverId));
    res.json(profile);
    return;
  }

  if (req.authUser.role === 'unit_manager') {
    const query = { ...req.query, assigned_unit_manager_id: req.authUser.id };
    const drivers = await fetchBasicDriversList(query);
    res.json({ drivers, summary: await summarizeDriverRoster(query) });
    return;
  }

  if (req.authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    const query = { ...req.query, assigned_unit_manager_ids: unitManagerIds.map(String) };
    const drivers = await fetchBasicDriversList(query);
    res.json({ drivers, summary: await summarizeDriverRoster(query) });
    return;
  }

  const drivers = await fetchBasicDriversList(req.query);
  res.json({ drivers, summary: await summarizeDriverRoster(req.query) });
});

export const listTeamAttendance = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  if ((from !== undefined && !isIsoDate(String(from))) || (to !== undefined && !isIsoDate(String(to)))) {
    throw new ApiError(400, 'from and to must be valid dates in YYYY-MM-DD format');
  }
  if (from && to && from > to) throw new ApiError(400, 'from must be on or before to');

  const driverFilter = {};
  if (req.authUser.role === 'unit_manager') {
    driverFilter.$or = [{ assigned_unit_manager_id: req.authUser.id }, { assigned_unit_id: req.authUser.id }];
  } else if (req.authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    if (!unitManagerIds.length) return res.json({ attendance: [], total: 0, page: 1, limit: 50, summary: { present: 0, absent: 0, on_leave: 0, late_check_ins: 0 } });
    driverFilter.$or = [{ assigned_unit_manager_id: { $in: unitManagerIds } }, { assigned_unit_id: { $in: unitManagerIds } }];
  }

  const driverIds = req.authUser.role === 'admin' ? await Driver.find({}).distinct('_id') : await Driver.find(driverFilter).distinct('_id');
  const attendanceFilter = { driver_id: { $in: driverIds } };
  if (from || to) attendanceFilter.attendance_date = { ...(from ? { $gte: String(from) } : {}), ...(to ? { $lte: String(to) } : {}) };
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  const [records, total, activeDriverCount, leaveRows] = await Promise.all([
    Attendance.find(attendanceFilter).populate({
      path: 'driver_id', select: 'full_name user_code assigned_unit_manager_id assigned_unit_id',
      populate: [{ path: 'assigned_unit_manager_id', select: 'full_name user_code' }, { path: 'assigned_unit_id', select: 'full_name user_code' }],
    }).sort({ attendance_date: -1, check_in_at: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Attendance.countDocuments(attendanceFilter),
    Driver.countDocuments({ ...(req.authUser.role === 'admin' ? {} : driverFilter), status: 'active' }),
    from && to && from === to ? Leave.find({
      status: 'approved', start_date: { $lte: String(from) }, end_date: { $gte: String(from) },
      $or: [{ applicant_model: 'Driver', applicant_id: { $in: driverIds } }, { driver_id: { $in: driverIds } }],
    }).select('applicant_id driver_id').lean() : Promise.resolve([]),
  ]);

  const today = currentIndiaDate();
  const isToday = from === today && to === today;
  const checkedInToday = isToday ? await Attendance.find({ driver_id: { $in: driverIds }, attendance_date: today }).select('driver_id check_in_at').lean() : [];
  const leaveIds = new Set(leaveRows.map((leave) => String(leave.applicant_id ?? leave.driver_id)));
  const checkedInIds = new Set(checkedInToday.map((record) => String(record.driver_id)));
  const onLeave = [...leaveIds].filter((id) => !checkedInIds.has(id)).length;
  const lateThreshold = new Date(`${today}T09:00:00+05:30`).getTime();
  const summary = isToday ? {
    present: checkedInIds.size,
    absent: Math.max(0, activeDriverCount - checkedInIds.size - onLeave),
    on_leave: onLeave,
    late_check_ins: checkedInToday.filter((record) => new Date(record.check_in_at).getTime() > lateThreshold).length,
  } : null;

  res.json({
    attendance: records.map((record) => {
      const driver = record.driver_id;
      const manager = driver?.assigned_unit_manager_id || driver?.assigned_unit_id || null;
      return {
        id: String(record._id), attendance_date: record.attendance_date, check_in_at: record.check_in_at,
        check_out_at: record.check_out_at ?? null, duration_seconds: record.duration_seconds ?? null,
        driver: driver ? { id: String(driver._id), full_name: driver.full_name, user_code: driver.user_code, unit_manager_name: manager?.full_name ?? null, unit_manager_code: manager?.user_code ?? null } : null,
      };
    }),
    total, page, limit, summary,
  });
});

async function summarizeDriverRoster(query) {
  const filter = buildDriverFilter(query);
  const [total, active, inactive, matchingDrivers] = await Promise.all([
    Driver.countDocuments(filter),
    Driver.countDocuments({ ...filter, status: 'active' }),
    Driver.countDocuments({ ...filter, status: 'inactive' }),
    Driver.find(filter).select('_id').lean(),
  ]);
  const driverIds = matchingDrivers.map((driver) => driver._id);
  const today = currentIndiaDate();
  const onLeave = driverIds.length ? await Leave.countDocuments({
    $or: [
      { driver_id: { $in: driverIds } },
      { applicant_id: { $in: driverIds }, applicant_model: 'Driver' },
    ],
    status: 'approved',
    start_date: { $lte: today },
    end_date: { $gte: today },
  }) : 0;
  return { total, active, inactive, on_leave: onLeave };
}

export const assignDriverToUnitManager = asyncHandler(async (req, res) => {
  const { driverId } = req.params;
  const unitManagerId = req.body?.unit_manager_id;
  if (!mongoose.Types.ObjectId.isValid(driverId)) throw new ApiError(400, 'driverId must be a valid MongoDB id');
  if (!mongoose.Types.ObjectId.isValid(unitManagerId)) throw new ApiError(400, 'unit_manager_id must be a valid Unit Manager id');

  const [driver, unitManager] = await Promise.all([
    Driver.findById(driverId),
    Admin.findOne({
      _id: unitManagerId,
      role: 'unit_manager',
      status: 'active',
      ...(req.authUser.role === 'project_manager' ? { created_by: req.authUser.id } : {}),
    }).select('_id full_name user_code role'),
  ]);
  if (!driver) throw new ApiError(404, 'Driver not found');
  if (!unitManager) throw new ApiError(404, 'Active Unit Manager not found');

  driver.assigned_unit_manager_id = unitManager._id;
  driver.assigned_unit_id = unitManager._id;
  await driver.save();
  void recordAuditLog({
    actorUserId: req.authUser.id,
    actorModel: 'Admin',
    action: 'DRIVER_ASSIGNED_TO_UNIT_MANAGER',
    entityType: 'Driver',
    entityId: driver._id,
    metadata: { unit_manager_id: String(unitManager._id), unit_manager_name: unitManager.full_name },
  });

  res.json({
    message: 'Driver assigned to Unit Manager successfully',
    driver: { id: String(driver._id), full_name: driver.full_name },
    assigned_unit_manager: { id: String(unitManager._id), full_name: unitManager.full_name, user_code: unitManager.user_code },
  });
});

export const registerDriverVehicle = asyncHandler(async (req, res) => {
  throw new ApiError(403, 'Vehicle registration is managed by an administrator');
});

export const getDriverVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findOne({ driver_id: req.authUser.id }).lean();
  if (!vehicle) {
    throw new ApiError(404, 'Vehicle registration has not been completed yet');
  }
  res.json({ vehicle: vehicleView(vehicle) });
});

export const sendDriverLoginOtp = asyncHandler(async (req, res) => {
  if (env.nodeEnv !== 'development') {
    throw new ApiError(503, 'SMS OTP delivery is not configured');
  }

  const { digits } = normalizeMobileNumber(req.body?.mobile_number);
  const drivers = await Driver.find({ status: 'active' }).lean();
  const matches = drivers.filter((u) => (u.mobile_number || '').replace(/\D/g, '') === digits);

  if (!matches.length) {
    throw new ApiError(404, 'No active driver account found for this mobile number');
  }
  if (matches.length > 1) {
    throw new ApiError(409, 'This mobile number is linked to more than one driver account');
  }

  otpRequests.set(digits, Date.now() + DRIVER_OTP_TTL_MS);
  await logEvent({ eventName: 'DRIVER_OTP_REQUESTED', severity: 'SECURITY', message: 'Driver requested a development OTP', module: 'driverController', functionName: 'sendDriverLoginOtp' });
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

  const drivers = await Driver.find({ status: 'active' });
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
    account_model: 'Driver',
    token_hash: createHash('sha256').update(token).digest('hex'),
    expires_at: expiresAt,
  });

  await logEvent({ eventName: 'DRIVER_AUTHENTICATION_SUCCEEDED', severity: 'SUCCESS', message: 'Driver OTP sign-in succeeded', module: 'driverController', functionName: 'verifyDriverOtp', context: { user_id: String(user._id), user_role: 'driver' } });

  res.json({
    message: 'Signed in successfully',
    token_type: 'Bearer',
    access_token: token,
    expires_at: expiresAt.toISOString(),
    user: driverUserView(
      user,
      (await Upload.findOne({ user_id: user._id, document_type: 'profile_photo' }).select('storage_path').lean())?.storage_path ?? null,
    ),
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

  const bankUpdates = parseBankDetails(body, { requireComplete: false });
  const signaturePayload = extractSignaturePayload(req);
  const kycFiles = files.filter(
    (file) => !['signature', 'digital_signature'].includes(file.fieldname),
  );

  if (!Object.keys(updates).length && !bankUpdates && !files.length && !signaturePayload) {
    throw new ApiError(400, 'Send at least one profile field or replacement file');
  }

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  if (totalBytes > 20 * 1024 * 1024) {
    throw new ApiError(413, 'Total upload size must be 20 MB or smaller');
  }
  await Promise.all(files.map(validateUploadedFileSignature));

  const uploadedAssets = [];
  try {
    const existing = await Driver.findById(req.authUser.id);
    if (!existing) {
      throw new ApiError(404, 'Driver account not found');
    }

    let oldSignatureAssets = [];
    if (signaturePayload) {
      const sigAsset = await uploadBufferToCloudinary(
        signaturePayload.buffer,
        signaturePayload.mimeType,
        'transforthub/drivers/signatures',
        `signature-${existing._id}-${Date.now()}`,
      );
      uploadedAssets.push({ public_id: sigAsset.public_id, resource_type: sigAsset.resource_type });
      updates.signature_url = sigAsset.secure_url;
      updates.signature_public_id = sigAsset.public_id;
      if (existing.signature_public_id) {
        oldSignatureAssets = [{ public_id: existing.signature_public_id, resource_type: 'image' }];
      }
    }

    if (kycFiles.length && existing.kyc_status === 'NEEDS_CORRECTION') {
      updates.kyc_status = 'PENDING';
      updates.kyc_remarks = null;
    }

    const user = Object.keys(updates).length
      ? await Driver.findOneAndUpdate(
        { _id: req.authUser.id },
        { $set: updates },
        { returnDocument: 'after', runValidators: true },
      )
      : existing;

    const bank = bankUpdates
      ? await Bank.findOneAndUpdate(
        { driver_id: user._id },
        { $set: bankUpdates, $setOnInsert: { driver_id: user._id } },
        { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
      )
      : null;

    if (bank) {
      await recordAuditLog({
        actorUserId: req.authUser.id,
        actorModel: 'Driver',
        actorRole: 'driver',
        action: 'DRIVER_BANK_DETAILS_CHANGED',
        entityType: 'Bank',
        entityId: bank._id,
        severity: 'SECURITY',
        metadata: { driver_id: String(user._id), fields: Object.keys(bankUpdates), account_number_updated: Object.hasOwn(bankUpdates, 'account_number') },
        throwOnFailure: true,
      });
    }

    if (signaturePayload) {
      // Signature data and its Cloudinary reference are stored only on Driver.
    }

    if (kycFiles.length) {
      await saveDriverDocumentsToCloudinary(
        user._id,
        kycFiles.map((file) => ({ document_type: file.fieldname, file })),
      );
    }

    if (signaturePayload) await user.save();

    void deleteCloudinaryAssets(oldSignatureAssets);

    res.json({
      message:
        kycFiles.length || signaturePayload
          ? 'Driver profile and documents updated successfully'
          : 'Driver profile updated successfully',
      ...(bank ? { bank_details: formatBankDetails(bank) } : {}),
      ...(kycFiles.length ? { documents_status: 'complete' } : {}),
      user: driverUserView(
        user,
        (await Upload.findOne({ user_id: user._id, document_type: 'profile_photo' }).select('storage_path').lean())?.storage_path ?? null,
      ),
    });
  } catch (error) {
    await deleteCloudinaryAssets(uploadedAssets);
    await cleanupUploadedFiles(files);
    if (error?.code === 11000) {
      throw new ApiError(409, 'Email is already in use');
    }
    throw error;
  }
});

export const checkInDriver = asyncHandler(async (req, res) => {
  const today = currentIndiaDate();
  const photo = getUploadedFile(req, 'office_pickup_photo');
  if (!['image/jpeg', 'image/png'].includes(photo.mimetype)) {
    throw new ApiError(400, 'Office pickup photo must be a JPG or PNG image');
  }
  await validateUploadedFileSignature(photo);
  const photoAsset = await uploadBufferToCloudinary(
    photo.buffer,
    photo.mimetype,
    `transforthub/attendance/${req.authUser.id}`,
  );

  try {
    const attendance = await Attendance.create({
      driver_id: req.authUser.id,
      attendance_date: today,
      office_pickup_photo_url: photoAsset.secure_url,
    });
    res.status(201).json({
      message: 'Checked in successfully',
      attendance: attendanceView(attendance),
    });
  } catch (error) {
    await deleteCloudinaryAssets([{ public_id: photoAsset.public_id, resource_type: photoAsset.resource_type }]);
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
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 500) : 50;
  const sortOrder = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  let recordsQuery = Attendance.find(filter).sort({ attendance_date: sortOrder, _id: sortOrder });
  if (hasPagination) recordsQuery = recordsQuery.skip((page - 1) * limit).limit(limit);
  const records = await recordsQuery.lean();
  res.json({ ...(hasPagination ? { page, limit } : {}), attendance: records.map(attendanceView) });
});

export const applyForDriverLeave = asyncHandler(async (req, res) => {
  const { start_date: startDate, end_date: endDate, reason: rawReason } = req.body || {};
  const leaveType = req.body?.leave_type ?? 'Other';

  if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
    throw new ApiError(400, 'start_date and end_date are required in YYYY-MM-DD format');
  }
  if (endDate < startDate) {
    throw new ApiError(400, 'end_date must be on or after start_date');
  }
  if (typeof rawReason !== 'string' || !rawReason.trim()) {
    throw new ApiError(400, 'reason is required');
  }
  if (!['Annual', 'Sick', 'Personal', 'Other'].includes(leaveType)) {
    throw new ApiError(400, 'leave_type must be Annual, Sick, Personal, or Other');
  }
  const reason = rawReason.trim();
  if (reason.length > 2000) {
    throw new ApiError(400, 'reason must be at most 2000 characters');
  }

  const applicantModel = req.authUser.role === 'driver' ? 'Driver' : 'Admin';
  const driverApplicant = applicantModel === 'Driver'
    ? await Driver.findById(req.authUser.id).select('assigned_unit_manager_id')
    : null;
  if (applicantModel === 'Driver' && !driverApplicant?.assigned_unit_manager_id) {
    throw new ApiError(409, 'Your account must be assigned to a Unit Manager before applying for leave');
  }
  const applicantFilter = applicantModel === 'Driver'
    ? { $or: [{ applicant_id: req.authUser.id, applicant_model: applicantModel }, { driver_id: req.authUser.id, applicant_id: { $exists: false } }] }
    : { applicant_id: req.authUser.id, applicant_model: applicantModel };
  const overlap = await Leave.exists({
    ...applicantFilter,
    status: { $in: ['pending', 'approved'] },
    start_date: { $lte: endDate },
    end_date: { $gte: startDate },
  });

  if (overlap) {
    throw new ApiError(409, 'A pending or approved leave already overlaps these dates');
  }

  const reviewerRole = {
    driver: 'unit_manager',
    unit_manager: 'project_manager_or_admin',
    project_manager: 'admin',
  }[req.authUser.role];
  const leave = await Leave.create({
    ...(applicantModel === 'Driver' ? { driver_id: req.authUser.id } : {}),
    applicant_id: req.authUser.id,
    applicant_model: applicantModel,
    applicant_role: req.authUser.role,
    current_reviewer_role: reviewerRole,
    ...(driverApplicant ? { assigned_unit_manager_id: driverApplicant.assigned_unit_manager_id } : {}),
    start_date: startDate,
    end_date: endDate,
    leave_type: leaveType,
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
    filter.$or = [
      { applicant_id: req.authUser.id, applicant_model: 'Driver' },
      { driver_id: req.authUser.id, applicant_id: { $exists: false } },
    ];
  } else if (req.authUser.role === 'unit_manager') {
    const assignedDriverIds = (await Driver.find({ assigned_unit_manager_id: req.authUser.id }).select('_id').lean()).map((driver) => driver._id);
    filter.$or = [
      { driver_id: { $in: assignedDriverIds }, $or: [{ applicant_role: 'driver' }, { applicant_role: { $exists: false } }] },
      { applicant_id: req.authUser.id, applicant_model: 'Admin' },
    ];
  } else if (req.authUser.role === 'project_manager') {
    filter.$or = [
      { applicant_role: 'unit_manager', current_reviewer_role: 'project_manager_or_admin' },
      { applicant_role: 'unit_manager', current_reviewer_role: { $exists: false } },
      { applicant_id: req.authUser.id, applicant_model: 'Admin' },
    ];
  } else if (req.authUser.role !== 'admin') {
    filter.$or = [
      { applicant_role: 'unit_manager', current_reviewer_role: 'project_manager_or_admin' },
      { applicant_role: 'unit_manager', current_reviewer_role: { $exists: false } },
      { applicant_role: 'project_manager' },
      { applicant_id: req.authUser.id, applicant_model: 'Admin' },
    ];
  }

  const search = String(req.query.search ?? '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$and = [...(filter.$and || []), { $or: [
      { reason: { $regex: escaped, $options: 'i' } },
      { leave_type: { $regex: escaped, $options: 'i' } },
    ] }];
  }
  const sortFields = { start_date: 'start_date', end_date: 'end_date', created_at: 'created_at', status: 'status', leave_type: 'leave_type' };
  const sortField = sortFields[String(req.query.sortBy || 'start_date')] || 'start_date';
  const direction = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  let leavesQuery = Leave.find(filter).sort({ [sortField]: direction, _id: direction });
  if (hasPagination) leavesQuery = leavesQuery.skip((page - 1) * limit).limit(limit);
  const leaves = await leavesQuery.lean();
  const driverIds = [...new Set(leaves.filter((item) => item.applicant_model === 'Driver' || (!item.applicant_model && item.driver_id)).map((item) => String(item.applicant_id ?? item.driver_id)))];
  const adminIds = [...new Set(leaves.filter((item) => item.applicant_model === 'Admin').map((item) => String(item.applicant_id)))];
  const [drivers, admins] = await Promise.all([Driver.find({ _id: { $in: driverIds } })
    .select('full_name user_code')
    .lean(), Admin.find({ _id: { $in: adminIds } }).select('full_name user_code role').lean()]);
  const applicantById = new Map([...drivers, ...admins].map((item) => [String(item._id), item]));

  const total = hasPagination ? await Leave.countDocuments(filter) : undefined;
  res.json({
    ...(hasPagination ? { page, limit, total, count: leaves.length } : {}),
    leaves: leaves.map((item) => leaveView(item, applicantById.get(String(item.applicant_id ?? item.driver_id)))),
  });
});

const REQUEST_TYPE_ALIASES = {
  DELAY: 'DELAY',
  ISSUE: 'ISSUE',
  INCIDENT: 'ISSUE',
  EXTRA_EXPENSE: 'EXTRA_EXPENSE',
  EXPENSE: 'EXTRA_EXPENSE',
};
const ISSUE_CATEGORIES = [
  'vehicle_breakdown',
  'accident',
  'recipient_unavailable',
  'order_mismatch',
  'road_blockage',
  'app_problem',
  'other',
];
const ISSUE_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const REQUEST_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'ESCALATED', 'RESOLVED'];

function driverRequestView(item, driver) {
  return {
    id: String(item._id),
    driver_id: String(item.driver_id),
    request_type: item.request_type,
    orderId: item.order_id ?? item.delivery_id ?? null,
    reason: item.reason,
    description: item.description ?? null,
    expected_delay_minutes: item.expected_delay_minutes ?? null,
    category: item.category ?? null,
    severity: item.severity ?? null,
    expense_type: item.expense_type ?? null,
    amount: item.amount ?? null,
    location: item.location ?? null,
    attachment_url: item.attachment_url ?? null,
    status: item.status,
    reviewed_by: item.reviewed_by ? String(item.reviewed_by) : null,
    reviewed_at: item.reviewed_at ?? null,
    reviewer_note: item.reviewer_note ?? null,
    created_at: item.created_at,
    updated_at: item.updated_at,
    ...(driver ? { driver_name: driver.full_name, driver_code: driver.user_code } : {}),
  };
}

export const createDriverRequest = asyncHandler(async (req, res) => {
  const files = getUploadedFiles(req);
  const uploadedAssets = [];

  try {
    const body = req.body || {};
    const rawType = requiredString(body.request_type, 'request_type').toUpperCase();
    const requestType = REQUEST_TYPE_ALIASES[rawType];
    if (!requestType) {
      throw new ApiError(400, 'request_type must be DELAY, ISSUE, or EXTRA_EXPENSE');
    }

    const rawReason = body.reason ?? body.description;
    if (typeof rawReason !== 'string' || !rawReason.trim()) {
      throw new ApiError(400, 'reason is required');
    }
    const reason = rawReason.trim();
    if (reason.length > 2000) {
      throw new ApiError(400, 'reason must be at most 2000 characters');
    }

    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim().slice(0, 2000)
        : null;

    let orderId = null;
    if (body.orderId !== undefined && body.orderId !== null && String(body.orderId).trim()) {
      orderId = String(body.orderId).trim();
      if (orderId.length > 100) {
        throw new ApiError(400, 'orderId must be at most 100 characters');
      }
    }

    let expectedDelayMinutes = null;
    let category = null;
    let severity = null;
    let expenseType = null;
    let amount = null;

    if (requestType === 'DELAY') {
      const rawDelay = body.expected_delay_minutes ?? body.expected_delay;
      if (rawDelay !== undefined && rawDelay !== null && rawDelay !== '') {
        expectedDelayMinutes = Number(rawDelay);
        if (!Number.isFinite(expectedDelayMinutes) || expectedDelayMinutes < 1) {
          throw new ApiError(400, 'expected_delay_minutes must be a positive number');
        }
      }
    } else if (requestType === 'ISSUE') {
      category = body.category ? String(body.category).trim().toLowerCase() : 'other';
      if (!ISSUE_CATEGORIES.includes(category)) {
        throw new ApiError(400, `category must be one of: ${ISSUE_CATEGORIES.join(', ')}`);
      }
      severity = body.severity ? String(body.severity).trim().toUpperCase() : 'MEDIUM';
      if (!ISSUE_SEVERITIES.includes(severity)) {
        throw new ApiError(400, `severity must be one of: ${ISSUE_SEVERITIES.join(', ')}`);
      }
    } else if (requestType === 'EXTRA_EXPENSE') {
      expenseType = requiredString(body.expense_type ?? body.type, 'expense_type');
      if (expenseType.length > 60) {
        throw new ApiError(400, 'expense_type must be at most 60 characters');
      }
      amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new ApiError(400, 'amount must be a positive number');
      }
    }

    const location = typeof body.location === 'string' && body.location.trim()
      ? body.location.trim().slice(0, 500)
      : null;
    const attachment = files[0] || null;
    let attachmentUrl = null;
    let attachmentPublicId = null;
    let attachmentMimeType = null;

    if (attachment) {
      await validateUploadedFileSignature(attachment);
      const asset = await uploadBufferToCloudinary(
        attachment.buffer,
        attachment.mimetype,
        `transforthub/driver-requests/${requestType.toLowerCase()}`,
        `req-${req.authUser.id}-${Date.now()}`,
      );
      uploadedAssets.push({ public_id: asset.public_id, resource_type: asset.resource_type });
      attachmentUrl = asset.secure_url;
      attachmentPublicId = asset.public_id;
      attachmentMimeType = attachment.mimetype;
    }

    const created = await DriverRequest.create({
      driver_id: req.authUser.id,
      request_type: requestType,
      order_id: orderId,
      reason,
      description,
      expected_delay_minutes: expectedDelayMinutes,
      category,
      severity,
      expense_type: expenseType,
      amount,
      location,
      attachment_url: attachmentUrl,
      attachment_public_id: attachmentPublicId,
      attachment_mime_type: attachmentMimeType,
    });

    await recordAuditLog({
      actorUserId: req.authUser.id,
      actorModel: req.authUser.role === 'driver' ? 'Driver' : 'Admin',
      action: `DRIVER_${requestType}_REQUEST_CREATED`,
      entityType: 'DriverRequest',
      entityId: created._id,
      metadata: {
        request_type: requestType,
        orderId,
        amount,
        category,
        severity,
      },
    });

    res.status(201).json({
      message: 'Request submitted and is pending review',
      request: driverRequestView(created),
    });
  } catch (error) {
    await deleteCloudinaryAssets(uploadedAssets);
    await cleanupUploadedFiles(files);
    throw error;
  }
});

export const listDriverRequests = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.authUser.role === 'driver') {
    filter.driver_id = req.authUser.id;
  } else if (req.query.driverId) {
    if (!mongoose.Types.ObjectId.isValid(String(req.query.driverId))) {
      throw new ApiError(400, 'driverId must be a valid MongoDB id');
    }
    filter.driver_id = String(req.query.driverId);
  }

  if (req.query.request_type !== undefined && String(req.query.request_type).trim() !== '') {
    const rawType = String(req.query.request_type).trim().toUpperCase();
    const mappedType = REQUEST_TYPE_ALIASES[rawType];
    if (!mappedType) {
      throw new ApiError(400, 'request_type must be DELAY, ISSUE, or EXTRA_EXPENSE');
    }
    filter.request_type = mappedType;
  }

  if (req.query.status !== undefined && String(req.query.status).trim() !== '') {
    const status = String(req.query.status).trim().toUpperCase();
    if (!REQUEST_STATUSES.includes(status)) {
      throw new ApiError(400, `status must be one of: ${REQUEST_STATUSES.join(', ')}`);
    }
    filter.status = status;
  }
  const search = String(req.query.search ?? '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$and = [...(filter.$and || []), { $or: [
      { title: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
      { reason: { $regex: escaped, $options: 'i' } },
      { order_id: { $regex: escaped, $options: 'i' } },
    ] }];
  }
  const sortFields = { created_at: 'created_at', updated_at: 'updated_at', status: 'status', request_type: 'request_type' };
  const sortField = sortFields[String(req.query.sortBy || 'created_at')] || 'created_at';
  const direction = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  let requestsQuery = DriverRequest.find(filter).sort({ [sortField]: direction, _id: direction });
  if (hasPagination) requestsQuery = requestsQuery.skip((page - 1) * limit).limit(limit);
  const [requests, total] = await Promise.all([
    requestsQuery.lean(),
    hasPagination ? DriverRequest.countDocuments(filter) : Promise.resolve(undefined),
  ]);

  const driverIds = [...new Set(requests.map((item) => String(item.driver_id)))];
  const drivers = driverIds.length
    ? await Driver.find({ _id: { $in: driverIds } }).select('full_name user_code').lean()
    : [];
  const driverById = new Map(drivers.map((item) => [String(item._id), item]));

  res.json({
    ...(hasPagination ? { page, limit, total, count: requests.length } : {}),
    requests: requests.map((item) =>
      driverRequestView(item, driverById.get(String(item.driver_id))),
    ),
  });
});

export const reviewDriverRequest = asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(requestId)) {
    throw new ApiError(400, 'requestId must be a valid MongoDB id');
  }

  const status = String(req.body?.status || '').trim().toUpperCase();
  if (!['APPROVED', 'REJECTED', 'ESCALATED', 'RESOLVED'].includes(status)) {
    throw new ApiError(400, 'status must be APPROVED, REJECTED, ESCALATED, or RESOLVED');
  }

  const rawNote = req.body?.reviewer_note ?? req.body?.remarks ?? '';
  if (typeof rawNote !== 'string' || rawNote.trim().length > 2000) {
    throw new ApiError(400, 'reviewer_note must be a string up to 2000 characters');
  }
  const reviewerNote = rawNote.trim() || null;
  if (status === 'REJECTED' && !reviewerNote) {
    throw new ApiError(400, 'reviewer_note is required when status is REJECTED');
  }

  const updated = await DriverRequest.findOneAndUpdate(
    { _id: requestId, status: { $in: ['PENDING', 'ESCALATED'] } },
    {
      $set: {
        status,
        reviewed_by: req.authUser.id,
        reviewed_at: new Date(),
        reviewer_note: reviewerNote,
      },
    },
    { returnDocument: 'after' },
  );

  if (!updated) {
    throw new ApiError(404, 'Pending or escalated request not found');
  }

  await recordAuditLog({
    actorUserId: req.authUser.id,
    action: `DRIVER_REQUEST_${status}`,
    entityType: 'DriverRequest',
    entityId: updated._id,
    metadata: {
      request_type: updated.request_type,
      status,
      reviewer_note: reviewerNote,
    },
  });

  res.json({
    message: `Driver request ${status.toLowerCase()}`,
    request: driverRequestView(updated),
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

  const leave = await Leave.findById(leaveId);
  if (!leave || leave.status !== 'pending') throw new ApiError(404, 'Pending leave request not found');
  const applicantRole = leave.applicant_role ?? 'driver';
  if (applicantRole === 'driver' && req.authUser.role === 'unit_manager') {
    const assignedDriverId = leave.applicant_id ?? leave.driver_id;
    if (!await Driver.exists({ _id: assignedDriverId, assigned_unit_manager_id: req.authUser.id })) {
      throw new ApiError(403, 'Only the Unit Manager assigned to this driver can review this leave request');
    }
  }

  const now = new Date();
  const normalizedNote = typeof reviewerNote === 'string' ? reviewerNote.trim() || null : null;
  leave.review_history.push({
    reviewer_id: req.authUser.id,
    reviewer_role: req.authUser.role,
    decision: status,
    reviewer_note: normalizedNote,
    reviewed_at: now,
  });
  // Fill the new workflow fields when an older driver leave is reviewed.
  if (!leave.applicant_id) {
    leave.applicant_id = leave.driver_id;
    leave.applicant_model = 'Driver';
    leave.applicant_role = 'driver';
  }
  if (!leave.current_reviewer_role) leave.current_reviewer_role = currentReviewerRole;
  leave.status = status;
  leave.reviewed_by = req.authUser.id;
  leave.reviewed_at = now;
  leave.reviewer_note = normalizedNote;
  await leave.save();

  res.json({
    message: `Leave request ${status}`,
    leave: leaveView(leave),
  });
});
