import mongoose from 'mongoose';
import { Admin, Attendance, Bank, Driver, Leave, Upload, Vehicle } from '../models/index.js';
import ApiError from './ApiError.js';
import { maskBankAccountNumber } from '../services/payoutInvariants.js';

export const KYC_STATUSES = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'];

const DRIVER_PROJECTION =
  'user_code full_name email gender role mobile_number full_address date_of_birth tcaccept signature_url assigned_unit_manager_id assigned_unit_id kyc_status kyc_remarks kyc_reviewed_by kyc_reviewed_at status joined_at created_at updated_at';

const BANK_PROJECTION =
  'driver_id account_holder_name account_number ifsc_code bank_name branch_name upi_id created_at updated_at';

const BASIC_USER_PROJECTION =
  'user_code full_name email mobile_number assigned_unit_manager_id assigned_unit_id kyc_status tcaccept status joined_at';

const UPLOAD_PROJECTION =
  'user_id document_type file_name mime_type storage_path verification_status rejection_reason verified_at created_at updated_at';

const VEHICLE_PROJECTION =
  'driver_id vehicle_number vehicle_type vehicle_model rc_document_url rc_file_name rc_mime_type status created_at updated_at';

export function currentIndiaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function formatBankDetails(bank) {
  if (!bank) return null;
  const accountNumber = String(bank.account_number ?? '');
  return {
    ...(bank._id ? { id: String(bank._id) } : {}),
    ...(bank.driver_id ? { driver_id: String(bank.driver_id) } : {}),
    account_holder_name: bank.account_holder_name ?? null,
    account_number: maskBankAccountNumber(accountNumber),
    account_number_last4: accountNumber ? accountNumber.slice(-4) : null,
    ifsc_code: bank.ifsc_code ?? null,
    bank_name: bank.bank_name ?? null,
    branch_name: bank.branch_name ?? null,
    upi_id: bank.upi_id ?? null,
    razorpay_contact_id: bank.razorpay_contact_id ?? null,
    razorpay_fund_account_id: bank.razorpay_fund_account_id ?? null,
    created_at: bank.created_at ?? null,
    updated_at: bank.updated_at ?? null,
  };
}

export function driverUserView(user, profilePhotoUrl = null) {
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
    profile_photo_url: profilePhotoUrl,
    tcaccept: Boolean(user.tcaccept),
    signature_url: user.signature_url ?? null,
    assigned_unit_manager_id: user.assigned_unit_manager_id ? String(user.assigned_unit_manager_id) : null,
    kyc_status: user.kyc_status ?? 'PENDING',
    registration_step: user.registration_step ?? 'DOCUMENTS_SUBMITTED',
    kyc_remarks: user.kyc_remarks ?? null,
    kyc_reviewed_by: user.kyc_reviewed_by ? String(user.kyc_reviewed_by) : null,
    kyc_reviewed_at: user.kyc_reviewed_at ?? null,
    status: user.status,
    joined_at: user.joined_at,
    created_at: user.created_at ?? null,
    updated_at: user.updated_at ?? null,
  };
}

export function documentView(doc) {
  return {
    id: String(doc._id),
    document_type: doc.document_type,
    file_name: doc.file_name,
    mime_type: doc.mime_type,
    url: doc.storage_path,
    verification_status: doc.verification_status ?? 'PENDING',
    rejection_reason: doc.rejection_reason ?? null,
    verified_at: doc.verified_at ?? null,
    created_at: doc.created_at,
    updated_at: doc.updated_at,
  };
}

export function vehicleView(vehicle) {
  return {
    id: String(vehicle._id),
    driver_id: vehicle.driver_id ? String(vehicle.driver_id) : null,
    vehicle_number: vehicle.vehicle_number,
    vehicle_type: vehicle.vehicle_type ?? null,
    vehicle_model: vehicle.vehicle_model ?? null,
    rc_document_url: vehicle.rc_document_url,
    rc_file_name: vehicle.rc_file_name ?? null,
    rc_mime_type: vehicle.rc_mime_type ?? null,
    status: vehicle.status,
    created_at: vehicle.created_at,
    updated_at: vehicle.updated_at,
  };
}

