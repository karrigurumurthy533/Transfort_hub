import { createConnection } from 'node:net';
import env from '../config/env.js';

const { host, port: rawPort } = env.smtp;
const port = Number(rawPort);

if (!host || !rawPort || !Number.isInteger(port) || port < 1 || port > 65_535) {
  console.error('Set a valid SMTP_HOST and SMTP_PORT before running this diagnostic.');
  process.exitCode = 1;
} else {
  const socket = createConnection({ host, port });
  let finished = false;

  const finish = () => {
    if (finished) return false;
    finished = true;
    clearTimeout(timeout);
    return true;
  };

  const timeout = setTimeout(() => {
    if (!finish()) return;
    console.error(
      `SMTP TCP connectivity timed out (ETIMEDOUT) to ${host}:${port}. No credentials were used.`,
    );
    process.exitCode = 1;
    socket.destroy();
  }, 8_000);

  socket.once('connect', () => {
    if (!finish()) return;
    console.log(`SMTP TCP connectivity succeeded to ${host}:${port}. No credentials were used.`);
    socket.end();
  });

  socket.once('error', (error) => {
    if (!finish()) return;
    console.error(
      `SMTP TCP connectivity failed (${error.code || 'UNKNOWN'}) to ${host}:${port}. No credentials were used.`,
    );
    process.exitCode = 1;
  });
}
