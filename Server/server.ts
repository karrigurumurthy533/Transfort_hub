import http, { type Server } from 'node:http';
import app from './app';
import env from './config/env';
import { checkDatabaseConnection, closeDatabaseConnection } from './config/db';

let server: Server | undefined;
let shuttingDown = false;

async function startServer(): Promise<void> {
  await checkDatabaseConnection();
  console.log("Database connected successfully");
  server = http.createServer(app);
  await new Promise<void>((resolve, reject) => {
    server!.once('error', reject);
    server!.listen(env.port, env.host, () => {
      server!.removeListener('error', reject);
      resolve();
    });
  });
  console.log(`TransfortHub API listening on ${env.port}`);
}

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received; shutting down gracefully`);
  if (server) await new Promise<void>((resolve) => server!.close(() => resolve()));
  await closeDatabaseConnection();
}

process.on('SIGINT', () => { void shutdown('SIGINT'); });
process.on('SIGTERM', () => { void shutdown('SIGTERM'); });

void startServer().catch(async (error: unknown) => {
  console.error('Failed to start TransfortHub API:', error);
  await closeDatabaseConnection().catch(() => undefined);
  process.exitCode = 1;
});