export function attendanceView(record) {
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
    office_pickup_photo_url: record.office_pickup_photo_url ?? null,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}

function buildDriverProfilePayload({
  user,
  bank,
  uploads,
  vehicle,
  todayAttendance,
  totalAttendanceDays,
  leaveSummary,
  unitManager,
}) {
  const formattedDocuments = uploads.map(documentView);
  const documentsByType = {};
  for (const doc of formattedDocuments) {
    documentsByType[doc.document_type] = doc;
  }

  return {
    user: driverUserView(user, documentsByType.profile_photo?.url ?? null),
    assigned_unit_manager: unitManager ? {
      id: String(unitManager._id),
      full_name: unitManager.full_name,
      user_code: unitManager.user_code,
      mobile_number: unitManager.mobile_number ?? null,
      email: unitManager.email ?? null,
    } : null,
    bank_details: formatBankDetails(bank),
    documents_by_type: documentsByType,
    vehicle: vehicle ? vehicleView(vehicle) : null,
    today_attendance: todayAttendance
      ? {
        checked_in: true,
        checked_out: Boolean(todayAttendance.check_out_at),
        record: attendanceView(todayAttendance),
      }
      : {
        checked_in: false,
        checked_out: false,
        record: null,
      },
    stats: {
      total_attendance_days: totalAttendanceDays,
      leaves: leaveSummary,
    },
  };
}

