import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env from './config/env';
import { pool } from './config/db';
import notFound from './middlewares/notFound';
import errorHandler from './middlewares/errorHandler';
import requestLogger from './middlewares/requestLogger';
import apiRouter from './router';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    const error = new Error('Origin is not allowed by CORS') as Error & { status: number };
    error.status = 403;
    callback(error);
  },
}));
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use((req, res, next) => {
  const requestId = req.get('x-request-id') || crypto.randomUUID();
  req.requestId = requestId;
  res.set('x-request-id', requestId);
  next();
});
app.use(requestLogger);

app.use('/api/v1', apiRouter);

app.get('/', (_req, res) => {
  res.json({ name: 'TransfortHub API', status: 'running', health: '/api/health' });
});
app.get('/api/health', async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
});
app.use(notFound);
app.use(errorHandler);

export default app;
