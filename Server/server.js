import http from 'node:http';
import { Server as SocketServer } from 'socket.io';
import app from './app.js';
import { checkDatabaseConnection, closeDatabaseConnection, connectDatabase } from './config/db.js';
import env from './config/env.js';
import { attachTrackingSocket } from './services/trackingSocket.js';

let server;
let io;
let shuttingDown = false;

async function startServer() {
  await connectDatabase();
  await checkDatabaseConnection();
  console.log('MongoDB connected successfully');

  server = http.createServer(app);
  io = new SocketServer(server, { cors: { origin: env.corsOrigins.includes('*') ? '*' : env.corsOrigins, methods: ['GET', 'POST'] } });
  app.set('io', io);
  attachTrackingSocket(io);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(env.port, env.host, () => {
      server.removeListener('error', reject);
      resolve();
    });
  });

  console.log(`TransfortHub API listening on ${env.port}`);
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received; shutting down gracefully`);

  if (io) {
    await new Promise((resolve) => io.close(() => resolve()));
  } else if (server) {
    await new Promise((resolve) => server.close(() => resolve()));
  }
  await closeDatabaseConnection();
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

void startServer().catch(async (error) => {
  console.error('Failed to start TransfortHub API:', error);
  await closeDatabaseConnection().catch(() => undefined);
  process.exitCode = 1;
});
