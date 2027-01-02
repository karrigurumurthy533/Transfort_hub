import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { Admin, Session, Vendor, VendorDispatch } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getUploadedFiles, validateUploadedFileSignature, uploadBufferToCloudinary, deleteCloudinaryAssets } from '../utils/upload.js';

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const VENDOR_OTP_TTL_MS = 5 * 60 * 1000;
const REQUIRED_KYC = ['aadhaar_card', 'pan_card'];
const OPTIONAL_KYC = ['gst_certificate', 'business_registration', 'address_proof', 'bank_proof'];
const registrationOtpRequests = new Map();
const registrationTokens = new Map();
function required(value, name) { if (typeof value !== 'string' || !value.trim()) throw new ApiError(400, `${name} is required`); return value.trim(); }
function normalizeVendorMobile(value) {
  const phone = required(value, 'mobile_number');
  if (!/^[+()\d\s-]+$/.test(phone)) throw new ApiError(400, 'mobile_number must contain only digits and phone separators');
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) throw new ApiError(400, 'mobile_number must contain 7 to 15 digits');
  return digits;
}
function ensureOtpDevelopment() { if (env.nodeEnv !== 'development') throw new ApiError(503, 'SMS OTP delivery and verification are not configured'); }
function viewVendor(v) { return { id: String(v._id), user_code: v.user_code, role: 'vendor', full_name: v.full_name, business_name: v.business_name || null, contact_name: v.contact_name || v.full_name, email: v.email, mobile_number: v.mobile_number, business_type: v.business_type || null, gstin: v.gstin || null, pan_number: v.pan_number || null, full_address: v.full_address || null, assigned_unit_manager_id: v.assigned_unit_manager_id ? String(v.assigned_unit_manager_id) : null, kyc_status: v.kyc_status, kyc_remarks: v.kyc_remarks, kyc_reviewed_by: v.kyc_reviewed_by ? String(v.kyc_reviewed_by) : null, kyc_reviewed_at: v.kyc_reviewed_at, status: v.status, documents: v.documents.map(d => ({ id: String(d._id), document_type: d.document_type, file_name: d.file_name, mime_type: d.mime_type, url: d.storage_path, uploaded_at: d.uploaded_at })), created_at: v.created_at }; }
function dispatchView(d) { return { id: String(d._id), title: d.title, source_file_name: d.source_file_name, source_mime_type: d.source_mime_type, pdf_url: d.storage_path, status: d.status, accepted_vendor_id: d.accepted_vendor_id ? String(d.accepted_vendor_id) : null, accepted_at: d.accepted_at, invoice: d.invoice ? { ...d.invoice, url: d.invoice.storage_path } : null, signed_invoice: d.signed_invoice ? { ...d.signed_invoice, url: d.signed_invoice.storage_path } : null, created_at: d.created_at }; }
async function inReviewerScope(admin, vendor) {
  if (admin.role === 'admin') return true;
  if (admin.role === 'unit_manager') return String(vendor.assigned_unit_manager_id || '') === String(admin._id);
  if (admin.role === 'project_manager') {
    if (!vendor.assigned_unit_manager_id) return false;
    return Boolean(await Admin.exists({ _id: vendor.assigned_unit_manager_id, role: 'unit_manager', created_by: admin._id }));
  }
  return false;
}
async function putFile(file, folder, publicId) {
  if (!file) throw new ApiError(400, 'document file is required');
  await validateUploadedFileSignature(file);
  const asset = await uploadBufferToCloudinary(file.buffer, file.mimetype, folder, publicId);
  return { file_name: file.originalname.replaceAll('\\', '/').split('/').pop(), mime_type: file.mimetype, storage_path: asset.secure_url, cloudinary_public_id: asset.public_id };
}

