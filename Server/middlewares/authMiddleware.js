import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { Admin, Driver, Session, Vendor } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ADMIN_ROLES = new Set(['admin', 'project_manager', 'unit_manager']);

export const authenticate = asyncHandler(async (req, _res, next) => {
  const match = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
  if (!match) {
    throw new ApiError(401, 'A bearer access token is required');
  }
  if (!env.jwtSecret) {
    throw new ApiError(500, 'JWT_SECRET is not configured');
  }

  let payload;
  try {
    const value = jwt.verify(match[1], env.jwtSecret, {
      algorithms: ['HS256'],
      issuer: 'transforthub-api',
      audience: 'transforthub-client',
    });
    if (!value || typeof value === 'string') {
      throw new Error('Invalid token payload');
    }
    payload = value;
  } catch {
    throw new ApiError(401, 'Access token is invalid or expired');
  }

  if (!payload.sub || typeof payload.role !== 'string') {
    throw new ApiError(401, 'Access token is invalid');
  }

  const tokenHash = createHash('sha256').update(match[1]).digest('hex');
  const session = await Session.findOne({
    token_hash: tokenHash,
    user_id: payload.sub,
    role: payload.role,
    revoked_at: null,
    expires_at: { $gt: new Date() },
  });

  const user = session
      ? session.role === 'vendor' && session.account_model === 'Vendor'
        ? await Vendor.findById(session.user_id)
        : session.role === 'driver'
      ? await Driver.findById(session.user_id)
      : ADMIN_ROLES.has(session.role) && session.account_model === 'Admin'
        ? await Admin.findOne({ _id: session.user_id, role: session.role })
        : null
    : null;

  if (!user) {
    throw new ApiError(401, 'Session is invalid, expired, or signed out');
  }
  if (user.status !== 'active') {
    throw new ApiError(403, 'This account is inactive');
  }

  req.authUser = {
    id: String(user._id),
    full_name: user.full_name,
    role: user.role,
    kyc_status: user.kyc_status ?? null,
  };
  req.authTokenHash = tokenHash;
  next();
});

export function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.authUser) {
      return next(new ApiError(401, 'Authentication is required'));
    }
    if (!roles.includes(req.authUser.role)) {
      return next(new ApiError(403, 'You do not have permission to access this resource'));
    }
    next();
  };
}