export async function fetchSingleDriverDetails(driverId) {
  if (!mongoose.Types.ObjectId.isValid(driverId)) {
    throw new ApiError(400, 'driverId must be a valid MongoDB id');
  }

  const objectId = new mongoose.Types.ObjectId(driverId);
  const today = currentIndiaDate();

  const [user, bank, uploads, vehicle, todayAttendance, totalAttendanceDays, leaveCounts] =
    await Promise.all([
      Driver.findById(objectId).select(DRIVER_PROJECTION).lean(),
      Bank.findOne({ driver_id: objectId }).select(BANK_PROJECTION).lean(),
      Upload.find({ user_id: objectId }).select(UPLOAD_PROJECTION).sort({ document_type: 1 }).lean(),
      Vehicle.findOne({ driver_id: objectId }).select(VEHICLE_PROJECTION).lean(),
      Attendance.findOne({ driver_id: objectId, attendance_date: today }).lean(),
      Attendance.countDocuments({ driver_id: objectId }),
      Leave.aggregate([
        { $match: { driver_id: objectId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

  if (!user) {
    throw new ApiError(404, 'Driver account not found');
  }

  const unitManagerId = user.assigned_unit_manager_id ?? user.assigned_unit_id;
  const unitManager = unitManagerId
    ? await Admin.findById(unitManagerId).select('_id full_name user_code mobile_number email').lean()
    : null;

  const leaveSummary = { total: 0, pending: 0, approved: 0, rejected: 0 };
  for (const row of leaveCounts) {
    if (row._id in leaveSummary) {
      leaveSummary[row._id] = row.count;
      leaveSummary.total += row.count;
    }
  }

  return buildDriverProfilePayload({
    user,
    bank,
    uploads,
    vehicle,
    todayAttendance,
    totalAttendanceDays,
    leaveSummary,
    unitManager,
  });
}

export function buildDriverFilter(query = {}) {
  const filter = {};

  if (query.assigned_unit_manager_ids !== undefined) {
    const managerIds = (Array.isArray(query.assigned_unit_manager_ids)
      ? query.assigned_unit_manager_ids
      : String(query.assigned_unit_manager_ids).split(','))
      .map((id) => String(id).trim())
      .filter(Boolean);
    if (managerIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      throw new ApiError(400, 'assigned_unit_manager_ids must contain valid MongoDB ids');
    }
    filter.$or = managerIds.length ? [
      { assigned_unit_manager_id: { $in: managerIds } },
      { assigned_unit_id: { $in: managerIds } },
    ] : [{ _id: { $exists: false } }];
  }

  if (query.assigned_unit_manager_id !== undefined && String(query.assigned_unit_manager_id).trim() !== '') {
    const managerId = String(query.assigned_unit_manager_id).trim();
    if (!mongoose.Types.ObjectId.isValid(managerId)) throw new ApiError(400, 'assigned_unit_manager_id must be a valid MongoDB id');
    const objectId = new mongoose.Types.ObjectId(managerId);
    filter.$or = [{ assigned_unit_manager_id: objectId }, { assigned_unit_id: objectId }];
  }

  if (query.status !== undefined && String(query.status).trim() !== '') {
    const raw = String(query.status).trim().toUpperCase();
    if (raw !== 'ALL') {
      const requestedStatuses = raw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

      const invalid = requestedStatuses.filter((item) => !KYC_STATUSES.includes(item));
      if (!requestedStatuses.length || invalid.length) {
        throw new ApiError(400, `status must be ALL or one/more of: ${KYC_STATUSES.join(', ')}`);
      }
      filter.kyc_status =
        requestedStatuses.length === 1 ? requestedStatuses[0] : { $in: requestedStatuses };
    }
  }

  return filter;
}

export async function fetchBasicDriversList(query = {}) {
  const filter = buildDriverFilter(query);
  const search = String(query.search ?? '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$and = [...(filter.$and || []), { $or: [
      { full_name: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
      { mobile_number: { $regex: escaped, $options: 'i' } },
      { user_code: { $regex: escaped, $options: 'i' } },
    ] }];
  }
  const allowedSortFields = { created_at: 'created_at', full_name: 'full_name', joined_at: 'joined_at', status: 'status', kyc_status: 'kyc_status' };
  const sortField = allowedSortFields[String(query.sortBy || 'created_at')] || 'created_at';
  const direction = String(query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const hasPagination = query.page !== undefined || query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10);
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 500) : 50;
  let driverQuery = Driver.find(filter)
    .select(DRIVER_PROJECTION)
    .sort({ [sortField]: direction, _id: direction });
  if (hasPagination) driverQuery = driverQuery.skip((page - 1) * limit).limit(limit);
  const drivers = await driverQuery.lean();

  const managerIds = [...new Set(drivers.map((driver) => driver.assigned_unit_manager_id ?? driver.assigned_unit_id).filter(Boolean).map(String))];
  const managers = managerIds.length ? await Admin.find({ _id: { $in: managerIds } }).select('_id full_name').lean() : [];
  const managerNames = new Map(managers.map((manager) => [String(manager._id), manager.full_name]));

  return drivers.map((driver) => ({
    id: String(driver._id),
    user_code: driver.user_code,
    full_name: driver.full_name,
    email: driver.email,
    gender: driver.gender ?? null,
    mobile_number: driver.mobile_number ?? null,
    kyc_status: driver.kyc_status ?? 'PENDING',
    tcaccept: Boolean(driver.tcaccept),
    status: driver.status,
    joined_at: driver.joined_at,
    assigned_unit_id: driver.assigned_unit_id ? String(driver.assigned_unit_id) : (driver.assigned_unit_manager_id ? String(driver.assigned_unit_manager_id) : null),
    assigned_unit_manager_id: driver.assigned_unit_manager_id ? String(driver.assigned_unit_manager_id) : (driver.assigned_unit_id ? String(driver.assigned_unit_id) : null),
    assigned_unit_manager_name: (driver.assigned_unit_manager_id ?? driver.assigned_unit_id) ? managerNames.get(String(driver.assigned_unit_manager_id ?? driver.assigned_unit_id)) ?? null : null,
  }));
}
