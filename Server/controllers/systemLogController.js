import { AccessLog, ApplicationLog, AuditLog, ErrorLog } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sanitizeLogData } from '../utils/logSanitizer.js';

const SOURCES = [
  { name: 'application', model: ApplicationLog, dateField: 'timestamp' },
  { name: 'error', model: ErrorLog, dateField: 'created_at' },
  { name: 'audit', model: AuditLog, dateField: 'timestamp' },
  { name: 'access', model: AccessLog, dateField: 'timestamp' },
];
const SEVERITIES = ['SUCCESS', 'INFO', 'DEBUG', 'WARNING', 'ERROR', 'CRITICAL', 'SECURITY'];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseDate(value, endOfDay = false) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Invalid log date filter');
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) date.setUTCHours(23, 59, 59, 999);
  return date;
}

function queryFor(source, { from, to, environment, severity, service, search, requestId, correlationId }) {
  const query = {};
  if (from || to) query[source.dateField] = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  if (environment) query.environment = environment;
  if (severity === 'ERROR' && source.name === 'error') query.severity = { $in: ['ERROR', null] };
  else if (severity) query.severity = severity;
  if (service) query.service = service;
  if (requestId) query.request_id = new RegExp(escapeRegex(requestId), 'i');
  if (correlationId) query.correlation_id = new RegExp(escapeRegex(correlationId), 'i');
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ event_name: pattern }, { action: pattern }, { message: pattern }, { entity_type: pattern }, { entity_id: pattern }, { error_code: pattern }];
  }
  return query;
}

function normalizeLog(log, source) {
  const row = log.toObject ? log.toObject() : log;
  return {
    id: row.log_id || String(row._id),
    source,
    event_name: row.event_name || row.action || 'LEGACY_LOG_EVENT',
    severity: row.severity || (source === 'error' ? 'ERROR' : 'INFO'),
    service: row.service || 'transporthub-api',
    environment: row.environment || 'legacy/unknown',
    message: sanitizeLogData(row.message || row.action || 'Recorded audit event'),
    error_code: row.error_code || null,
    request_id: row.request_id || null,
    correlation_id: row.correlation_id || null,
    user_id: row.user_id || row.actor_user_id || null,
    user_role: row.user_role || null,
    http_method: row.http_method || row.method || null,
    http_status: row.http_status || row.status_code || null,
    module: row.module || null,
    function_name: row.function_name || null,
    metadata: sanitizeLogData(row.metadata || {}),
    timestamp: row.timestamp || row.created_at || null,
  };
}

export const listSystemLogs = asyncHandler(async (req, res) => {
  if (req.authUser?.role !== 'admin') throw new ApiError(403, 'Only administrators can view system logs');
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
  const from = parseDate(typeof req.query.from === 'string' ? req.query.from : null);
  const to = parseDate(typeof req.query.to === 'string' ? req.query.to : null, true);
  if (from && to && from > to) throw new ApiError(400, 'Log date range is invalid');
  const severity = typeof req.query.severity === 'string' ? req.query.severity.toUpperCase() : '';
  if (severity && !SEVERITIES.includes(severity)) throw new ApiError(400, 'Invalid log severity');
  const filters = {
    from, to,
    environment: typeof req.query.environment === 'string' ? req.query.environment.slice(0, 80) : '',
    severity,
    service: typeof req.query.service === 'string' ? req.query.service.slice(0, 100) : '',
    search: typeof req.query.search === 'string' ? req.query.search.slice(0, 120) : '',
    requestId: typeof req.query.requestId === 'string' ? req.query.requestId.slice(0, 128) : '',
    correlationId: typeof req.query.correlationId === 'string' ? req.query.correlationId.slice(0, 128) : '',
  };
  const sourceResults = await Promise.all(SOURCES.map(async (source) => {
    const filter = queryFor(source, filters);
    const [count, rows] = await Promise.all([
      source.model.countDocuments(filter),
      source.model.find(filter).sort({ [source.dateField]: -1, _id: -1 }).limit(page * limit).lean(),
    ]);
    return { source, count, rows };
  }));
  const allRows = sourceResults.flatMap(({ source, rows }) => rows.map((row) => normalizeLog(row, source.name)))
    .sort((left, right) => new Date(right.timestamp || 0) - new Date(left.timestamp || 0));
  const total = sourceResults.reduce((sum, source) => sum + source.count, 0);
  const items = allRows.slice((page - 1) * limit, page * limit);
  const countBySeverity = async (value) => Promise.all(SOURCES.map((source) => {
    const query = queryFor(source, filters);
    query.severity = value;
    return model.countDocuments(query);
  })).then((values) => values.reduce((sum, valueCount) => sum + valueCount, 0));
  const [success, error, warning, critical, security, serviceCounts, environments] = await Promise.all([
    countBySeverity('SUCCESS'), countBySeverity('ERROR'), countBySeverity('WARNING'), countBySeverity('CRITICAL'), countBySeverity('SECURITY'),
    Promise.all(SOURCES.map((source) => source.model.aggregate([{ $match: queryFor(source, filters) }, { $group: { _id: '$service', count: { $sum: 1 } } }]).catch(() => []))).then((groups) => groups.flat().reduce((acc, item) => { const key = item._id || 'transporthub-api'; acc[key] = (acc[key] || 0) + item.count; return acc; }, {})),
    Promise.all(SOURCES.map(({ model }) => model.distinct('environment'))).then((items) => [...new Set(items.flat().filter(Boolean))].sort()),
  ]);
  res.json({ data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) }, summary: { success, error, warning, critical, security, services: serviceCounts, environments } });
});