export const registerVendor = asyncHandler(async (req, res) => {
  const files = getUploadedFiles(req); const assets = [];
  try {
    const b = req.body || {}; const fullName = required(b.full_name, 'full_name');
    const email = required(b.email, 'email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'email must be valid');
    const registrationToken = required(b.registration_token, 'registration_token');
    const verifiedPhone = registrationTokens.get(registrationToken);
    if (!verifiedPhone || verifiedPhone.expires_at <= Date.now()) throw new ApiError(401, 'Verify a mobile number with a fresh registration OTP before submitting vendor details');
    if (files.reduce((n, f) => n + f.size, 0) > 20 * 1024 * 1024) throw new ApiError(413, 'Total KYC upload size must be 20 MB or smaller');
    let assignedUnitManagerId = null;
    if (b.assigned_unit_manager_id) {
      if (!/^[a-f\d]{24}$/i.test(String(b.assigned_unit_manager_id))) throw new ApiError(400, 'assigned_unit_manager_id must be a valid MongoDB id');
      const manager = await Admin.findOne({ _id: b.assigned_unit_manager_id, role: 'unit_manager', status: 'active' }).select('_id');
      if (!manager) throw new ApiError(400, 'assigned_unit_manager_id must refer to an active unit manager');
      assignedUnitManagerId = manager._id;
    }
    const uploads = [];
    for (const type of REQUIRED_KYC) {
      const file = req.files?.[type]?.[0];
      if (!file) throw new ApiError(400, `${type} document is required`);
      const item = await putFile(file, `transforthub/vendors/${type}`, `vendor-${Date.now()}-${type}-${randomBytes(5).toString('hex')}`);
      assets.push({ public_id: item.cloudinary_public_id, resource_type: item.mime_type === 'application/pdf' ? 'raw' : 'image' }); uploads.push({ document_type: type, ...item });
    }
    for (const type of OPTIONAL_KYC) {
      const file = req.files?.[type]?.[0];
      if (!file) continue;
      const item = await putFile(file, `transforthub/vendors/${type}`, `vendor-${Date.now()}-${type}-${randomBytes(5).toString('hex')}`);
      assets.push({ public_id: item.cloudinary_public_id, resource_type: item.mime_type === 'application/pdf' ? 'raw' : 'image' }); uploads.push({ document_type: type, ...item });
    }
    for (const file of req.files?.other_documents || []) {
      const item = await putFile(file, 'transforthub/vendors/other-documents', `vendor-${Date.now()}-other-${randomBytes(5).toString('hex')}`);
      assets.push({ public_id: item.cloudinary_public_id, resource_type: item.mime_type === 'application/pdf' ? 'raw' : 'image' }); uploads.push({ document_type: 'other_document', ...item });
    }
    const vendor = await Vendor.create({ user_code: `VND-${randomBytes(5).toString('hex').toUpperCase()}`, role: 'vendor', full_name: fullName, business_name: String(b.business_name || '').trim(), contact_name: fullName, email, mobile_number: verifiedPhone.mobile_number, business_type: String(b.business_type || '').trim(), gstin: String(b.gstin || '').trim().toUpperCase(), pan_number: String(b.pan_number || '').trim().toUpperCase(), full_address: String(b.full_address || '').trim(), assigned_unit_manager_id: assignedUnitManagerId, documents: uploads, kyc_status: 'PENDING' });
    registrationTokens.delete(registrationToken);
    res.status(201).json({ message: 'Vendor registered. KYC documents are pending review.', vendor: viewVendor(vendor) });
  } catch (e) { await deleteCloudinaryAssets(assets); if (e?.code === 11000) throw new ApiError(409, 'Vendor email is already registered'); throw e; }
});

export const sendVendorRegistrationOtp = asyncHandler(async (req, res) => {
  ensureOtpDevelopment(); const digits = normalizeVendorMobile(req.body?.mobile_number);
  registrationOtpRequests.set(digits, Date.now() + VENDOR_OTP_TTL_MS);
  res.json({ message: 'Enter the one-time code to continue registration or sign in.', expires_in_seconds: VENDOR_OTP_TTL_MS / 1000, preview_otp: '111111', delivery: 'development_preview_only' });
});

export const verifyVendorRegistrationOtp = asyncHandler(async (req, res) => {
  ensureOtpDevelopment(); const digits = normalizeVendorMobile(req.body?.mobile_number); const otp = required(req.body?.otp, 'otp'); const expiresAt = registrationOtpRequests.get(digits);
  if (!expiresAt || Date.now() > expiresAt || !/^\d{6}$/.test(otp) || otp !== '111111') { if (expiresAt && Date.now() > expiresAt) registrationOtpRequests.delete(digits); throw new ApiError(401, 'Invalid or expired one-time code'); }
  registrationOtpRequests.delete(digits);
  const vendors = (await Vendor.find({})).filter(v => v.mobile_number.replace(/\D/g, '') === digits);
  if (vendors.length > 1) throw new ApiError(409, 'This mobile number is linked to more than one vendor account');
  if (vendors.length === 1) {
    const vendor = vendors[0];
    if (vendor.status !== 'active') throw new ApiError(403, 'Vendor account is inactive');
    if (!env.jwtSecret) throw new ApiError(500, 'JWT_SECRET is not configured');
    const token = jwt.sign({ role: 'vendor' }, env.jwtSecret, { algorithm: 'HS256', subject: String(vendor._id), issuer: 'transforthub-api', audience: 'transforthub-client', expiresIn: '7d' });
    const sessionExpiresAt = new Date(Date.now() + SESSION_MS);
    await Session.create({ user_id: vendor._id, role: 'vendor', account_model: 'Vendor', token_hash: createHash('sha256').update(token).digest('hex'), expires_at: sessionExpiresAt });
    return res.json({ message: 'Mobile verified. Signed in successfully.', flow: 'login', token_type: 'Bearer', access_token: token, expires_at: sessionExpiresAt.toISOString(), user: viewVendor(vendor) });
  }
  const registrationToken = randomBytes(32).toString('hex'); registrationTokens.set(registrationToken, { digits, mobile_number: String(req.body.mobile_number).trim(), expires_at: Date.now() + VENDOR_OTP_TTL_MS });
  res.json({ message: 'Mobile verified. Submit vendor details and KYC documents next.', flow: 'registration', registration_token: registrationToken, expires_in_seconds: VENDOR_OTP_TTL_MS / 1000 });
});

export const getVendorProfile = asyncHandler(async (req, res) => { const vendor = await Vendor.findById(req.authUser.id); if (!vendor) throw new ApiError(404, 'Vendor not found'); res.json({ vendor: viewVendor(vendor) }); });
export const vendorSignOut = asyncHandler(async (req, res) => {
  await Session.updateOne({ token_hash: req.authTokenHash, user_id: req.authUser.id, account_model: 'Vendor', revoked_at: null }, { $set: { revoked_at: new Date() } });
  res.json({ message: 'Signed out successfully' });
});

export const listVendors = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.kyc_status) filter.kyc_status = String(req.query.kyc_status).toUpperCase();
  if (req.authUser.role === 'unit_manager') filter.assigned_unit_manager_id = req.authUser.id;
  if (req.authUser.role === 'project_manager') { const ids = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id'); filter.assigned_unit_manager_id = { $in: ids }; }
  const vendors = await Vendor.find(filter).sort({ created_at: -1 }).limit(500);
  res.json({ vendors: vendors.map(viewVendor), count: vendors.length });
});

