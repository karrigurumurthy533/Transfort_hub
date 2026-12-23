import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { Admin, Driver, PasswordResetToken, Session } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logEvent } from '../utils/structuredLogger.js';
import { sendPasswordResetLink, sendUserCredentials } from '../utils/emailService.js';
import {
  deleteCloudinaryAssets,
  hasValidFileSignature,
  getUploadedFiles,
  uploadBufferToCloudinary,
} from '../utils/upload.js';

const ROLE_ALIASES = {
  admin: 'admin',
  pm: 'project_manager',
  project_manager: 'project_manager',
  um: 'unit_manager',
  unit_manager: 'unit_manager',
  driver: 'driver',
};
const ALLOWED_GENDERS = new Set(['male', 'female', 'other']);
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requiredString(value, field, trim = true) {
  if (typeof value !== 'string') {
    throw new ApiError(400, `${field} is required`);
  }
  const result = trim ? value.trim() : value;
  if (!result) {
    throw new ApiError(400, `${field} is required`);
  }
  return result;
}

function optionalString(value, field, maxLength) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new ApiError(400, `${field} must be a string with at most ${maxLength} characters`);
  }
  return value.trim() || null;
}

function hashPassword(password, salt) {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

async function createPasswordHash(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await hashPassword(password, salt);
  return `scrypt$${salt}$${key.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  const [algorithm, salt, hashHex] = storedHash.split('$');
  if (algorithm !== 'scrypt' || !salt || !hashHex || !/^[\da-f]+$/i.test(hashHex)) {
    return false;
  }
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await hashPassword(password, salt);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function publicUser(user) {
  return {
    id: String(user._id),
    user_code: user.user_code,
    full_name: user.full_name,
    email: user.email,
    gender: user.gender ?? null,
    role: user.role,
    mobile_number: user.mobile_number ?? null,
    full_address: user.full_address ?? null,
    is_first_login: user.is_first_login ?? false,
    status: user.status,
    joined_at: user.joined_at,
  };
}

const ADMIN_ROLES = new Set(['admin', 'project_manager', 'unit_manager']);
const modelForRole = () => Admin;

async function nextSequentialCode(prefix) {
  const pattern = new RegExp(`^${prefix}-\\d+$`);
  const existing = await Admin.find({ user_code: pattern }).select('user_code').lean();
  let maxNumber = 1000;

  for (const item of existing) {
    const numeric = Number(item.user_code.slice(prefix.length + 1));
    if (Number.isSafeInteger(numeric) && numeric > maxNumber) {
      maxNumber = numeric;
    }
  }
  return `${prefix}-${maxNumber + 1}`;
}

export const forceProjectManagerRole = (req, _res, next) => {
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  req.body = { ...body, role: 'PM', __temporary_credentials: true };
  next();
};

export const forceUnitManagerRole = (req, _res, next) => {
  const body =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  req.body = { ...body, role: 'UM', __temporary_credentials: true };
  next();
};

export const signUp = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const fullName = requiredString(body.full_name, 'full_name');
  const email = requiredString(body.email, 'email').toLowerCase();
  const requestedRole = requiredString(body.role, 'role').toLowerCase();
  const role = ROLE_ALIASES[requestedRole];

  if (!role) {
    throw new ApiError(400, 'role must be Admin, PM, or UM');
  }
  if (role === 'driver') {
    throw new ApiError(400, 'Drivers must register through the driver registration endpoint');
  }

  const temporaryCredentials =
    body.__temporary_credentials === true &&
    (role === 'project_manager' || role === 'unit_manager');

  const password = temporaryCredentials
    ? randomBytes(18).toString('base64url')
    : requiredString(body.password, 'password', false);

  if (fullName.length > 160) {
    throw new ApiError(400, 'full_name must be at most 160 characters');
  }
  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'email must be a valid email address');
  }
  if (!temporaryCredentials && (password.length < 8 || password.length > 128)) {
    throw new ApiError(400, 'password must be between 8 and 128 characters');
  }

  const gender = optionalString(body.gender, 'gender', 24)?.toLowerCase() ?? null;
  if (gender && !ALLOWED_GENDERS.has(gender)) {
    throw new ApiError(400, 'gender must be male, female, or other');
  }

  const mobileNumber = optionalString(body.mobile_number, 'mobile_number', 32);
  const fullAddress = optionalString(body.full_address, 'full_address', 2000);
  const requestedUserCode = optionalString(body.user_code, 'user_code', 32);

  const rawDocumentProofs = role === 'unit_manager' ? [] : (body.document_proofs ?? []);
  if (!Array.isArray(rawDocumentProofs)) {
    throw new ApiError(400, 'document_proofs must be an array');
  }
  if (rawDocumentProofs.length > 4) {
    throw new ApiError(400, 'document_proofs must be an array with at most four files');
  }
  if (Buffer.byteLength(JSON.stringify(rawDocumentProofs), 'utf8') > 3_500_000) {
    throw new ApiError(413, 'Combined document uploads must be smaller than 3.5 MB');
  }

  const uploadedAssets = [];
  const documentProofs = [];
  const TargetModel = modelForRole(role);
  let createdUserId = null;
  const multipartFiles = getUploadedFiles(req);

  try {
    if (role === 'unit_manager' || role === 'project_manager') {
      if (multipartFiles.length > 2) throw new ApiError(400, 'Upload at most one Aadhaar and one PAN document');
      for (const file of multipartFiles) {
        if (!['aadhaar', 'pan'].includes(file.fieldname)) throw new ApiError(400, 'Supported document fields are aadhaar and pan');
        if (!hasValidFileSignature(file.buffer, file.mimetype)) throw new ApiError(400, `${file.fieldname} file content does not match its file type`);
        const asset = await uploadBufferToCloudinary(file.buffer, file.mimetype, `transforthub/users/${file.fieldname}`);
        uploadedAssets.push({ public_id: asset.public_id, resource_type: asset.resource_type });
        documentProofs.push({
          document_type: file.fieldname,
          file_name: file.originalname.replaceAll('\\', '/').split('/').pop().slice(0, 255),
          mime_type: file.mimetype,
          url: asset.secure_url,
          cloudinary_public_id: asset.public_id,
        });
      }
    }
    for (const value of rawDocumentProofs) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new ApiError(400, 'Invalid document proof');
      }
      const { document_type: documentType, file_name: fileName, mime_type: mimeType, data_url: dataUrl } =
        value;

      if (
        !['aadhaar', 'pan', 'other'].includes(String(documentType)) ||
        typeof fileName !== 'string' ||
        typeof mimeType !== 'string' ||
        typeof dataUrl !== 'string'
      ) {
        throw new ApiError(
          400,
          'Each proof needs document_type, file_name, mime_type, and data_url',
        );
      }

      const match = /^data:(image\/(?:jpeg|png)|application\/pdf);base64,([\w+/]+=*)$/.exec(
        dataUrl,
      );
      if (!match || match[1] !== mimeType) {
        throw new ApiError(400, 'Documents must be JPG, PNG, or PDF');
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
        throw new ApiError(413, 'Each document must be 500 KB or smaller');
      }
      if (!hasValidFileSignature(buffer, mimeType)) {
        throw new ApiError(400, 'Document file content does not match its file type');
      }

      const asset = await uploadBufferToCloudinary(
        buffer,
        mimeType,
        `transforthub/users/${documentType}`,
      );
      uploadedAssets.push({ public_id: asset.public_id, resource_type: asset.resource_type });
      documentProofs.push({
        document_type: documentType,
        file_name: fileName.slice(0, 255),
        mime_type: mimeType,
        url: asset.secure_url,
        cloudinary_public_id: asset.public_id,
      });
    }

    const authMatch = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    const session = authMatch
      ? await Session.findOne({
        token_hash: hashToken(authMatch[1]),
        revoked_at: null,
        expires_at: { $gt: new Date() },
      })
      : null;
    const creator = session
      ? await Admin.findOne({ _id: session.user_id, role: session.role, status: 'active' })
      : null;

    const existingAdmin = await Admin.exists({ role: 'admin' });
    if (role === 'admin' && existingAdmin && creator?.role !== 'admin') {
      throw new ApiError(403, 'Only a signed-in admin can create another admin');
    }

    const isProjectManagerCreatingUnitManager =
      temporaryCredentials && role === 'unit_manager' && creator?.role === 'project_manager';

    if (role !== 'admin' && creator?.role !== 'admin' && !isProjectManagerCreatingUnitManager) {
      throw new ApiError(403, 'A signed-in admin is required to create this role');
    }

    let userCode = requestedUserCode || `USR-${randomBytes(5).toString('hex').toUpperCase()}`;
    if (temporaryCredentials && role === 'project_manager') {
      userCode = await nextSequentialCode('PRO');
    } else if (temporaryCredentials && role === 'unit_manager') {
      userCode = await nextSequentialCode('UM');
    }

    const [dupAdmin, dupUser, dupDriver] = await Promise.all([
      Admin.exists({ $or: [{ email }, { user_code: userCode }] }),
      Driver.exists({ $or: [{ email }, { user_code: userCode }] }),
    ]);
    if (dupAdmin || dupDriver) {
      throw new ApiError(409, 'Email or user_code is already in use');
    }

    const passwordHash = await createPasswordHash(password);
    const user = await TargetModel.create({
      user_code: userCode,
      full_name: fullName,
      email,
      password_hash: passwordHash,
      is_first_login: temporaryCredentials,
      gender,
      role,
      mobile_number: mobileNumber,
      full_address: fullAddress,
      document_proofs: documentProofs,
      status: 'active',
      created_by: role === 'unit_manager' && creator?.role === 'project_manager' ? creator._id : null,
    });
    createdUserId = user._id;

    if (temporaryCredentials) {
      await sendUserCredentials(
        email,
        fullName,
        userCode,
        password,
        role === 'project_manager' ? 'Project Manager' : 'Unit Manager',
      );
    }

    res.status(201).json({
      message: temporaryCredentials
        ? `${role === 'project_manager' ? 'Project Manager' : 'Unit Manager'} account created and temporary password emailed`
        : 'Account created successfully',
      user: publicUser(user),
    });
  } catch (error) {
    if (createdUserId) {
      await TargetModel.deleteOne({ _id: createdUserId }).catch(() => undefined);
    }
    await deleteCloudinaryAssets(uploadedAssets);
    if (error?.code === 11000) {
      throw new ApiError(409, 'Email or user_code is already in use');
    }
    throw error;
  }
});

export const signIn = asyncHandler(async (req, res) => {
  const email = requiredString(req.body?.email, 'email').toLowerCase();
  const password = requiredString(req.body?.password, 'password', false);

  const user = await Admin.findOne({ email });
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.status !== 'active') {
    throw new ApiError(403, 'This account is inactive');
  }
  if (!env.jwtSecret) {
    throw new ApiError(500, 'JWT_SECRET is not configured');
  }

  const token = jwt.sign({ role: user.role }, env.jwtSecret, {
    algorithm: 'HS256',
    subject: String(user._id),
    issuer: 'transforthub-api',
    audience: 'transforthub-client',
    expiresIn: '7d',
  });

  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await Session.create({
    user_id: user._id,
    role: user.role,
    account_model: 'Admin',
    token_hash: hashToken(token),
    expires_at: expiresAt,
  });

  await logEvent({ eventName: 'ADMIN_AUTHENTICATION_SUCCEEDED', severity: 'SUCCESS', message: 'Administrator sign-in succeeded', module: 'userController', functionName: 'signIn', context: { user_id: String(user._id), user_role: user.role } });

  res.json({
    message: 'Signed in successfully',
    token_type: 'Bearer',
    access_token: token,
    expires_at: expiresAt.toISOString(),
    is_first_login: Boolean(user.is_first_login),
    user: publicUser(user),
  });
});

export const signOut = asyncHandler(async (req, res) => {
  const match = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
  if (!match) {
    throw new ApiError(401, 'A bearer access token is required');
  }

  const session = await Session.findOneAndUpdate(
    {
      token_hash: hashToken(match[1]),
      revoked_at: null,
      expires_at: { $gt: new Date() },
    },
    { revoked_at: new Date() },
  );

  if (!session) {
    throw new ApiError(401, 'Session is invalid, expired, or already signed out');
  }

  await logEvent({ eventName: 'AUTHENTICATION_SESSION_REVOKED', severity: 'INFO', message: 'User signed out', module: 'userController', functionName: 'signOut', context: { user_id: String(session.user_id), user_role: session.role } });

  res.json({ message: 'Signed out successfully' });
});

export const changePassword = asyncHandler(async (req, res) => {
  if (req.authUser.role === 'driver') {
    throw new ApiError(400, 'Driver accounts sign in with OTP and do not use password login');
  }

  const currentPassword = requiredString(req.body?.current_password, 'current_password', false);
  const newPassword = requiredString(req.body?.new_password, 'new_password', false);

  if (newPassword.length < 8 || newPassword.length > 128 || newPassword === currentPassword) {
    throw new ApiError(
      400,
      'new_password must be 8 to 128 characters and different from current_password',
    );
  }

  const AccountModel = modelForRole(req.authUser.role);
  const user = await AccountModel.findById(req.authUser.id);
  if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.password_hash = await createPasswordHash(newPassword);
  user.is_first_login = false;
  await user.save();

  await Session.updateMany(
    {
      user_id: user._id,
      account_model: 'Admin',
      revoked_at: null,
      token_hash: { $ne: req.authTokenHash },
    },
    { revoked_at: new Date() },
  );

  res.json({ message: 'Password changed successfully' });
});

export const requestPasswordReset = asyncHandler(async (req, res) => {
  const email = requiredString(req.body?.email, 'email').toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'email must be a valid email address');
  }

  const user = await Admin.findOne({ email, status: 'active' });
  if (user) {
    const token = randomBytes(32).toString('hex');
    const tokenHashValue = hashToken(token);

    await PasswordResetToken.deleteMany({
      $or: [{ user_id: user._id }, { expires_at: { $lte: new Date() } }],
    });

    await PasswordResetToken.create({
      user_id: user._id,
      user_model: 'Admin',
      token_hash: tokenHashValue,
      expires_at: new Date(Date.now() + 30 * 60 * 1000),
    });

    const resetUrl = new URL('/reset-password', env.webAppUrl);
    resetUrl.searchParams.set('token', token);

    try {
      await sendPasswordResetLink(email, user.full_name, resetUrl.toString());
    } catch (error) {
      await PasswordResetToken.deleteOne({ token_hash: tokenHashValue });
      throw error;
    }
  }

  res.json({
    message: 'If an active account exists for that email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const token = requiredString(req.body?.token, 'token');
  const newPassword = requiredString(req.body?.new_password, 'new_password', false);

  if (!/^[a-f\d]{64}$/i.test(token) || newPassword.length < 8 || newPassword.length > 128) {
    throw new ApiError(400, 'Password reset link is invalid or password is invalid');
  }

  const resetRecord = await PasswordResetToken.findOneAndUpdate(
    {
      token_hash: hashToken(token),
      used_at: null,
      expires_at: { $gt: new Date() },
    },
    { used_at: new Date() },
  );

  if (!resetRecord) {
    throw new ApiError(400, 'Password reset link is invalid or expired');
  }

  const passwordHash = await createPasswordHash(newPassword);
  const userUpdate = await Admin.updateOne(
    { _id: resetRecord.user_id },
    { $set: { password_hash: passwordHash } },
  );
  if (!userUpdate.matchedCount) {
    await PasswordResetToken.deleteOne({ _id: resetRecord._id });
    throw new ApiError(400, 'Password reset link is invalid or expired');
  }
  await Session.updateMany(
    { user_id: resetRecord.user_id, account_model: 'Admin', revoked_at: null },
    { $set: { revoked_at: new Date() } },
  );
  await PasswordResetToken.deleteMany({ user_id: resetRecord.user_id });

  res.json({
    message: 'Password reset successfully. You can now sign in with your new password.',
  });
});
