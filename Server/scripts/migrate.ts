import fs from 'node:fs/promises';
import path from 'node:path';
import { pool, closeDatabaseConnection } from '../config/db';

const migrationsDirectory = path.resolve(__dirname, '..', 'migrations');

async function migrate(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  const appliedResult = await pool.query<{ name: string }>('SELECT name FROM schema_migrations');
  const applied = new Set(appliedResult.rows.map((row) => row.name));
  const usersTablesResult = await pool.query<{
    users_exists: boolean;
    sessions_exist: boolean;
    date_of_birth_exists: boolean;
    password_hash_nullable: boolean;
    uploads_exists: boolean;
    cloudinary_public_id_exists: boolean;
    driver_upload_jobs_exists: boolean;
    driver_upload_jobs_legacy_unique_exists: boolean;
    attendance_exists: boolean;
    leaves_exists: boolean;
    driver_mobile_index_exists: boolean;
    leaves_overlap_index_exists: boolean;
    leaves_list_index_exists: boolean;
  }>(
    `SELECT to_regclass('public.users') IS NOT NULL AS users_exists,
            to_regclass('public.user_sessions') IS NOT NULL AS sessions_exist,
            EXISTS (SELECT 1 FROM information_schema.columns
                    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'date_of_birth') AS date_of_birth_exists,
            (SELECT is_nullable = 'YES' FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'password_hash') AS password_hash_nullable,
            to_regclass('public.uploads') IS NOT NULL AS uploads_exists,
            EXISTS (SELECT 1 FROM information_schema.columns
                    WHERE table_schema = 'public' AND table_name = 'uploads' AND column_name = 'cloudinary_public_id') AS cloudinary_public_id_exists,
            to_regclass('public.driver_upload_jobs') IS NOT NULL AS driver_upload_jobs_exists,
            EXISTS (SELECT 1 FROM pg_constraint
                    WHERE conrelid = to_regclass('public.driver_upload_jobs')
                      AND conname = 'driver_upload_jobs_user_id_document_type_key') AS driver_upload_jobs_legacy_unique_exists,
            to_regclass('public.attendance') IS NOT NULL AS attendance_exists,
            to_regclass('public.leaves') IS NOT NULL AS leaves_exists,
            to_regclass('public.users_active_driver_mobile_digits_idx') IS NOT NULL AS driver_mobile_index_exists,
            to_regclass('public.leaves_active_driver_date_overlap_idx') IS NOT NULL AS leaves_overlap_index_exists,
            to_regclass('public.leaves_start_created_idx') IS NOT NULL AS leaves_list_index_exists`,
  );
  const usersMigration = '001_create_users.sql';
  const userTables = usersTablesResult.rows[0];
  if ((!userTables?.users_exists || !userTables.sessions_exist || !userTables.date_of_birth_exists
    || !userTables.password_hash_nullable)
    && applied.has(usersMigration)) {
    await pool.query('DELETE FROM schema_migrations WHERE name = $1', [usersMigration]);
    applied.delete(usersMigration);
    console.warn('The users migration is recorded but required schema is missing; reapplying it.');
  }
  const uploadsMigration = '006_create_uploads.sql';
  if ((!userTables?.cloudinary_public_id_exists || !userTables?.driver_upload_jobs_exists
    || userTables?.driver_upload_jobs_legacy_unique_exists) && applied.has(uploadsMigration)) {
    await pool.query('DELETE FROM schema_migrations WHERE name = $1', [uploadsMigration]);
    applied.delete(uploadsMigration);
    console.warn('The uploads migration is recorded but its current schema is incomplete; reapplying it.');
  }
  const attendanceMigration = '008_create_attendance.sql';
  if ((!userTables?.attendance_exists || !userTables?.leaves_exists || !userTables?.driver_mobile_index_exists || !userTables?.leaves_overlap_index_exists
    || !userTables?.leaves_list_index_exists) && applied.has(attendanceMigration)) {
    await pool.query('DELETE FROM schema_migrations WHERE name = $1', [attendanceMigration]);
    applied.delete(attendanceMigration);
    console.warn('The attendance migration is recorded but query indexes are missing; reapplying it.');
  }
  const files = (await fs.readdir(migrationsDirectory))
    .filter((name) => name.endsWith('.sql'))
    .sort();

  let count = 0;
  for (const name of files) {
    if (applied.has(name)) continue;
    const sqlText = await fs.readFile(path.join(migrationsDirectory, name), 'utf8');
    const sql = sqlText.charCodeAt(0) === 0xfeff ? sqlText.slice(1) : sqlText;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
      await client.query('COMMIT');
      console.log(`Applied ${name}`);
      count += 1;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  if (count === 0) console.log('Database is already up to date.');
}

void migrate().catch((error: unknown) => {
  console.error('Migration failed:', error);
  process.exitCode = 1;
}).finally(closeDatabaseConnection);
