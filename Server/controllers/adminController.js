import mongoose from 'mongoose';
import { Admin, Driver, Upload, Vehicle } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';
import { fetchBasicDriversList } from '../utils/driverDetails.js';
import { cleanupUploadedFiles, deleteCloudinaryAssets, getUploadedFile, uploadBufferToCloudinary, validateUploadedFileSignature } from '../utils/upload.js';

const REVIEW_STATUSES = ['UNDER_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'];

export const registerVehicle = asyncHandler(async (req, res) => {
  const file = getUploadedFile(req, 'vehicle_rc');
  const uploadedAssets = [];
  try {
    const vehicleNumber = String(req.body?.vehicle_number ?? '').trim().toUpperCase().replace(/\s+/g, '');
    if (vehicleNumber.length < 4 || vehicleNumber.length > 20 || !/^[A-Z0-9-]+$/.test(vehicleNumber)) {
      throw new ApiError(400, 'vehicle_number must be 4 to 20 alphanumeric/hyphen characters');
    }
    const vehicleType = String(req.body?.vehicle_type ?? '').trim();
    if (vehicleType.length > 60) throw new ApiError(400, 'vehicle_type must be at most 60 characters');
    const vehicleModel = String(req.body?.vehicle_model ?? '').trim();
    if (vehicleModel.length > 120) throw new ApiError(400, 'vehicle_model must be at most 120 characters');
    const ownerType = String(req.body?.owner_type ?? 'COMPANY').trim().toUpperCase();
    if (!['COMPANY', 'CEMENT_FACTORY'].includes(ownerType)) throw new ApiError(400, 'owner_type must be COMPANY or CEMENT_FACTORY');
    if (await Vehicle.exists({ vehicle_number: vehicleNumber })) throw new ApiError(409, 'vehicle_number is already registered');
    const driverId = String(req.body?.driver_id ?? '').trim();
    let driver = null;
    if (driverId) {
      if (!mongoose.Types.ObjectId.isValid(driverId)) throw new ApiError(400, 'driver_id must be a valid driver id');
      driver = await Driver.findOne({ _id: driverId, status: 'active' });
      if (!driver) throw new ApiError(404, 'Active driver not found');
      if (driver.kyc_status !== 'APPROVED') throw new ApiError(409, 'Driver KYC must be approved before assignment');
      if (await Vehicle.exists({ driver_id: driver._id, owner_type: ownerType === 'COMPANY' ? { $in: ['COMPANY', null] } : ownerType })) throw new ApiError(409, `Driver already has an assigned ${ownerType === 'CEMENT_FACTORY' ? 'cement factory' : 'company'} vehicle`);
      const verifiedDocuments = await Upload.find({
        user_id: driver._id,
        verification_status: 'APPROVED',
        document_type: { $in: ['driving_license', 'aadhaar', 'pan'] },
      }).distinct('document_type');
      if (!verifiedDocuments.includes('driving_license') || !verifiedDocuments.some((type) => ['aadhaar', 'pan'].includes(type))) {
        throw new ApiError(409, 'Driver must have an approved Driving License and ID proof before vehicle assignment');
      }
    }
    await validateUploadedFileSignature(file);
    const asset = await uploadBufferToCloudinary(file.buffer, file.mimetype, 'transforthub/vehicles/rc');
    uploadedAssets.push({ public_id: asset.public_id, resource_type: asset.resource_type });
    const vehicle = await Vehicle.create({
      driver_id: driver?._id ?? null,
      owner_type: ownerType,
      vehicle_number: vehicleNumber,
      vehicle_type: vehicleType || null,
      vehicle_model: vehicleModel || null,
      rc_document_url: asset.secure_url,
      rc_cloudinary_public_id: asset.public_id,
      rc_file_name: file.originalname.replaceAll('\\', '/').split('/').pop().slice(0, 255),
      rc_mime_type: file.mimetype,
      status: 'ACTIVE',
    });
    if (driver) {
      driver.registration_step = 'VEHICLE_REGISTERED';
      await driver.save();
    }
    void recordAuditLog({
      actorUserId: req.authUser.id,
      actorModel: 'Admin',
      action: ownerType === 'CEMENT_FACTORY' ? 'ADMIN_CEMENT_VEHICLE_REGISTERED' : 'ADMIN_VEHICLE_REGISTERED',
      entityType: 'Vehicle',
      entityId: vehicle._id,
      metadata: { vehicle_number: vehicle.vehicle_number, vehicle_model: vehicle.vehicle_model, owner_type: ownerType, driver_id: driver ? String(driver._id) : null },
    }).catch((error) => console.error('Vehicle audit log failed:', error));
    res.status(201).json({
      message: 'Vehicle registered and ready for assignment',
      vehicle: {
        id: String(vehicle._id), driver_id: driver ? String(driver._id) : null, driver_name: driver?.full_name ?? null,
        vehicle_number: vehicle.vehicle_number, vehicle_type: vehicle.vehicle_type, vehicle_model: vehicle.vehicle_model, owner_type: vehicle.owner_type,
        rc_document_url: vehicle.rc_document_url, rc_file_name: vehicle.rc_file_name,
        status: vehicle.status, created_at: vehicle.created_at,
      },
    });
  } catch (error) {
    await deleteCloudinaryAssets(uploadedAssets);
    await cleanupUploadedFiles([file]);
    if (error?.code === 11000) throw new ApiError(409, 'vehicle_number is already registered');
    throw error;
  }
});

