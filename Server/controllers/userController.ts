import { randomBytes, createHash, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import env from '../config/env';
import { pool } from '../config/db';
import ApiError from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { sendPasswordResetLink, sendUserCredentials } from '../utils/emailService';
import { uploadBufferToCloudinary, deleteCloudinaryAssets } from '../utils/upload';

type UserRole = 'admin' | 'project_manager' | 'unit_manager' | 'driver';
type UserRow = {
  id: string;
  user_code: string;
  full_name: string;
  email: string;
  gender: string | null;
  role: UserRole;
  mobile_number: string | null;
  full_address: string | null;
  document_proofs: unknown[];
  status: string;
  joined_at: Date;
};

const roleAliases: Record<string, UserRole> = {
  admin: 'admin',
  pm: 'project_manager',
  project_manager: 'project_manager',
  um: 'unit_manager',
  unit_manager: 'unit_manager',
  driver: 'driver',
};
const allowedGenders = new Set(['male', 'female', 'other']);
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function requiredString(value: unknown, field: string, trim = true): string {
  if (typeof value !== 'string') throw new ApiError(400, `${field} is required`);
  const result = trim ? value.trim() : value;
  if (!result) throw new ApiError(400, `${field} is required`);
  return result;
}

function optionalString(value: unknown, field: string, maxLength: number): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new ApiError(400, `${field} must be a string with at most ${maxLength} characters`);
  }
  return value.trim() || null;
}

function hashPassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

async function createPasswordHash(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const hash = await hashPassword(password, salt);
  return `scrypt$${salt}$${hash.toString('hex')}`;
}

async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [algorithm, salt, hashHex] = storedHash.split('$');
  if (algorithm !== 'scrypt' || !salt || !hashHex || !/^[\da-f]+$/i.test(hashHex)) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await hashPassword(password, salt);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function publicUser(user: UserRow) {
  return {
    id: user.id,
    user_code: user.user_code,
    full_name: user.full_name,
    email: user.email,
    gender: user.gender,
    role: user.role,
    mobile_number: user.mobile_number,
    full_address: user.full_address,
    status: user.status,
    joined_at: user.joined_at,
  };
}

