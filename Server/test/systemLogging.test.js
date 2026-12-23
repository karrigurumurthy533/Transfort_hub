import test from 'node:test';
import assert from 'node:assert/strict';
import { AuditLog, ApplicationLog } from '../models/index.js';
import { authorizeRoles } from '../middlewares/authMiddleware.js';
import { recordAuditLog } from '../utils/auditLogger.js';
import { sanitizeLogData, sanitizeRequestPath } from '../utils/logSanitizer.js';
import { logEvent } from '../utils/structuredLogger.js';

test('log sanitization redacts credentials, contact details, and sensitive field values', () => {
  const clean = sanitizeLogData({ password: 'secret', authorization: 'Bearer abc.def', otp: '112233', email: 'driver@example.com', phone: '+1 555 123 4567', amount_paise: 850000 });
  assert.equal(clean.password, '[REDACTED]');
  assert.equal(clean.authorization, '[REDACTED]');
  assert.equal(clean.otp, '[REDACTED]');
  assert.equal(clean.email, '[REDACTED]');
  assert.equal(clean.phone, '[REDACTED]');
  assert.equal(clean.amount_paise, 850000);
  assert.equal(sanitizeRequestPath('/api/driver/15551234567/profile?token=secret'), '/api/driver/[REDACTED]/profile');
});

test('structured application logging persists a categorized event with a unique log id', async () => {
  const originalCreate = ApplicationLog.create;
  let written;
  ApplicationLog.create = async (value) => { written = value; return value; };
  try {
    const id = await logEvent({ eventName: 'TEST_SUCCESS', severity: 'SUCCESS', message: 'operation completed', metadata: { email: 'person@example.com' } });
    assert.equal(id, written.log_id);
    assert.equal(written.severity, 'SUCCESS');
    assert.equal(written.metadata.email, '[REDACTED]');
    assert.equal(written.service, 'transporthub-api');
    assert.ok(written.timestamp instanceof Date);
  } finally {
    ApplicationLog.create = originalCreate;
  }
});

test('ordinary application log persistence failure does not reject business execution', async () => {
  const originalCreate = ApplicationLog.create;
  const originalConsoleError = console.error;
  ApplicationLog.create = async () => { throw new Error('database unavailable'); };
  console.error = () => undefined;
  try {
    assert.equal(await logEvent({ eventName: 'BEST_EFFORT_TEST', severity: 'INFO', message: 'test event' }), null);
  } finally {
    ApplicationLog.create = originalCreate;
    console.error = originalConsoleError;
  }
});

test('financial audit persistence failures reject strict operations', async () => {
  const originalCreate = AuditLog.create;
  AuditLog.create = async () => { throw new Error('database unavailable'); };
  try {
    await assert.rejects(recordAuditLog({ action: 'SALARY_PAYOUT_SUCCEEDED', entityType: 'Transaction', entityId: 't1', throwOnFailure: true }), /database unavailable/);
  } finally {
    AuditLog.create = originalCreate;
  }
});

test('log viewer role gate rejects non-admin users before controller access', async () => {
  const middleware = authorizeRoles('admin');
  let receivedError;
  middleware({ authUser: { id: 'pm1', role: 'project_manager' } }, {}, (error) => { receivedError = error; });
  assert.equal(receivedError?.status, 403);
});