export const listVehicles = asyncHandler(async (_req, res) => {
  const vehicles = await Vehicle.find().populate('driver_id', 'full_name user_code kyc_status').sort({ created_at: -1 }).lean();
  const summary = {
    total: vehicles.length,
    assigned: vehicles.filter((vehicle) => Boolean(vehicle.driver_id)).length,
    available: vehicles.filter((vehicle) => !vehicle.driver_id && vehicle.status === 'ACTIVE').length,
    maintenance: vehicles.filter((vehicle) => ['NEEDS_INSPECTION', 'OUT_OF_SERVICE'].includes(vehicle.status)).length,
  };
  res.json({ summary, vehicles: vehicles.map((vehicle) => ({
    id: String(vehicle._id), vehicle_number: vehicle.vehicle_number, owner_type: vehicle.owner_type,
    vehicle_model: vehicle.vehicle_model ?? null, vehicle_type: vehicle.vehicle_type ?? null,
    rc_document_url: vehicle.rc_document_url, rc_file_name: vehicle.rc_file_name,
    rc_mime_type: vehicle.rc_mime_type, status: vehicle.status,
    driver: vehicle.driver_id ? {
      id: String(vehicle.driver_id._id), full_name: vehicle.driver_id.full_name,
      user_code: vehicle.driver_id.user_code, kyc_status: vehicle.driver_id.kyc_status,
    } : null,
    created_at: vehicle.created_at,
  })) });
});

export const listDriversForVehicleAssignment = asyncHandler(async (req, res) => {
  const ownerType = String(req.query.owner_type ?? 'COMPANY').trim().toUpperCase();
  if (!['COMPANY', 'CEMENT_FACTORY'].includes(ownerType)) throw new ApiError(400, 'owner_type must be COMPANY or CEMENT_FACTORY');
  const [drivers, assignedDriverIds] = await Promise.all([
    Driver.find({ status: 'active' })
    .select('_id user_code full_name email gender mobile_number kyc_status status joined_at')
    .sort({ full_name: 1 })
    .lean(),
    Vehicle.distinct('driver_id', { driver_id: { $ne: null }, owner_type: ownerType === 'COMPANY' ? { $in: ['COMPANY', null] } : ownerType }),
  ]);
  const assignedDriverSet = new Set(assignedDriverIds.map(String));
  res.json({ drivers: drivers.map((driver) => ({
    id: String(driver._id), user_code: driver.user_code, full_name: driver.full_name,
    email: driver.email, gender: driver.gender ?? null, mobile_number: driver.mobile_number ?? null,
    kyc_status: driver.kyc_status, status: driver.status, joined_at: driver.joined_at,
    has_assigned_vehicle: assignedDriverSet.has(String(driver._id)),
  })) });
});

