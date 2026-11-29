import { createHash } from 'node:crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import { pool } from '../config/db';
import env from '../config/env';
import type { AuthenticatedUser, AuthRole } from '../types/auth';
import ApiError from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

type AuthSessionRow = {
  id: string;
  role: AuthRole;
  status: string;
};

export const authenticate: RequestHandler = asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!match) throw new ApiError(401, 'A bearer access token is required');

  if (!env.jwtSecret) throw new ApiError(500, 'JWT_SECRET is not configured');

  let payload: JwtPayload;
  try {
    const verified = jwt.verify(match[1], env.jwtSecret, {
      algorithms: ['HS256'],
      issuer: 'transforthub-api',
      audience: 'transforthub-client',
    });
    if (typeof verified === 'string') throw new Error('Invalid token payload');
    payload = verified;
  } catch {
    throw new ApiError(401, 'Access token is invalid or expired');
  }
  if (!payload.sub || typeof payload.role !== 'string') {
    throw new ApiError(401, 'Access token is invalid');
  }

  const tokenHash = createHash('sha256').update(match[1]).digest('hex');
  const result = await pool.query<AuthSessionRow>(
    `SELECT u.id, u.role, u.status
     FROM user_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND u.id = $2
       AND s.role = u.role AND u.role = $3
       AND s.revoked_at IS NULL AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash, payload.sub, payload.role],
  );
  const user = result.rows[0];
  if (!user) throw new ApiError(401, 'Session is invalid, expired, or signed out');
  if (user.status !== 'active') throw new ApiError(403, 'This account is inactive');

  req.authUser = { id: user.id, role: user.role };
  req.authTokenHash = tokenHash;
  next();
});

export function authorizeRoles(...roles: AuthRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.authUser) return next(new ApiError(401, 'Authentication is required'));
    if (!roles.includes(req.authUser.role)) {
      return next(new ApiError(403, 'You do not have permission to access this resource'));
    }
    next();
  };
}