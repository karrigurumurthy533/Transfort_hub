import test from 'node:test';
import assert from 'node:assert/strict';
import ApiError from '../utils/ApiError.js';
import {
  canApplyProviderPayoutState,
  createUniqueSalaryTransaction,
  maskBankAccountNumber,
  normalizeSalaryPeriod,
  persistUniquePayoutWebhookEvent,
  projectManagerDriverScope,
} from '../services/payoutInvariants.js';

test('salary periods normalize to the same UTC calendar month', () => {
  const normalized = normalizeSalaryPeriod(
    new Date('2026-02-01T00:00:00.000Z'),
    new Date('2026-02-28T00:00:00.000Z'),
  );
  assert.equal(normalized.salary_period, '2026-02');
  assert.equal(normalized.period_start.toISOString(), '2026-02-01T00:00:00.000Z');
  assert.equal(normalized.period_end.toISOString(), '2026-02-28T23:59:59.999Z');
  assert.throws(() => normalizeSalaryPeriod(new Date('2026-01-31'), new Date('2026-02-01')), ApiError);
});

test('concurrent transaction inserts map a database unique-key conflict to 409', async () => {
  const records = new Set();
  const transactionModel = {
    async create(values) {
      const identity = `${values.driver_id}:${values.salary_period}`;
      if (records.has(identity)) {
        const error = new Error('duplicate key');
        error.code = 11000;
        throw error;
      }
      records.add(identity);
      return values;
    },
  };
  const values = { driver_id: 'driver-1', salary_period: '2026-02' };
  const results = await Promise.allSettled([
    createUniqueSalaryTransaction(transactionModel, values),
    createUniqueSalaryTransaction(transactionModel, values),
  ]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  const rejected = results.find((result) => result.status === 'rejected');
  assert.ok(rejected.reason instanceof ApiError);
  assert.equal(rejected.reason.status, 409);
});

test('provider payout state transitions do not move a payout back to an older state', () => {
  assert.equal(canApplyProviderPayoutState('PROCESSING', 'PROCESSED'), true);
  assert.equal(canApplyProviderPayoutState('PROCESSED', 'PROCESSING'), false);
  assert.equal(canApplyProviderPayoutState('REVERSED', 'PROCESSED'), false);
});

test('project manager scope uses server-resolved unit IDs and account numbers are masked', () => {
  const scope = projectManagerDriverScope(['unit-from-session'], false);
  assert.deepEqual(scope, { $or: [
    { assigned_unit_manager_id: { $in: ['unit-from-session'] } },
    { assigned_unit_id: { $in: ['unit-from-session'] } },
  ] });
  assert.equal(maskBankAccountNumber('123456789012'), '********9012');
});

test('duplicate provider webhook event IDs return the existing event for safe replay handling', async () => {
  const event = { provider_event_id: 'evt-1', state: 'PROCESSED' };
  const eventModel = {
    async create() {
      const error = new Error('duplicate key');
      error.code = 11000;
      throw error;
    },
    async findOne(filter) {
      return filter.provider_event_id === event.provider_event_id ? event : null;
    },
  };
  const persisted = await persistUniquePayoutWebhookEvent(eventModel, { provider_event_id: 'evt-1' });
  assert.equal(persisted.duplicate, true);
  assert.equal(persisted.event, event);
});
