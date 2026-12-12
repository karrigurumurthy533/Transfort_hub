import mongoose from 'mongoose';
import { Attendance, Driver, Leave, Upload, Vehicle } from '../models/index.js';
import ApiError from './ApiError.js';

export const KYC_STATUSES = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'];

const DRIVER_PROJECTION =
  'user_code full_name email gender role mobile_number full_address date_of_birth license_number license_expiry tcaccept signature_url kyc_status kyc_remarks kyc_reviewed_by kyc_reviewed_at status joined_at created_at updated_at';

const UPLOAD_PROJECTION =
  'user_id document_type file_name mime_type storage_path verification_status rejection_reason verified_at created_at updated_at';

const VEHICLE_PROJECTION =
  'driver_id vehicle_number vehicle_type rc_document_url rc_file_name rc_mime_type status created_at updated_at';

export function currentIndiaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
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
    license_number: user.license_number ?? null,
    license_expiry: user.license_expiry ?? null,
    tcaccept: Boolean(user.tcaccept),
    signature_url: user.signature_url ?? null,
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
    driver_id: String(vehicle.driver_id),
    vehicle_number: vehicle.vehicle_number,
    vehicle_type: vehicle.vehicle_type ?? null,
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
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}

function buildDriverProfilePayload({
  user,
  uploads,
  vehicle,
  todayAttendance,
  totalAttendanceDays,
  leaveSummary,
}) {
  const formattedDocuments = uploads.map(documentView);
  const documentsByType = {};
  for (const doc of formattedDocuments) {
    documentsByType[doc.document_type] = doc;
  }

  return {
    user: driverUserView(user, documentsByType.profile_photo?.url ?? null),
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

  const [user, uploads, vehicle, todayAttendance, totalAttendanceDays, leaveCounts] =
    await Promise.all([
      Driver.findById(objectId).select(DRIVER_PROJECTION).lean(),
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

  const leaveSummary = { total: 0, pending: 0, approved: 0, rejected: 0 };
  for (const row of leaveCounts) {
    if (row._id in leaveSummary) {
      leaveSummary[row._id] = row.count;
      leaveSummary.total += row.count;
    }
  }

  return buildDriverProfilePayload({
    user,
    uploads,
    vehicle,
    todayAttendance,
    totalAttendanceDays,
    leaveSummary,
  });
}

export function buildDriverFilter(query = {}) {
  const filter = {};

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

export async function fetchAllDriversDetails(query = {}) {
  const filter = buildDriverFilter(query);
  const rawLimit = Number(query.limit);
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 500) : 200;

  const drivers = await Driver.find(filter)
    .select(DRIVER_PROJECTION)
    .sort({ created_at: -1 })
    .limit(limit)
    .lean();

  if (!drivers.length) {
    return [];
  }

  const driverIds = drivers.map((driver) => driver._id);
  const today = currentIndiaDate();

  const [uploads, vehicles, todayAttendances, attendanceTotals, leaveCounts] = await Promise.all([
    Upload.find({ user_id: { $in: driverIds } })
      .select(UPLOAD_PROJECTION)
      .sort({ document_type: 1 })
      .lean(),
    Vehicle.find({ driver_id: { $in: driverIds } }).select(VEHICLE_PROJECTION).lean(),
    Attendance.find({ driver_id: { $in: driverIds }, attendance_date: today }).lean(),
    Attendance.aggregate([
      { $match: { driver_id: { $in: driverIds } } },
      { $group: { _id: '$driver_id', count: { $sum: 1 } } },
    ]),
    Leave.aggregate([
      { $match: { driver_id: { $in: driverIds } } },
      { $group: { _id: { driver_id: '$driver_id', status: '$status' }, count: { $sum: 1 } } },
    ]),
  ]);

  const uploadsByDriver = new Map();
  for (const upload of uploads) {
    const key = String(upload.user_id);
    if (!uploadsByDriver.has(key)) uploadsByDriver.set(key, []);
    uploadsByDriver.get(key).push(upload);
  }

  const vehicleByDriver = new Map(vehicles.map((item) => [String(item.driver_id), item]));
  const todayAttendanceByDriver = new Map(
    todayAttendances.map((item) => [String(item.driver_id), item]),
  );
  const attendanceTotalByDriver = new Map(
    attendanceTotals.map((item) => [String(item._id), item.count]),
  );

  const leaveSummaryByDriver = new Map();
  for (const row of leaveCounts) {
    const key = String(row._id.driver_id);
    if (!leaveSummaryByDriver.has(key)) {
      leaveSummaryByDriver.set(key, { total: 0, pending: 0, approved: 0, rejected: 0 });
    }
    const summary = leaveSummaryByDriver.get(key);
    if (row._id.status in summary) {
      summary[row._id.status] = row.count;
      summary.total += row.count;
    }
  }

  return drivers.map((driver) => {
    const key = String(driver._id);
    return buildDriverProfilePayload({
      user: driver,
      uploads: uploadsByDriver.get(key) || [],
      vehicle: vehicleByDriver.get(key) || null,
      todayAttendance: todayAttendanceByDriver.get(key) || null,
      totalAttendanceDays: attendanceTotalByDriver.get(key) || 0,
      leaveSummary: leaveSummaryByDriver.get(key) || {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
      },
    });
  });
}
