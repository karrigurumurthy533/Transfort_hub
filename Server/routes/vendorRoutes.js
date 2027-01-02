import { Router } from 'express';
import multer from 'multer';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import ApiError from '../utils/ApiError.js';
import {
  acceptVendorDispatch, createVendorDispatch, getVendorDispatchDetails, getVendorProfile,
  assignVendorUnitManager, listVendorDispatches, listVendors, registerVendor, resubmitVendorDocuments, reviewVendorKyc, startVendorDelivery,
  sendVendorRegistrationOtp, uploadVendorInvoice, uploadVendorSignedInvoice,
  verifyVendorRegistrationOtp, vendorSignOut,
} from '../controllers/vendorController.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { files: 10, fileSize: 10 * 1024 * 1024, fields: 30, fieldSize: 1024 * 1024 }, fileFilter(_req, file, cb) {
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype)) return cb(new ApiError(400, 'Documents must be PDF, JPG, or PNG files'));
  cb(null, true);
} });
function handleUpload(fields, supported) { return (req, res, next) => upload.fields(fields)(req, res, error => { if (!error) return next(); if (error instanceof multer.MulterError) return next(new ApiError(400, error.code === 'LIMIT_FILE_SIZE' ? 'Each document must be 10 MB or smaller' : `Invalid upload fields. Supported fields: ${supported}`)); next(error); }); }
const registrationUpload = handleUpload([
  { name: 'aadhaar_card', maxCount: 1 }, { name: 'pan_card', maxCount: 1 }, { name: 'gst_certificate', maxCount: 1 }, { name: 'business_registration', maxCount: 1 }, { name: 'address_proof', maxCount: 1 }, { name: 'bank_proof', maxCount: 1 }, { name: 'other_documents', maxCount: 4 },
], 'aadhaar_card, pan_card, gst_certificate, business_registration, address_proof, bank_proof, other_documents');
const dispatchUpload = handleUpload([{ name: 'dispatch_pdf', maxCount: 1 }], 'dispatch_pdf');
const invoiceUpload = handleUpload([{ name: 'invoice', maxCount: 1 }], 'invoice');
const signedInvoiceUpload = handleUpload([{ name: 'signed_invoice', maxCount: 1 }], 'signed_invoice');

router.post('/register', registrationUpload, registerVendor);
router.post('/sendRegistrationOtp', sendVendorRegistrationOtp);
router.post('/verifyRegistrationOtp', verifyVendorRegistrationOtp);
router.get('/profile', authenticate, authorizeRoles('vendor'), getVendorProfile);
router.post('/signout', authenticate, authorizeRoles('vendor'), vendorSignOut);
router.post('/documents', authenticate, authorizeRoles('vendor'), registrationUpload, resubmitVendorDocuments);
router.get('/list', authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager'), listVendors);
router.patch('/:vendorId/assignUnitManager', authenticate, authorizeRoles('admin', 'project_manager'), assignVendorUnitManager);
router.patch('/:vendorId/kyc', authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager'), reviewVendorKyc);

router.post('/dispatches', authenticate, authorizeRoles('admin'), dispatchUpload, createVendorDispatch);
router.get('/dispatches', authenticate, authorizeRoles('vendor', 'admin', 'project_manager', 'unit_manager'), listVendorDispatches);
router.get('/dispatches/:dispatchId', authenticate, authorizeRoles('vendor', 'admin', 'project_manager', 'unit_manager'), getVendorDispatchDetails);
router.post('/dispatches/:dispatchId/accept', authenticate, authorizeRoles('vendor'), acceptVendorDispatch);
router.post('/dispatches/:dispatchId/invoice', authenticate, authorizeRoles('vendor'), invoiceUpload, uploadVendorInvoice);
router.post('/dispatches/:dispatchId/start-delivery', authenticate, authorizeRoles('vendor'), startVendorDelivery);
router.post('/dispatches/:dispatchId/signed-invoice', authenticate, authorizeRoles('vendor'), signedInvoiceUpload, uploadVendorSignedInvoice);

export default router;