export const assignVehicleToDriver = asyncHandler(async (req, res) => {
  const { vehicleId } = req.params;
  const driverId = String(req.body?.driver_id ?? '').trim();
  if (!mongoose.Types.ObjectId.isValid(vehicleId)) throw new ApiError(400, 'vehicleId must be a valid MongoDB id');
  if (!mongoose.Types.ObjectId.isValid(driverId)) throw new ApiError(400, 'driver_id must be a valid driver id');
  const [vehicle, driver] = await Promise.all([
    Vehicle.findById(vehicleId),
    Driver.findOne({ _id: driverId, status: 'active' }),
  ]);
  if (!vehicle) throw new ApiError(404, 'Vehicle not found');
  if (vehicle.driver_id) throw new ApiError(409, 'Vehicle is already assigned to a driver');
  if (!driver) throw new ApiError(404, 'Active driver not found');
  if (driver.kyc_status !== 'APPROVED') throw new ApiError(409, 'Driver KYC must be approved before assignment');

  const verifiedDocuments = await Upload.find({
    user_id: driver._id,
    verification_status: 'APPROVED',
    document_type: { $in: ['driving_license', 'aadhaar', 'pan'] },
  }).distinct('document_type');
  if (!verifiedDocuments.includes('driving_license') || !verifiedDocuments.some((type) => ['aadhaar', 'pan'].includes(type))) {
    throw new ApiError(409, 'Driver must have an approved Driving License and ID proof before vehicle assignment');
  }
  if (await Vehicle.exists({ driver_id: driver._id, owner_type: vehicle.owner_type === 'CEMENT_FACTORY' ? 'CEMENT_FACTORY' : { $in: ['COMPANY', null] } })) throw new ApiError(409, `Driver already has an assigned ${vehicle.owner_type === 'CEMENT_FACTORY' ? 'cement factory' : 'company'} vehicle`);

  vehicle.driver_id = driver._id;
  try {
    await vehicle.save();
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, 'Driver already has an assigned vehicle');
    throw error;
  }
  driver.registration_step = 'VEHICLE_REGISTERED';
  await driver.save();
  void recordAuditLog({
    actorUserId: req.authUser.id,
    actorModel: 'Admin',
    action: 'ADMIN_VEHICLE_ASSIGNED',
    entityType: 'Vehicle',
    entityId: vehicle._id,
    metadata: { driver_id: String(driver._id), driver_name: driver.full_name, vehicle_number: vehicle.vehicle_number },
  }).catch((error) => console.error('Vehicle assignment audit log failed:', error));
  res.json({
    message: 'Vehicle assigned to driver successfully',
    vehicle: {
      id: String(vehicle._id), driver_id: String(driver._id), driver_name: driver.full_name,
      vehicle_number: vehicle.vehicle_number, vehicle_model: vehicle.vehicle_model,
      vehicle_type: vehicle.vehicle_type, owner_type: vehicle.owner_type, rc_document_url: vehicle.rc_document_url,
      rc_file_name: vehicle.rc_file_name, status: vehicle.status,
    },
  });
});

export const returnVehicleFromDriver = asyncHandler(async (req, res) => {
  const { vehicleId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(vehicleId)) throw new ApiError(400, 'vehicleId must be a valid MongoDB id');
  const previousVehicle = await Vehicle.findOneAndUpdate(
    { _id: vehicleId, driver_id: { $ne: null } },
    { $set: { driver_id: null } },
    { new: false },
  );
  if (!previousVehicle) {
    if (!await Vehicle.exists({ _id: vehicleId })) throw new ApiError(404, 'Vehicle not found');
    throw new ApiError(409, 'Vehicle is already unassigned');
  }
  const driver = await Driver.findById(previousVehicle.driver_id).select('full_name');
  void recordAuditLog({
    actorUserId: req.authUser.id,
    actorModel: 'Admin',
    action: 'ADMIN_VEHICLE_RETURNED',
    entityType: 'Vehicle',
    entityId: previousVehicle._id,
    metadata: { driver_id: String(previousVehicle.driver_id), driver_name: driver?.full_name, vehicle_number: previousVehicle.vehicle_number },
  }).catch((error) => console.error('Vehicle return audit log failed:', error));
  res.json({ message: 'Vehicle returned and made available for reassignment', vehicle_id: String(previousVehicle._id), driver_id: String(previousVehicle.driver_id) });
});