export const reviewVendorKyc = asyncHandler(async (req, res) => {
  const status = String(req.body?.status || '').toUpperCase(); if (!['APPROVED','REJECTED','NEEDS_CORRECTION','UNDER_REVIEW'].includes(status)) throw new ApiError(400, 'status must be APPROVED, REJECTED, NEEDS_CORRECTION, or UNDER_REVIEW');
  const vendor = await Vendor.findById(req.params.vendorId); if (!vendor) throw new ApiError(404, 'Vendor not found');
  const reviewer = await Admin.findById(req.authUser.id);
  if (!reviewer || !await inReviewerScope(reviewer, vendor)) throw new ApiError(403, 'Vendor is outside your review hierarchy');
  const remarks = typeof req.body?.remarks === 'string' ? req.body.remarks.trim().slice(0, 2000) : '';
  if (['REJECTED','NEEDS_CORRECTION'].includes(status) && !remarks) throw new ApiError(400, 'remarks are required when rejecting KYC or requesting corrections');
  if (status === 'APPROVED') { const types = new Set(vendor.documents.map(d => d.document_type)); const missing = REQUIRED_KYC.filter(type => !types.has(type)); if (missing.length) throw new ApiError(409, `Required KYC documents are missing: ${missing.join(', ')}`); }
  vendor.kyc_status = status; vendor.kyc_remarks = remarks || null; vendor.kyc_reviewed_by = req.authUser.id; vendor.kyc_reviewed_at = new Date(); await vendor.save();
  res.json({ message: `Vendor KYC ${status.toLowerCase().replace('_',' ')}.`, vendor: viewVendor(vendor) });
});

