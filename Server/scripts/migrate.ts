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
  }>(
    `SELECT to_regclass('public.users') IS NOT NULL AS users_exists,
            to_regclass('public.user_sessions') IS NOT NULL AS sessions_exist`,
  );
  const usersMigration = '001_create_users.sql';
  const userTables = usersTablesResult.rows[0];
  if ((!userTables?.users_exists || !userTables.sessions_exist) && applied.has(usersMigration)) {
    await pool.query('DELETE FROM schema_migrations WHERE name = $1', [usersMigration]);
    applied.delete(usersMigration);
    console.warn('The users migration is recorded but a required users/session table is missing; reapplying it.');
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
