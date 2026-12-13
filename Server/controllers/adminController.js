import mongoose from 'mongoose';
import { Driver, Upload } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';

const REVIEW_STATUSES = ['UNDER_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'];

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

export const reviewDriverDocument = asyncHandler(async (req, res) => {
  const { driverId, documentId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(driverId) || !mongoose.Types.ObjectId.isValid(documentId)) {
    throw new ApiError(400, 'driverId and documentId must be valid MongoDB ids');
  }
  const status = String(req.body?.status || '').trim().toUpperCase();
  if (!['APPROVED', 'REJECTED', 'NEEDS_CORRECTION'].includes(status)) {
    throw new ApiError(400, 'status must be APPROVED, REJECTED, or NEEDS_CORRECTION');
  }
  const rawReason = req.body?.reason ?? '';
  if (typeof rawReason !== 'string' || rawReason.trim().length > 2000) {
    throw new ApiError(400, 'reason must be a string up to 2000 characters');
  }
  const reason = rawReason.trim();
  if (status !== 'APPROVED' && !reason) throw new ApiError(400, 'reason is required when a document is not approved');

  const document = await Upload.findOne({ _id: documentId, user_id: driverId });
  if (!document) throw new ApiError(404, 'Driver document not found');
  const now = new Date();
  document.verification_status = status;
  document.rejection_reason = status === 'APPROVED' ? null : reason;
  document.verified_by = req.authUser.id;
  document.verified_at = now;
  await document.save();
  await recordAuditLog({
    actorUserId: req.authUser.id,
    action: `DRIVER_DOCUMENT_${status}`,
    entityType: 'Upload',
    entityId: document._id,
    metadata: { driver_id: driverId, document_type: document.document_type, file_name: document.file_name },
  });
  res.json({
    message: `Document ${status.toLowerCase()}`,
    document: {
      id: String(document._id), document_type: document.document_type,
      verification_status: document.verification_status, rejection_reason: document.rejection_reason,
      verified_at: document.verified_at,
    },
  });
});