export const assignVendorUnitManager = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.vendorId); if (!vendor) throw new ApiError(404, 'Vendor not found');
  const managerId = req.body?.unit_manager_id;
  if (managerId === undefined || managerId === null || (typeof managerId === 'string' && !managerId.trim())) {
    if (req.authUser.role === 'project_manager' && vendor.assigned_unit_manager_id) {
      const withinScope = await Admin.exists({ _id: vendor.assigned_unit_manager_id, role: 'unit_manager', created_by: req.authUser.id });
      if (!withinScope) throw new ApiError(403, 'You can unassign only vendors currently assigned to your unit managers');
    }
    vendor.assigned_unit_manager_id = null;
    await vendor.save();
    return res.json({ message: 'Vendor is unassigned from a Unit Manager.', vendor: viewVendor(vendor) });
  }
  if (typeof managerId !== 'string') throw new ApiError(400, 'unit_manager_id must be a valid MongoDB id or null');
  if (!/^[a-f\d]{24}$/i.test(managerId)) throw new ApiError(400, 'unit_manager_id must be a valid MongoDB id');
  const manager = await Admin.findOne({ _id: managerId, role: 'unit_manager', status: 'active' });
  if (!manager) throw new ApiError(404, 'Active unit manager not found');
  if (req.authUser.role === 'project_manager' && String(manager.created_by || '') !== req.authUser.id) throw new ApiError(403, 'You can assign vendors only to your unit managers');
  vendor.assigned_unit_manager_id = manager._id; await vendor.save();
  res.json({ message: 'Vendor assigned to unit manager.', vendor: viewVendor(vendor) });
});