export const listProjectManagers = asyncHandler(async (req, res) => {
  const query = req.query;
  const filter = { role: 'project_manager' };
  const search = String(query.search ?? '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = ['full_name', 'user_code', 'email'].map((field) => ({ [field]: { $regex: escaped, $options: 'i' } }));
  }
  const sortFields = { full_name: 'full_name', user_code: 'user_code', joined_at: 'joined_at', status: 'status' };
  const sortField = sortFields[String(query.sortBy || 'full_name')] || 'full_name';
  const direction = String(query.sortOrder || 'asc').toLowerCase() === 'desc' ? -1 : 1;
  const hasPagination = query.page !== undefined || query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const parsedLimit = Number.parseInt(query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  let projectManagerQuery = Admin.find(filter).select('_id full_name user_code email status joined_at')
    .sort({ [sortField]: direction, _id: direction });
  if (hasPagination) projectManagerQuery = projectManagerQuery.skip((page - 1) * limit).limit(limit);
  const projectManagers = await projectManagerQuery.lean();
  res.json({ project_managers: projectManagers.map((manager) => ({
    id: String(manager._id), full_name: manager.full_name, user_code: manager.user_code, email: manager.email,
    status: manager.status, joined_at: manager.joined_at,
  })) });
});

export const getProjectManagerProfile = asyncHandler(async (req, res) => {
  const { projectManagerId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(projectManagerId)) {
    throw new ApiError(400, 'projectManagerId must be a valid MongoDB id');
  }
  const manager = await Admin.findOne({ _id: projectManagerId, role: 'project_manager' })
    .select('_id full_name user_code email gender mobile_number full_address status joined_at created_at updated_at')
    .lean();
  if (!manager) throw new ApiError(404, 'Project Manager not found');
  const unitManagerFilter = { role: 'unit_manager', created_by: manager._id };
  const [unitManagers, unitManagerCount] = await Promise.all([
    Admin.find(unitManagerFilter)
      .select('_id full_name user_code email status joined_at')
      .sort({ full_name: 1 })
      .lean(),
    Admin.countDocuments(unitManagerFilter),
  ]);
  res.json({
    project_manager: {
      id: String(manager._id), full_name: manager.full_name, user_code: manager.user_code,
      email: manager.email, gender: manager.gender ?? null, mobile_number: manager.mobile_number ?? null,
      full_address: manager.full_address ?? null, status: manager.status, joined_at: manager.joined_at,
      created_at: manager.created_at, updated_at: manager.updated_at,
    },
    unit_managers: unitManagers.map((unitManager) => ({
      id: String(unitManager._id), full_name: unitManager.full_name, user_code: unitManager.user_code,
      email: unitManager.email, status: unitManager.status, joined_at: unitManager.joined_at,
    })),
    unit_manager_count: unitManagerCount,
  });
});

export const listActiveUnitManagers = asyncHandler(async (req, res) => {
  const query = req.query;
  const filter = { role: 'unit_manager' };
  if (req.authUser.role === 'project_manager') filter.created_by = req.authUser.id;
  const search = String(query.search ?? '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = ['full_name', 'user_code', 'email'].map((field) => ({ [field]: { $regex: escaped, $options: 'i' } }));
  }
  const sortFields = { full_name: 'full_name', user_code: 'user_code', joined_at: 'joined_at', status: 'status' };
  const sortField = sortFields[String(query.sortBy || 'full_name')] || 'full_name';
  const direction = String(query.sortOrder || 'asc').toLowerCase() === 'desc' ? -1 : 1;
  const hasPagination = query.page !== undefined || query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const parsedLimit = Number.parseInt(query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  let unitManagerQuery = Admin.find(filter).select('_id full_name user_code email status joined_at')
    .sort({ [sortField]: direction, _id: direction });
  if (hasPagination) unitManagerQuery = unitManagerQuery.skip((page - 1) * limit).limit(limit);
  const unitManagers = await unitManagerQuery.lean();
  res.json({ unit_managers: unitManagers.map((manager) => ({
    id: String(manager._id), full_name: manager.full_name, user_code: manager.user_code, email: manager.email,
    status: manager.status, joined_at: manager.joined_at,
  })) });
});

export const getUnitManagerProfile = asyncHandler(async (req, res) => {
  const { unitManagerId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(unitManagerId)) throw new ApiError(400, 'unitManagerId must be a valid MongoDB id');
  const unitManager = await Admin.findOne({
    _id: unitManagerId,
    role: 'unit_manager',
    ...(req.authUser.role === 'project_manager' ? { created_by: req.authUser.id } : {}),
  })
    .select('_id full_name user_code email gender mobile_number full_address status joined_at created_at updated_at').lean();
  if (!unitManager) throw new ApiError(404, 'Unit Manager not found');
  const pageSize = 500;
  const drivers = [];
  for (let page = 1; ; page += 1) {
    const batch = await fetchBasicDriversList({ assigned_unit_manager_id: unitManagerId, page, limit: pageSize });
    drivers.push(...batch);
    if (batch.length < pageSize) break;
  }
  res.json({
    unit_manager: {
      id: String(unitManager._id), full_name: unitManager.full_name, user_code: unitManager.user_code,
      email: unitManager.email, gender: unitManager.gender ?? null, mobile_number: unitManager.mobile_number ?? null,
      full_address: unitManager.full_address ?? null, status: unitManager.status, joined_at: unitManager.joined_at,
      created_at: unitManager.created_at, updated_at: unitManager.updated_at,
    },
    drivers,
    driver_count: drivers.length,
  });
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

  if (status === 'APPROVED') {
    const approvedDocuments = await Upload.find({
      user_id: driver._id,
      verification_status: 'APPROVED',
      document_type: { $in: ['aadhaar', 'pan', 'driving_license'] },
    }).distinct('document_type');
    const missingDocuments = ['aadhaar', 'pan', 'driving_license'].filter((type) => !approvedDocuments.includes(type));
    if (missingDocuments.length) {
      throw new ApiError(409, `Verify Aadhaar, PAN and Driving License before approving driver KYC. Pending: ${missingDocuments.join(', ')}`);
    }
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