export const forceProjectManagerRole: RequestHandler = (req, _res, next) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body as Record<string, unknown>
    : {};
  req.body = { ...body, role: 'PM', __temporary_credentials: true };
  next();
};
export const forceUnitManagerRole: RequestHandler = (req, _res, next) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body as Record<string, unknown>
    : {};
  req.body = { ...body, role: 'UM', __temporary_credentials: true };
  next();
};
export const signUp: RequestHandler = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const fullName = requiredString(body.full_name, 'full_name');
  const email = requiredString(body.email, 'email').toLowerCase();
  const requestedRole = requiredString(body.role, 'role').toLowerCase();
  const role = roleAliases[requestedRole];

  if (!role) throw new ApiError(400, 'role must be Admin, PM, UM, or Driver');
  const temporaryCredentials = body.__temporary_credentials === true && (role === 'project_manager' || role === 'unit_manager');
  const password = temporaryCredentials
    ? randomBytes(18).toString('base64url')
    : requiredString(body.password, 'password', false);
  if (fullName.length > 160) throw new ApiError(400, 'full_name must be at most 160 characters');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'email must be a valid email address');
  }
  if (!temporaryCredentials && (password.length < 8 || password.length > 128)) {
    throw new ApiError(400, 'password must be between 8 and 128 characters');
  }

  const gender = optionalString(body.gender, 'gender', 24)?.toLowerCase() ?? null;
  if (gender && !allowedGenders.has(gender)) {
    throw new ApiError(400, 'gender must be male, female, other, or prefer_not_to_say');
  }
  const mobileNumber = optionalString(body.mobile_number, 'mobile_number', 32);
  const fullAddress = optionalString(body.full_address, 'full_address', 2000);
  const requestedUserCode = optionalString(body.user_code, 'user_code', 32);
  const rawDocumentProofs = body.document_proofs ?? [];
  if (!Array.isArray(rawDocumentProofs)) throw new ApiError(400, 'document_proofs must be an array');
  if (rawDocumentProofs.length > 4) throw new ApiError(400, 'document_proofs can contain at most four files');
  if (Buffer.byteLength(JSON.stringify(rawDocumentProofs), 'utf8') > 3_500_000) {
    throw new ApiError(413, 'Combined document uploads must be smaller than 3.5 MB');
  }

  const uploadedAssets: Array<{ public_id: string; resource_type: 'image' | 'raw' }> = [];
  let documentProofs: unknown[];
  try {
  documentProofs = await Promise.all(rawDocumentProofs.map(async (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'Each document proof must be an object');
    const proof = value as Record<string, unknown>;
    const documentType = proof.document_type;
    const fileName = proof.file_name;
    const mimeType = proof.mime_type;
    const dataUrl = proof.data_url;
    if (!['aadhaar', 'pan', 'other'].includes(String(documentType)) || typeof fileName !== 'string' || typeof mimeType !== 'string' || typeof dataUrl !== 'string') {
      throw new ApiError(400, 'Each document proof needs document_type, file_name, mime_type, and data_url');
    }
    const match = /^data:(image\/(?:jpeg|png)|application\/pdf);base64,([A-Za-z\d+/]+=*)$/.exec(dataUrl);
    if (!match || match[1] !== mimeType) throw new ApiError(400, 'Documents must be JPG, PNG, or PDF files');
    const buffer = Buffer.from(match[2], 'base64');
    if (!buffer.length || buffer.length > 500 * 1024) throw new ApiError(413, 'Each document must be 500 KB or smaller');
    const signatureValid = mimeType === 'image/jpeg'
      ? buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
      : mimeType === 'image/png'
        ? buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
        : buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    if (!signatureValid) throw new ApiError(400, 'Document file content does not match its file type');
    const asset = await uploadBufferToCloudinary(buffer, mimeType, `transforthub/users/${documentType}`);
    uploadedAssets.push({ public_id: asset.public_id, resource_type: asset.resource_type });
    return { document_type: documentType, file_name: fileName.slice(0, 255), mime_type: mimeType, url: asset.secure_url, cloudinary_public_id: asset.public_id };
  }));
  } catch (error) {
    await deleteCloudinaryAssets(uploadedAssets);
    throw error;
  }

  const passwordHash = await createPasswordHash(password);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(84519321)');

    let userCode: string;
    if (temporaryCredentials && role === 'project_manager') {
      const codeResult = await client.query<{ next_value: string }>(
        `SELECT (COALESCE(MAX(SUBSTRING(user_code FROM 5)::BIGINT), 1000) + 1)::text AS next_value
         FROM users
         WHERE user_code ~ '^PRO-[0-9]+$'`,
      );
      userCode = `PRO-${codeResult.rows[0].next_value}`;
    } else if (temporaryCredentials && role === 'unit_manager') {
      const codeResult = await client.query<{ next_value: string }>(
        `SELECT (COALESCE(MAX(SUBSTRING(user_code FROM 4)::BIGINT), 1000) + 1)::text AS next_value
         FROM users
         WHERE user_code ~ '^UM-[0-9]+$'`,
      );
      userCode = `UM-${codeResult.rows[0].next_value}`;
    } else {
      userCode = requestedUserCode ?? `USR-${randomBytes(5).toString('hex').toUpperCase()}`;
    }

    const authorization = req.get('authorization') || '';
    const sessionMatch = /^Bearer\s+(.+)$/i.exec(authorization);
    const sessionHash = sessionMatch
      ? createHash('sha256').update(sessionMatch[1]).digest('hex')
      : null;
    const adminSession = sessionHash
      ? await client.query(
          `SELECT u.id
           FROM user_sessions s
           JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = $1 AND s.revoked_at IS NULL
             AND s.expires_at > NOW() AND s.role = 'admin' AND u.role = 'admin' AND u.status = 'active'
           LIMIT 1`,
          [sessionHash],
        )
      : null;
    const isAdmin = Boolean(adminSession?.rowCount);
    const projectManagerSession = sessionHash && temporaryCredentials && role === 'unit_manager'
      ? await client.query(
          `SELECT u.id
           FROM user_sessions s
           JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = $1 AND s.revoked_at IS NULL
             AND s.expires_at > NOW() AND s.role = 'project_manager'
             AND u.role = 'project_manager' AND u.status = 'active'
           LIMIT 1`,
          [sessionHash],
        )
      : null;
    const isProjectManagerCreatingUnitManager = Boolean(projectManagerSession?.rowCount);
    const existingAdmin = await client.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");

    if (role === 'admin' && existingAdmin.rowCount && !isAdmin) {
      throw new ApiError(403, 'Only a signed-in admin can create another admin');
    }
    if (role !== 'admin' && !isAdmin && !(role === 'unit_manager' && isProjectManagerCreatingUnitManager)) {
      throw new ApiError(403, 'A signed-in admin is required to create this role');
    }

    const result = await client.query<UserRow>(
      `INSERT INTO users
        (user_code, full_name, email, password_hash, gender, role,
         mobile_number, full_address, document_proofs, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, 'active')
       RETURNING id, user_code, full_name, email, gender, role,
                 mobile_number, full_address, document_proofs, status, joined_at`,
      [userCode, fullName, email, passwordHash, gender, role, mobileNumber, fullAddress, JSON.stringify(documentProofs)],
    );
    if (temporaryCredentials) {
      await sendUserCredentials(email, fullName, userCode, password, role === 'project_manager' ? 'Project Manager' : 'Unit Manager');
    }
    await client.query('COMMIT');
    res.status(201).json({
      message: temporaryCredentials
        ? `${role === 'project_manager' ? 'Project Manager' : 'Unit Manager'} account created and temporary password emailed`
        : 'Account created successfully',
      user: publicUser(result.rows[0]),
    });
  } catch (error) {
    await client.query('ROLLBACK');
    await deleteCloudinaryAssets(uploadedAssets);
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      throw new ApiError(409, 'Email or user_code is already in use');
    }
    throw error;
  } finally {
    client.release();
  }
});

