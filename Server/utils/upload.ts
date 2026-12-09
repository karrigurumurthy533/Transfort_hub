import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import type { Request, RequestHandler } from 'express';
import multer, { type FileFilterCallback } from 'multer';
import { pool } from '../config/db';
import env from '../config/env';
import ApiError from './ApiError';

const acceptedMimeTypes = new Set(['image/jpeg', 'image/png', 'application/pdf']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 4, fileSize: 5 * 1024 * 1024, fields: 7, fieldSize: 2000 },
  fileFilter: (_req, file, callback: FileFilterCallback) => {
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

export async function cleanupUploadedFiles(files: Express.Multer.File[] = []): Promise<void> {
  void files;
}

export async function deleteStoredUploadPaths(storagePaths: string[]): Promise<void> {
  const legacyDirectory = path.resolve(process.cwd(), 'uploads', 'drivers');
  const safeRoot = legacyDirectory + path.sep;
  await Promise.all(storagePaths.map(async (storagePath) => {
    if (!storagePath.startsWith('uploads/drivers/')) return;
    const absolutePath = path.resolve(process.cwd(), storagePath);
    if (!absolutePath.startsWith(safeRoot)) return;
    await fs.unlink(absolutePath).catch(() => undefined);
  }));
}

export function getUploadedFiles(req: Request): Express.Multer.File[] {
  const uploaded = req.files as Record<string, Express.Multer.File[]> | undefined;
  return uploaded ? Object.values(uploaded).flat() : [];
}

export function getUploadedFile(req: Request, field: string): Express.Multer.File {
  const uploaded = req.files as Record<string, Express.Multer.File[]> | undefined;
  const file = uploaded?.[field]?.[0];
  if (!file) throw new ApiError(400, `${field} file is required`);
  return file;
}

export async function validateUploadedFileSignature(file: Express.Multer.File): Promise<void> {
  const header = file.buffer.subarray(0, 8);
  const valid = file.mimetype === 'image/jpeg'
    ? header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
    : file.mimetype === 'image/png'
      ? header.length >= 8 && header.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      : header.subarray(0, 5).toString('ascii') === '%PDF-';
  if (!valid) throw new ApiError(400, `${file.fieldname} file content does not match its file type`);
}

export const uploadDriverFiles: RequestHandler = (req, res, next) => {
  upload.fields([
    { name: 'profile_photo', maxCount: 1 },
    { name: 'aadhaar', maxCount: 1 },
    { name: 'pan', maxCount: 1 },
    { name: 'vehicle_rc', maxCount: 1 },
  ])(req, res, (error: unknown) => {
    if (!error) return next();
    void cleanupUploadedFiles(getUploadedFiles(req)).finally(() => {
      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? 'Each uploaded file must be 5 MB or smaller'
          : 'Invalid upload. Include one profile_photo, aadhaar, pan, and vehicle_rc file';
        next(new ApiError(400, message));
      } else {
        next(error);
      }
    });
  });
};

let cloudinaryConfigured = false;
function configureCloudinary(): void {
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

export type CloudinaryUpload = { secure_url: string; public_id: string; resource_type: 'image' | 'raw' };

export async function uploadBufferToCloudinary(buffer: Buffer, mimeType: string, folder: string, publicId?: string): Promise<CloudinaryUpload> {
  configureCloudinary();
  const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image';
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream({
      folder,
      ...(publicId ? { public_id: publicId } : {}),
      resource_type: resourceType,
      overwrite: Boolean(publicId),
      use_filename: false,
    }, (error, result) => {
      if (error || !result) return reject(error || new Error('Cloudinary returned no upload result'));
      resolve({ secure_url: result.secure_url, public_id: result.public_id, resource_type: resourceType });
    });
    uploadStream.end(buffer);
  });
}

export async function deleteCloudinaryAsset(publicId: string, resourceType: 'image' | 'raw' = 'image'): Promise<void> {
  if (!publicId) return;
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
}

export async function deleteCloudinaryAssets(assets: Array<{ public_id: string; resource_type?: 'image' | 'raw' }>): Promise<void> {
  await Promise.all(assets.map(({ public_id, resource_type }) => deleteCloudinaryAsset(public_id, resource_type).catch((error) => {
    console.error('Cloudinary asset deletion failed:', error);
  })));
}

