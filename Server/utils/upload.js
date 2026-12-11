import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import env from '../config/env.js';
import { Upload } from '../models/index.js';
import ApiError from './ApiError.js';

const acceptedMimeTypes = new Set(['image/jpeg', 'image/png', 'application/pdf']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 4, fileSize: 5 * 1024 * 1024, fields: 7, fieldSize: 2000 },
  fileFilter: (_req, file, callback) => {
    if (!acceptedMimeTypes.has(file.mimetype)) {
      callback(new ApiError(400, 'Files must be JPG, PNG, or PDF'));
      return;
    }
    if (file.fieldname === 'profile_photo' && file.mimetype === 'application/pdf') {
      callback(new ApiError(400, 'profile_photo must be a JPG or PNG image'));
      return;
    }
    callback(null, true);
  },
});

export function hasValidFileSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) return false;
  const header = buffer.subarray(0, 8);

  if (mimeType === 'image/jpeg') {
    return header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      header.length >= 8 &&
      header.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  }
  if (mimeType === 'application/pdf') {
    return header.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

export async function cleanupUploadedFiles(_files = []) {
  // Files are stored in memory via multer.memoryStorage()
}

export async function deleteStoredUploadPaths(storagePaths) {
  const legacyDirectory = path.resolve(process.cwd(), 'uploads', 'drivers');
  const safeRoot = legacyDirectory + path.sep;

  await Promise.all(
    storagePaths.map(async (storagePath) => {
      if (typeof storagePath !== 'string' || !storagePath.startsWith('uploads/drivers/')) return;
      const absolutePath = path.resolve(process.cwd(), storagePath);
      if (!absolutePath.startsWith(safeRoot)) return;
      await fs.unlink(absolutePath).catch(() => undefined);
    }),
  );
}

export function getUploadedFiles(req) {
  const uploaded = req.files;
  return uploaded ? Object.values(uploaded).flat() : [];
}

export function getUploadedFile(req, field) {
  const file = req.files?.[field]?.[0];
  if (!file) throw new ApiError(400, `${field} file is required`);
  return file;
}

export async function validateUploadedFileSignature(file) {
  if (!hasValidFileSignature(file.buffer, file.mimetype)) {
    throw new ApiError(400, `${file.fieldname} file content does not match its file type`);
  }
}

export function uploadDriverFiles(req, res, next) {
  upload.fields([
    { name: 'profile_photo', maxCount: 1 },
    { name: 'aadhaar', maxCount: 1 },
    { name: 'pan', maxCount: 1 },
    { name: 'vehicle_rc', maxCount: 1 },
  ])(req, res, (error) => {
    if (!error) return next();
    void cleanupUploadedFiles(getUploadedFiles(req)).finally(() => {
      if (error instanceof multer.MulterError) {
        const message =
          error.code === 'LIMIT_FILE_SIZE'
            ? 'Each uploaded file must be 5 MB or smaller'
            : 'Invalid upload. Include one profile_photo, aadhaar, pan, and vehicle_rc file';
        next(new ApiError(400, message));
      } else {
        next(error);
      }
    });
  });
}

let cloudinaryConfigured = false;
function configureCloudinary() {
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    throw new ApiError(503, 'Cloudinary storage is not configured');
  }
  if (cloudinaryConfigured) return;

  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
  cloudinaryConfigured = true;
}

export async function uploadBufferToCloudinary(buffer, mimeType, folder, publicId) {
  configureCloudinary();
  const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image';

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        ...(publicId ? { public_id: publicId } : {}),
        resource_type: resourceType,
        overwrite: Boolean(publicId),
        use_filename: false,
      },
      (error, result) => {
        if (error || !result) {
          return reject(error || new Error('Cloudinary returned no upload result'));
        }
        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
          resource_type: resourceType,
        });
      },
    );
    uploadStream.end(buffer);
  });
}

export async function deleteCloudinaryAsset(publicId, resourceType = 'image') {
  if (!publicId) return;
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
}

export async function deleteCloudinaryAssets(assets) {
  await Promise.all(
    assets.map(({ public_id, resource_type }) =>
      deleteCloudinaryAsset(public_id, resource_type).catch((error) => {
        console.error('Cloudinary asset deletion failed:', error);
      }),
    ),
  );
}

export async function saveDriverDocumentsToCloudinary(userId, documents) {
  const uploadedAssets = [];

  try {
    const records = await Promise.all(
      documents.map(async ({ document_type: documentType, file }) => {
        const asset = await uploadBufferToCloudinary(
          file.buffer,
          file.mimetype,
          `transforthub/drivers/${documentType}`,
          `driver-${userId}-${documentType}-${randomUUID()}`,
        );
        uploadedAssets.push({ public_id: asset.public_id, resource_type: asset.resource_type });

        return {
          user_id: userId,
          document_type: documentType,
          file_name: path.basename(file.originalname.replaceAll('\\', '/')),
          mime_type: file.mimetype,
          storage_path: asset.secure_url,
          cloudinary_public_id: asset.public_id,
        };
      }),
    );

    const documentTypes = records.map((item) => item.document_type);
    const oldUploads = await Upload.find({
      user_id: userId,
      document_type: { $in: documentTypes },
    }).lean();

    const oldAssets = oldUploads
      .filter((item) => item.cloudinary_public_id)
      .map((item) => ({
        public_id: item.cloudinary_public_id,
        resource_type: item.mime_type === 'application/pdf' ? 'raw' : 'image',
      }));
    const oldStoragePaths = oldUploads.map((item) => item.storage_path);

    await Upload.deleteMany({ user_id: userId, document_type: { $in: documentTypes } });
    await Upload.insertMany(records);

    void deleteCloudinaryAssets(oldAssets);
    void deleteStoredUploadPaths(oldStoragePaths);

    return records;
  } catch (error) {
    await deleteCloudinaryAssets(uploadedAssets);
    throw error;
  }
}
