import { runWithRequestContext } from '../utils/logContext.js';
import { logAccessEvent } from '../utils/structuredLogger.js';
import { sanitizeRequestPath } from '../utils/logSanitizer.js';

export default function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();
  runWithRequestContext(req, () => {
    res.once('finish', () => {
      const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const path = sanitizeRequestPath(req.originalUrl || req.path);
      void logAccessEvent({
        eventName: 'HTTP_REQUEST_COMPLETED',
        severity: res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARNING' : 'INFO',
        message: `${req.method} ${path} completed with ${res.statusCode}`,
        module: 'requestLogger',
        functionName: 'requestLogger',
        context: {
          request_path: path,
          http_status: res.statusCode,
          route: req.route?.path || null,
          metadata: { duration_ms: Math.round(elapsedMs), content_length: Number(res.getHeader('content-length')) || null },
        },
      });
    });
    next();
  });
}
