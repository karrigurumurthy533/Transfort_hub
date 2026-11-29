import { Pool } from 'pg';
import env from './env';

export const pool = new Pool({
  ...(env.databaseUrl
    ? { connectionString: env.databaseUrl }
    : {
        host: env.database.host,
        port: env.database.port,
        database: env.database.name,
        user: env.database.user,
        password: env.database.password,
      }),
  ssl: env.database.ssl ? { rejectUnauthorized: true } : false,
  max: env.database.poolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  application_name: 'transforthub-api',
});

pool.on('error', (error: Error) => {
  console.error('Unexpected PostgreSQL pool error:', error);
});

export async function checkDatabaseConnection(): Promise<void> {
  await pool.query('SELECT 1');
}

export async function closeDatabaseConnection(): Promise<void> {
  await pool.end();
}