type DriverUploadJob = {
  id: string;
  user_id: string;
  document_type: string;
  file_name: string;
  mime_type: string;
  file_data: Buffer;
  attempts: number;
};

let workerRunning = false;

async function processDriverUploadBatch(): Promise<void> {
  if (workerRunning) return;
  workerRunning = true;
  try {
    const claimed = await pool.query<DriverUploadJob>(
      `WITH ready_jobs AS (
         SELECT id FROM driver_upload_jobs
         WHERE ((status = 'pending' AND available_at <= NOW())
            OR (status = 'processing' AND locked_until < NOW()))
           AND NOT EXISTS (
             SELECT 1 FROM driver_upload_jobs AS older
             WHERE older.user_id = driver_upload_jobs.user_id
               AND older.document_type = driver_upload_jobs.document_type
               AND (older.created_at, older.id) < (driver_upload_jobs.created_at, driver_upload_jobs.id)
           )
         ORDER BY available_at, id
         LIMIT 4
         FOR UPDATE SKIP LOCKED
       )
       UPDATE driver_upload_jobs AS jobs
       SET status = 'processing', locked_until = NOW() + INTERVAL '2 minutes'
       FROM ready_jobs
       WHERE jobs.id = ready_jobs.id
       RETURNING jobs.id, jobs.user_id, jobs.document_type, jobs.file_name,
                 jobs.mime_type, jobs.file_data, jobs.attempts`,
    );
    await Promise.all(claimed.rows.map(processDriverUploadJob));
  } catch (error) {
    console.error('Driver document worker could not process a batch:', error);
  } finally {
    workerRunning = false;
  }
}

async function processDriverUploadJob(job: DriverUploadJob): Promise<void> {
  try {
    const asset = await uploadBufferToCloudinary(
      job.file_data,
      job.mime_type,
      `transforthub/drivers/${job.document_type}`,
      `driver-${job.user_id}-${job.document_type}-${job.id}`,
    );
    const client = await pool.connect();
    let oldAssets: Array<{ public_id: string; resource_type: 'image' | 'raw' }> = [];
    let oldStoragePaths: string[] = [];
    try {
      await client.query('BEGIN');
      const oldUploads = await client.query<{ cloudinary_public_id: string | null; mime_type: string; storage_path: string }>(
        'SELECT cloudinary_public_id, mime_type, storage_path FROM uploads WHERE user_id = $1 AND document_type = $2 FOR UPDATE',
        [job.user_id, job.document_type],
      );
      oldAssets = oldUploads.rows.filter((upload) => upload.cloudinary_public_id).map((upload) => ({
        public_id: upload.cloudinary_public_id!,
        resource_type: upload.mime_type === 'application/pdf' ? 'raw' as const : 'image' as const,
      }));
      oldStoragePaths = oldUploads.rows.map((upload) => upload.storage_path);
      await client.query('DELETE FROM uploads WHERE user_id = $1 AND document_type = $2', [job.user_id, job.document_type]);
      await client.query(
        `INSERT INTO uploads (user_id, document_type, file_name, mime_type, storage_path, cloudinary_public_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [job.user_id, job.document_type, path.basename(job.file_name.replaceAll('\\', '/')), job.mime_type, asset.secure_url, asset.public_id],
      );
      await client.query('DELETE FROM driver_upload_jobs WHERE id = $1', [job.id]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    void deleteCloudinaryAssets(oldAssets);
    void deleteStoredUploadPaths(oldStoragePaths);
  } catch (error) {
    const attempts = job.attempts + 1;
    const delaySeconds = Math.min(300, 2 ** Math.min(attempts, 8));
    const message = error instanceof Error ? error.message.slice(0, 1000) : 'Cloudinary upload failed';
    await pool.query(
      `UPDATE driver_upload_jobs
       SET status = 'pending', attempts = $2, available_at = NOW() + ($3 * INTERVAL '1 second'),
           locked_until = NULL, last_error = $4
       WHERE id = $1`,
      [job.id, attempts, delaySeconds, message],
    ).catch((queueError: unknown) => console.error('Could not reschedule driver document upload:', queueError));
    console.error(`Driver document upload ${job.id} failed; retrying in ${delaySeconds}s:`, message);
  }
}

export function startDriverUploadWorker(): NodeJS.Timeout {
  void processDriverUploadBatch();
  return setInterval(() => void processDriverUploadBatch(), 500);
}
