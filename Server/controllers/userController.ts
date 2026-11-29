import { randomBytes, createHash, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import env from '../config/env';
import { pool } from '../config/db';
import ApiError from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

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
    document_proofs: user.document_proofs,
    status: user.status,
    joined_at: user.joined_at,
  };
}

export const signUp: RequestHandler = asyncHandler(async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const fullName = requiredString(body.full_name, 'full_name');
  const email = requiredString(body.email, 'email').toLowerCase();
  const password = requiredString(body.password, 'password', false);
  const requestedRole = requiredString(body.role, 'role').toLowerCase();
  const role = roleAliases[requestedRole];

  if (!role) throw new ApiError(400, 'role must be Admin, PM, UM, or Driver');
  if (fullName.length > 160) throw new ApiError(400, 'full_name must be at most 160 characters');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'email must be a valid email address');
  }
  if (password.length < 8 || password.length > 128) {
    throw new ApiError(400, 'password must be between 8 and 128 characters');
  }

  const gender = optionalString(body.gender, 'gender', 24)?.toLowerCase() ?? null;
  if (gender && !allowedGenders.has(gender)) {
    throw new ApiError(400, 'gender must be male, female, other, or prefer_not_to_say');
  }
  const mobileNumber = optionalString(body.mobile_number, 'mobile_number', 32);
  const fullAddress = optionalString(body.full_address, 'full_address', 2000);
  const userCode = optionalString(body.user_code, 'user_code', 32)
    ?? `USR-${randomBytes(5).toString('hex').toUpperCase()}`;
  const documentProofs = body.document_proofs ?? [];
  if (!Array.isArray(documentProofs)) throw new ApiError(400, 'document_proofs must be an array');

  const passwordHash = await createPasswordHash(password);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(84519321)');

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
    const existingAdmin = await client.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");

    if (role === 'admin' && existingAdmin.rowCount && !isAdmin) {
      throw new ApiError(403, 'Only a signed-in admin can create another admin');
    }
    if (role !== 'admin' && !isAdmin) {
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
    await client.query('COMMIT');
    res.status(201).json({ message: 'Account created successfully', user: publicUser(result.rows[0]) });
  } catch (error) {
    await client.query('ROLLBACK');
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

  const result = await pool.query<UserRow & { password_hash: string }>(
    `SELECT id, user_code, full_name, email, password_hash, gender, role,
            mobile_number, full_address, document_proofs, status, joined_at
     FROM users
     WHERE LOWER(email) = $1
     LIMIT 1`,
    [email],
  );
  const user = result.rows[0];
  if (!user || !(await verifyPassword(password, user.password_hash))) {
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
    `UPDATE user_sessions
     SET revoked_at = NOW()
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()
     RETURNING id`,
    [tokenHash],
  );
  if (!result.rowCount) throw new ApiError(401, 'Session is invalid, expired, or already signed out');
  res.json({ message: 'Signed out successfully' });
});