export const signIn: RequestHandler = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const email = requiredString(body.email, 'email').toLowerCase();
  const password = requiredString(body.password, 'password', false);

  const result = await pool.query<UserRow & { password_hash: string | null }>(
    `SELECT id, user_code, full_name, email, password_hash, gender, role,
            mobile_number, full_address, document_proofs, status, joined_at
     FROM users
     WHERE LOWER(email) = $1
     LIMIT 1`,
    [email],
  );
  const user = result.rows[0];
  if (!user || !user.password_hash || !(await verifyPassword(password, user.password_hash))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.status !== 'active') throw new ApiError(403, 'This account is inactive');

  if (!env.jwtSecret) throw new ApiError(500, 'JWT_SECRET is not configured');
  const token = jwt.sign({ role: user.role }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: user.id,
    issuer: 'transforthub-api',
    audience: 'transforthub-client',
    expiresIn: '7d',
  });
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await pool.query(
    'INSERT INTO user_sessions (user_id, role, token_hash, expires_at) VALUES ($1, $2, $3, $4)',
    [user.id, user.role, tokenHash, expiresAt],
  );
  res.json({
    message: 'Signed in successfully',
    token_type: 'Bearer',
    access_token: token,
    expires_at: expiresAt.toISOString(),
    user: publicUser(user),
  });
});

export const signOut: RequestHandler = asyncHandler(async (req, res) => {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!match) throw new ApiError(401, 'A bearer access token is required');

  const tokenHash = createHash('sha256').update(match[1]).digest('hex');
  const result = await pool.query(
    `UPDATE user_sessions AS s
     SET revoked_at = NOW()
     FROM users AS u
     WHERE s.user_id = u.id AND u.status = 'active' AND s.role = u.role
       AND s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW()
     RETURNING s.id`,
    [tokenHash],
  );
  if (!result.rowCount) throw new ApiError(401, 'Session is invalid, expired, or already signed out');
  res.json({ message: 'Signed out successfully' });
});
export const changePassword: RequestHandler = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const currentPassword = requiredString(body.current_password, 'current_password', false);
  const newPassword = requiredString(body.new_password, 'new_password', false);
  if (newPassword.length < 8 || newPassword.length > 128) {
    throw new ApiError(400, 'new_password must be between 8 and 128 characters');
  }
  if (currentPassword === newPassword) throw new ApiError(400, 'new_password must be different from current_password');

  const result = await pool.query<{ password_hash: string }>(
    'SELECT password_hash FROM users WHERE id = $1 LIMIT 1',
    [req.authUser!.id],
  );
  const user = result.rows[0];
  if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  const passwordHash = await createPasswordHash(newPassword);
  await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, req.authUser!.id]);
  await pool.query(
    `UPDATE user_sessions SET revoked_at = NOW()
     WHERE user_id = $1 AND revoked_at IS NULL AND token_hash <> $2`,
    [req.authUser!.id, req.authTokenHash!],
  );
  res.json({ message: 'Password changed successfully' });
});

export const requestPasswordReset: RequestHandler = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const email = requiredString(body.email, 'email').toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'email must be a valid email address');
  }

  const result = await pool.query<{ id: string; full_name: string }>(
    "SELECT id, full_name FROM users WHERE LOWER(email) = $1 AND status = 'active' LIMIT 1",
    [email],
  );
  const user = result.rows[0];
  if (user) {
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await pool.query('DELETE FROM password_reset_tokens WHERE user_id = $1 OR expires_at <= NOW()', [user.id]);
    await pool.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '30 minutes')`,
      [user.id, tokenHash],
    );
    const resetUrl = new URL('/reset-password', env.webAppUrl);
    resetUrl.searchParams.set('token', token);
    try {
      await sendPasswordResetLink(email, user.full_name, resetUrl.toString());
    } catch (error) {
      await pool.query('DELETE FROM password_reset_tokens WHERE token_hash = $1', [tokenHash]);
      throw error;
    }
  }
  res.json({ message: 'If an active account exists for that email, a password reset link has been sent.' });
});

export const resetPassword: RequestHandler = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const token = requiredString(body.token, 'token');
  const newPassword = requiredString(body.new_password, 'new_password', false);
  if (!/^[a-f\d]{64}$/i.test(token)) throw new ApiError(400, 'Password reset link is invalid or expired');
  if (newPassword.length < 8 || newPassword.length > 128) {
    throw new ApiError(400, 'new_password must be between 8 and 128 characters');
  }

  const tokenHash = createHash('sha256').update(token).digest('hex');
  const passwordHash = await createPasswordHash(newPassword);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const tokenResult = await client.query<{ user_id: string }>(
      `UPDATE password_reset_tokens SET used_at = NOW()
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
       RETURNING user_id`,
      [tokenHash],
    );
    const resetToken = tokenResult.rows[0];
    if (!resetToken) throw new ApiError(400, 'Password reset link is invalid or expired');
    await client.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, resetToken.user_id]);
    await client.query('UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL', [resetToken.user_id]);
    await client.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [resetToken.user_id]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  res.json({ message: 'Password reset successfully. You can now sign in with your new password.' });
});

