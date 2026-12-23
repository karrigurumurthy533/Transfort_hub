import { randomUUID } from 'node:crypto';
import ApiError from '../utils/ApiError.js';

export function normalizeSalaryPeriod(periodStart, periodEnd) {
  if (!(periodStart instanceof Date) || Number.isNaN(periodStart.getTime())
    || !(periodEnd instanceof Date) || Number.isNaN(periodEnd.getTime())) {
    throw new ApiError(400, 'Valid period_start and period_end values are required');
  }
  if (periodEnd < periodStart) throw new ApiError(400, 'period_end cannot be before period_start');
  if (periodStart.getUTCFullYear() !== periodEnd.getUTCFullYear()
    || periodStart.getUTCMonth() !== periodEnd.getUTCMonth()) {
    throw new ApiError(400, 'A salary payout period must be within one calendar month');
  }
  const year = periodStart.getUTCFullYear();
  const month = periodStart.getUTCMonth();
  return {
    salary_period: `${year}-${String(month + 1).padStart(2, '0')}`,
    period_start: new Date(Date.UTC(year, month, 1)),
    period_end: new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999)),
  };
}

export async function createUniqueSalaryTransaction(Transaction, values) {
  try {
    return await Transaction.create({ ...values, idempotency_key: randomUUID() });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'A payout already exists for this driver and salary period');
    }
    throw error;
  }
}

export async function persistUniquePayoutWebhookEvent(PayoutWebhookEvent, values) {
  try {
    return { event: await PayoutWebhookEvent.create(values), duplicate: false };
  } catch (error) {
    if (error?.code !== 11000) throw error;
    const event = await PayoutWebhookEvent.findOne({ provider_event_id: values.provider_event_id });
    if (!event) throw error;
    return { event, duplicate: true };
  }
}

export const ALLOWED_PREVIOUS_PAYOUT_STATES = Object.freeze({
  PENDING: ['SUBMITTING'],
  QUEUED: ['SUBMITTING', 'PENDING'],
  PROCESSING: ['SUBMITTING', 'PENDING', 'QUEUED'],
  PROCESSED: ['SUBMITTING', 'PENDING', 'QUEUED', 'PROCESSING'],
  FAILED: ['SUBMITTING', 'PENDING', 'QUEUED', 'PROCESSING'],
  REVERSED: ['PROCESSING', 'PROCESSED'],
  CANCELLED: ['SUBMITTING', 'PENDING', 'QUEUED'],
  REJECTED: ['SUBMITTING', 'PENDING'],
});

export function canApplyProviderPayoutState(current, next) {
  return ALLOWED_PREVIOUS_PAYOUT_STATES[next]?.includes(current) ?? false;
}

export function projectManagerDriverScope(unitManagerIds, activeOnly = true) {
  return {
    ...(activeOnly ? { status: 'active' } : {}),
    $or: [
      { assigned_unit_manager_id: { $in: unitManagerIds } },
      { assigned_unit_id: { $in: unitManagerIds } },
    ],
  };
}

export function maskBankAccountNumber(accountNumber) {
  const value = String(accountNumber ?? '');
  if (!value) return null;
  return `${'*'.repeat(Math.max(4, value.length - 4))}${value.slice(-4)}`;
}
