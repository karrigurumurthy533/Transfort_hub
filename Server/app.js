import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { checkDatabaseConnection } from './config/db.js';
import env from './config/env.js';
import errorHandler from './middlewares/errorHandler.js';
import notFound from './middlewares/notFound.js';
import requestLogger from './middlewares/requestLogger.js';
import apiRouter from './router.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      const error = new Error('Origin is not allowed by CORS');
      error.status = 403;
      callback(error);
    },
  }),
);
app.use('/api/v1/payouts/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use((req, res, next) => {
  const incomingRequestId = req.get('x-request-id');
  const incomingCorrelationId = req.get('x-correlation-id');
  const validId = (value) => typeof value === 'string' && /^[a-zA-Z0-9._:-]{8,128}$/.test(value);
  const requestId = validId(incomingRequestId) ? incomingRequestId : crypto.randomUUID();
  const correlationId = validId(incomingCorrelationId) ? incomingCorrelationId : requestId;
  req.requestId = requestId;
  req.correlationId = correlationId;
  res.set('x-request-id', requestId);
  res.set('x-correlation-id', correlationId);
  next();
});
app.use(requestLogger);

app.use('/api/v1', apiRouter);

app.get('/', (_req, res) => {
  res.json({ name: 'TransfortHub API', status: 'running', health: '/api/health' });
});

app.get('/api/health', async (_req, res) => {
  await checkDatabaseConnection();
  res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
});

app.use(notFound);
app.use(errorHandler);

export default app;
