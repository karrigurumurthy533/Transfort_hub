import mongoose from 'mongoose';
import { Driver, Upload } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';
import { fetchAllDriversDetails, fetchSingleDriverDetails } from '../utils/driverDetails.js';

const REVIEW_STATUSES = ['UNDER_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'];

export const getDrivers = asyncHandler(async (req, res) => {
  const requestedDriverId =
    req.params.driverId || req.query.driverId || req.query.driver_id || req.query.id;

  if (requestedDriverId) {
    const driver = await fetchSingleDriverDetails(String(requestedDriverId));
    res.json({ driver });
    return;
  }

  const drivers = await fetchAllDriversDetails(req.query);
  res.json({ drivers });
});

export const reviewDriverKyc = asyncHandler(async (req, res) => {
  const { driverId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(driverId)) {
    throw new ApiError(400, 'driverId must be a valid MongoDB id');
  }

  const status = String(req.body?.status || req.body?.action || '').trim().toUpperCase();
  if (!REVIEW_STATUSES.includes(status)) {
    throw new ApiError(400, `status must be one of: ${REVIEW_STATUSES.join(', ')}`);
  }

  const rawNote = req.body?.reason ?? req.body?.remarks ?? '';
  if (typeof rawNote !== 'string' || rawNote.trim().length > 2000) {
    throw new ApiError(400, 'reason/remarks must be a string up to 2000 characters');
  }
  const note = rawNote.trim();
  if (['REJECTED', 'NEEDS_CORRECTION'].includes(status) && !note) {
    throw new ApiError(400, `reason is required when status is ${status}`);
  }

  const driver = await Driver.findById(driverId);
  if (!driver) {
    throw new ApiError(404, 'Driver not found');
  }

  const now = new Date();
  driver.kyc_status = status;
  driver.kyc_remarks = note || null;
  driver.kyc_reviewed_by = req.authUser.id;
  driver.kyc_reviewed_at = now;
  if (status === 'APPROVED' && driver.registration_step === 'DOCUMENTS_SUBMITTED') {
    driver.registration_step = 'KYC_APPROVED';
  }
  if (status !== 'UNDER_REVIEW') {
    for (const document of driver.documents) {
      document.verification_status = status;
      document.rejection_reason = status === 'APPROVED' ? null : note || null;
      document.verified_by = req.authUser.id;
      document.verified_at = now;
    }
  }

  const tasks = [
    driver.save(),
    recordAuditLog({
      actorUserId: req.authUser.id,
      action: `ADMIN_DRIVER_KYC_${status}`,
      entityType: 'Driver',
      entityId: driver._id,
      metadata: { user_code: driver.user_code, status, remarks: driver.kyc_remarks },
    }),
  ];

  if (status !== 'UNDER_REVIEW') {
    tasks.push(
      Upload.updateMany(
        { user_id: driver._id },
        {
          $set: {
            verification_status: status,
            rejection_reason: status === 'APPROVED' ? null : note,
            verified_by: req.authUser.id,
            verified_at: now,
          },
        },
      ),
    );
  }

  await Promise.all(tasks);

  res.json({
    message: `Driver KYC updated to ${status}.`,
    driver: {
      id: String(driver._id),
      user_code: driver.user_code,
      full_name: driver.full_name,
      email: driver.email,
      kyc_status: driver.kyc_status,
      kyc_remarks: driver.kyc_remarks,
      kyc_reviewed_at: driver.kyc_reviewed_at,
    },
  });
});