export const resubmitVendorDocuments = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.authUser.id); if (!vendor) throw new ApiError(404, 'Vendor not found');
  const files = getUploadedFiles(req); if (!files.length) throw new ApiError(400, 'Upload at least one KYC document');
  if (files.reduce((n, file) => n + file.size, 0) > 20 * 1024 * 1024) throw new ApiError(413, 'Total KYC upload size must be 20 MB or smaller');
  const assets = []; const oldAssets = []; const replacements = [];
  try {
    for (const type of [...REQUIRED_KYC, ...OPTIONAL_KYC]) {
      const file = req.files?.[type]?.[0]; if (!file) continue;
      const item = await putFile(file, `transforthub/vendors/${type}`, `vendor-${vendor._id}-${type}-${Date.now()}-${randomBytes(4).toString('hex')}`);
      assets.push({ public_id: item.cloudinary_public_id, resource_type: item.mime_type === 'application/pdf' ? 'raw' : 'image' });
      replacements.push({ document_type: type, ...item, uploaded_at: new Date() });
    }
    for (const file of req.files?.other_documents || []) {
      const item = await putFile(file, 'transforthub/vendors/other-documents', `vendor-${vendor._id}-other-${Date.now()}-${randomBytes(4).toString('hex')}`);
      assets.push({ public_id: item.cloudinary_public_id, resource_type: item.mime_type === 'application/pdf' ? 'raw' : 'image' });
      replacements.push({ document_type: 'other_document', ...item, uploaded_at: new Date() });
    }
    for (const item of replacements) {
      if (item.document_type === 'other_document') { vendor.documents.push(item); continue; }
      const previous = vendor.documents.find(d => d.document_type === item.document_type);
      if (previous?.cloudinary_public_id) oldAssets.push({ public_id: previous.cloudinary_public_id, resource_type: previous.mime_type === 'application/pdf' ? 'raw' : 'image' });
      vendor.documents = vendor.documents.filter(d => d.document_type !== item.document_type); vendor.documents.push(item);
    }
    vendor.kyc_status = 'PENDING'; vendor.kyc_remarks = null; vendor.kyc_reviewed_by = null; vendor.kyc_reviewed_at = null;
    await vendor.save(); void deleteCloudinaryAssets(oldAssets);
    res.json({ message: 'KYC documents resubmitted for review.', vendor: viewVendor(vendor) });
  } catch (error) { await deleteCloudinaryAssets(assets); throw error; }
});

export const createVendorDispatch = asyncHandler(async (req, res) => {
  const file = req.files?.dispatch_pdf?.[0]; if (!file || file.mimetype !== 'application/pdf') throw new ApiError(400, 'dispatch_pdf must be a PDF');
  await validateUploadedFileSignature(file); const title = required(req.body?.title, 'title'); const asset = await uploadBufferToCloudinary(file.buffer, file.mimetype, 'transforthub/vendor-dispatches', `dispatch-${Date.now()}-${randomBytes(6).toString('hex')}`);
  const dispatch = await VendorDispatch.create({ title, source_file_name: file.originalname, source_mime_type: file.mimetype, storage_path: asset.secure_url, cloudinary_public_id: asset.public_id, uploaded_by: req.authUser.id });
  res.status(201).json({ message: 'Dispatch PDF is available to KYC-approved vendors.', dispatch: dispatchView(dispatch) });
});

export const listVendorDispatches = asyncHandler(async (req, res) => {
  let filter = req.authUser.role === 'vendor' ? { $or: [{ status: 'OPEN' }, { accepted_vendor_id: req.authUser.id }] } : {};
  if (req.authUser.role === 'unit_manager') {
    const vendorIds = await Vendor.find({ assigned_unit_manager_id: req.authUser.id }).distinct('_id');
    filter = { accepted_vendor_id: { $in: vendorIds } };
  }
  if (req.authUser.role === 'project_manager') {
    const unitIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    const vendorIds = await Vendor.find({ assigned_unit_manager_id: { $in: unitIds } }).distinct('_id');
    filter = { accepted_vendor_id: { $in: vendorIds } };
  }
  if (req.query.status) filter.status = String(req.query.status).toUpperCase();
  const items = await VendorDispatch.find(filter).sort({ created_at: -1 }).limit(500);
  const vendorIds = [...new Set(items.map(item => item.accepted_vendor_id).filter(Boolean).map(String))];
  const vendors = await Vendor.find({ _id: { $in: vendorIds } });
  const vendorById = new Map(vendors.map(v => [String(v._id), viewVendor(v)]));
  res.json({ dispatches: items.map(item => ({ ...dispatchView(item), accepted_vendor: item.accepted_vendor_id ? vendorById.get(String(item.accepted_vendor_id)) ?? null : null })), count: items.length });
});

export const acceptVendorDispatch = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.authUser.id); if (!vendor || vendor.kyc_status !== 'APPROVED') throw new ApiError(403, 'Approved vendor KYC is required to accept dispatches');
  const dispatch = await VendorDispatch.findOneAndUpdate({ _id: req.params.dispatchId, status: 'OPEN', accepted_vendor_id: null }, { $set: { status: 'ACCEPTED', accepted_vendor_id: vendor._id, accepted_at: new Date() } }, { new: true });
  if (!dispatch) throw new ApiError(409, 'Dispatch is unavailable or has already been accepted');
  res.json({ message: 'Dispatch accepted. Your vendor details are now visible to admin.', dispatch: dispatchView(dispatch) });
});

