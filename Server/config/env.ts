import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

function numberFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isFinite(value)) throw new Error(`${name} must be a valid number`);
  return value;
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: numberFromEnv('PORT', 8000),
  host: process.env.HOST || '0.0.0.0',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  webAppUrl: process.env.WEB_APP_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  smtp: {
    host: process.env.SMTP_HOST?.trim() || '',
    port: process.env.SMTP_PORT?.trim() || '',
    secure: process.env.SMTP_SECURE?.trim().toLowerCase() || '',
    user: process.env.SMTP_USER?.trim() || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM?.trim() || '',
  },
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: numberFromEnv('DB_PORT', 5432),
    name: process.env.DB_NAME || 'transforthub',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true',
    poolMax: numberFromEnv('DB_POOL_MAX', 10),
  },
};

export default env;