async function uploadDispatchDocument(req, res, field, target, nextStatus) {
  const dispatch = await VendorDispatch.findById(req.params.dispatchId); if (!dispatch) throw new ApiError(404, 'Dispatch not found');
  if (String(dispatch.accepted_vendor_id || '') !== req.authUser.id) throw new ApiError(403, 'Only the vendor who accepted this dispatch can upload its documents');
  if (dispatch.status !== 'ACCEPTED' && !(target === 'signed_invoice' && dispatch.status === 'IN_PROGRESS')) throw new ApiError(409, 'This dispatch is not accepting this document');
  const file = req.files?.[field]?.[0]; const item = await putFile(file, `transforthub/vendor-dispatches/${target}`, `${target}-${dispatch._id}-${Date.now()}`);
  const old = dispatch[target]?.cloudinary_public_id ? [{ public_id: dispatch[target].cloudinary_public_id, resource_type: dispatch[target].mime_type === 'application/pdf' ? 'raw' : 'image' }] : [];
  dispatch[target] = { ...item, uploaded_at: new Date() }; if (target === 'signed_invoice') dispatch.status = nextStatus; await dispatch.save(); void deleteCloudinaryAssets(old);
  res.json({ message: target === 'invoice' ? 'Ramco invoice uploaded and visible to admin.' : 'Signed delivery invoice uploaded. Delivery proof is visible to admin.', dispatch: dispatchView(dispatch) });
}
export const uploadVendorInvoice = asyncHandler(async (req, res) => uploadDispatchDocument(req, res, 'invoice', 'invoice', 'IN_PROGRESS'));
export const uploadVendorSignedInvoice = asyncHandler(async (req, res) => uploadDispatchDocument(req, res, 'signed_invoice', 'signed_invoice', 'DELIVERED'));

export const startVendorDelivery = asyncHandler(async (req, res) => {
  const dispatch = await VendorDispatch.findOneAndUpdate({ _id: req.params.dispatchId, accepted_vendor_id: req.authUser.id, status: 'ACCEPTED', invoice: { $exists: true, $ne: null } }, { $set: { status: 'IN_PROGRESS' } }, { new: true });
  if (!dispatch) throw new ApiError(409, 'Upload the Ramco invoice before starting delivery, or this dispatch is not assigned to you');
  res.json({ message: 'Delivery started. Upload the customer-signed invoice after delivery.', dispatch: dispatchView(dispatch) });
});

export const getVendorDispatchDetails = asyncHandler(async (req, res) => {
  const dispatch = await VendorDispatch.findById(req.params.dispatchId); if (!dispatch) throw new ApiError(404, 'Dispatch not found');
  if (req.authUser.role === 'vendor' && String(dispatch.accepted_vendor_id || '') !== req.authUser.id && dispatch.status !== 'OPEN') throw new ApiError(404, 'Dispatch not found');
  if (req.authUser.role === 'unit_manager' || req.authUser.role === 'project_manager') {
    const vendor = dispatch.accepted_vendor_id ? await Vendor.findById(dispatch.accepted_vendor_id) : null;
    const reviewer = await Admin.findById(req.authUser.id);
    if (vendor && (!reviewer || !await inReviewerScope(reviewer, vendor))) throw new ApiError(404, 'Dispatch not found');
  }
  const response = { dispatch: dispatchView(dispatch) };
  if (req.authUser.role !== 'vendor' && dispatch.accepted_vendor_id) { const vendor = await Vendor.findById(dispatch.accepted_vendor_id); response.accepted_vendor = vendor ? viewVendor(vendor) : null; }
  res.json(response);
});
