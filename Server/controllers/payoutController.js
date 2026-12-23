import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import { Admin, Bank, Driver, PayoutWebhookEvent, Transaction } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';
import { ALLOWED_PREVIOUS_PAYOUT_STATES, createUniqueSalaryTransaction, maskBankAccountNumber, normalizeSalaryPeriod, persistUniquePayoutWebhookEvent, projectManagerDriverScope } from '../services/payoutInvariants.js';
import {
  createBankFundAccount,
  createContact,
  createPayout,
  getPayoutByReference,
  getPayout,
  normalizePayoutNarration,
  verifyWebhookSignature,
} from '../services/razorpayPayout.js';

function paiseFromAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 1) throw new ApiError(400, 'amount must be at least 1 INR');
  const paise = Math.round(amount * 100);
  if (!Number.isSafeInteger(paise) || paise < 100) throw new ApiError(400, 'amount is invalid');
  return paise;
}

async function assertPayoutDriverScope(authUser, driverId) {
  if (authUser.role === 'admin') return;
  const scope = await scopedDriverFilter(authUser, false);
  const driver = await Driver.exists({ ...scope, _id: driverId });
  if (!driver) throw new ApiError(404, 'Payout not found in your assigned scope');
}

function payoutView(payout, driver = null) {
  return {
    id: String(payout._id),
    driver_id: String(payout.driver_id),
    driver_name: driver?.full_name ?? null,
    driver_code: driver?.user_code ?? null,
    period_start: payout.period_start,
    period_end: payout.period_end,
    salary_period: payout.salary_period ?? null,
    amount: payout.amount_paise / 100,
    amount_paise: payout.amount_paise,
    currency: payout.currency,
    status: payout.status,
    mode: payout.mode,
    reference_id: payout.reference_id,
    narration: payout.narration ?? null,
    razorpay_payout_id: payout.razorpay_payout_id ?? null,
    utr: payout.utr ?? null,
    failure_reason: payout.failure_reason ?? null,
    processed_at: payout.processed_at ?? null,
    created_at: payout.created_at,
  };
}

export const createSalaryPayout = asyncHandler(async (req, res) => {
  const driverId = String(req.body?.driver_id ?? '').trim();
  const periodStart = req.body?.period_start ? new Date(req.body.period_start) : null;
  const periodEnd = req.body?.period_end ? new Date(req.body.period_end) : null;
  if (!mongoose.Types.ObjectId.isValid(driverId)) throw new ApiError(400, 'driver_id is required');
  const salaryPeriod = normalizeSalaryPeriod(periodStart, periodEnd);

  const driverScope = await scopedActiveDriverFilter(req.authUser);
  const [driver, bank] = await Promise.all([
    Driver.findOne({ ...driverScope, _id: driverId }).select('_id full_name user_code email mobile_number'),
    Bank.findOne({ driver_id: driverId }),
  ]);
  if (!driver) throw new ApiError(404, 'Active driver not found');
  const existing = await Transaction.findOne({
    driver_id: driver._id,
    $or: [
      { salary_period: salaryPeriod.salary_period },
      { salary_period: { $exists: false }, period_start: { $gte: salaryPeriod.period_start, $lte: salaryPeriod.period_end } },
    ],
  }).select('_id').lean();
  if (existing) throw new ApiError(409, 'A payout already exists for this driver and salary period');
  if (!bank) throw new ApiError(409, 'Driver bank details are missing');
  if (!bank.account_holder_name || !bank.account_number || !bank.ifsc_code) {
    throw new ApiError(409, 'Driver bank account, holder name, and IFSC code are required');
  }

  const narration = normalizePayoutNarration(req.body?.narration, `Salary ${driver.user_code}`);
  const amountPaise = paiseFromAmount(req.body?.amount);
  const mode = String(req.body?.mode ?? 'IMPS').toUpperCase();
  if (!['NEFT', 'IMPS'].includes(mode)) throw new ApiError(400, 'mode must be NEFT or IMPS');
  const referenceId = `sal-${randomUUID()}`;
  const payout = await createUniqueSalaryTransaction(Transaction, {
    driver_id: driver._id,
    ...salaryPeriod,
    amount_paise: amountPaise,
    mode,
    reference_id: referenceId,
    narration,
    bank_snapshot: {
      account_holder_name: bank.account_holder_name,
      account_number: bank.account_number,
      ifsc_code: bank.ifsc_code,
      bank_name: bank.bank_name,
      branch_name: bank.branch_name ?? null,
      upi_id: bank.upi_id ?? null,
    },
    created_by: req.authUser.id,
  });

  await recordAuditLog({
    actorUserId: req.authUser.id,
    action: 'SALARY_PAYOUT_CREATED',
    entityType: 'Transaction',
    entityId: payout._id,
    metadata: { transaction_id: String(payout._id), driver_id: String(driver._id), amount_paise: amountPaise, salary_period: payout.salary_period, from_status: null, to_status: payout.status, period_start: periodStart, period_end: periodEnd },
    throwOnFailure: true,
  });

  res.status(201).json({ message: 'Salary payout created', payout: payoutView(payout, driver) });
});

export const getSalaryPayoutBankDetails = asyncHandler(async (req, res) => {
  const { driverId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(driverId)) throw new ApiError(400, 'driverId is invalid');

  const driverFilter = { _id: driverId, status: 'active' };
  if (req.authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    driverFilter.$or = [
      { assigned_unit_manager_id: { $in: unitManagerIds } },
      { assigned_unit_id: { $in: unitManagerIds } },
    ];
  }

  const driver = await Driver.findOne(driverFilter).select('_id');
  if (!driver) throw new ApiError(404, 'Active driver not found in your scope');
  const bank = await Bank.findOne({ driver_id: driver._id });
  if (!bank) throw new ApiError(409, 'Driver bank details are missing');

  res.json({
    bank_details: {
      account_holder_name: bank.account_holder_name,
      account_number: maskBankAccountNumber(bank.account_number),
      account_number_last4: String(bank.account_number).slice(-4),
      ifsc_code: bank.ifsc_code,
      bank_name: bank.bank_name,
      branch_name: bank.branch_name ?? null,
      upi_id: bank.upi_id ?? null,
    },
  });
});

const PROVIDER_STATUS = {
  pending: 'PENDING', queued: 'QUEUED', processing: 'PROCESSING',
  processed: 'PROCESSED', failed: 'FAILED', reversed: 'REVERSED',
  cancelled: 'CANCELLED', rejected: 'REJECTED',
};

async function recordPayoutState(payout, providerPayout, actorUserId, action, extraMetadata = {}) {
  const nextStatus = PROVIDER_STATUS[providerPayout.status];
  if (!nextStatus) throw new ApiError(502, 'Razorpay returned an unsupported payout status');
  const updated = await Transaction.findOneAndUpdate({
    _id: payout._id,
    status: { $in: ALLOWED_PREVIOUS_PAYOUT_STATES[nextStatus] },
  }, {
    $set: {
      status: nextStatus,
      razorpay_payout_id: providerPayout.id,
      razorpay_fund_account_id: providerPayout.fund_account_id || payout.razorpay_fund_account_id || null,
      utr: providerPayout.utr || payout.utr || null,
      failure_reason: ['failed', 'rejected', 'cancelled'].includes(providerPayout.status)
        ? providerPayout.failure_reason || providerPayout.status_details?.description || null : null,
      processed_at: nextStatus === 'PROCESSED' ? payout.processed_at || new Date() : payout.processed_at || null,
      processing_started_at: null,
    },
  }, { new: true });
  if (updated && (updated.status !== payout.status || action)) {
    const stateAction = action || (updated.status === 'PROCESSED'
      ? 'SALARY_PAYOUT_SUCCEEDED'
      : updated.status === 'REVERSED'
        ? 'SALARY_PAYOUT_REVERSED'
        : ['FAILED', 'CANCELLED', 'REJECTED'].includes(updated.status)
          ? 'SALARY_PAYOUT_FAILED' : 'SALARY_PAYOUT_STATE_CHANGED');
    await recordAuditLog({
      actorUserId: actorUserId || null,
      action: stateAction,
      severity: updated.status === 'PROCESSED' ? 'SUCCESS' : ['FAILED', 'CANCELLED', 'REJECTED'].includes(updated.status) ? 'ERROR' : 'INFO',
      message: `Salary payout changed from ${payout.status} to ${updated.status}`,
      entityType: 'Transaction',
      entityId: payout._id,
      metadata: {
        provider_reference: providerPayout.id,
        from_status: payout.status,
        to_status: updated.status,
        transaction_id: String(payout._id),
        salary_period: payout.salary_period || null,
        amount_paise: payout.amount_paise,
        ...extraMetadata,
      },
      throwOnFailure: true,
    });
  }
  return updated || Transaction.findById(payout._id);
}

async function claimPayout(payoutId) {
  return Transaction.findOneAndUpdate({ _id: payoutId, status: 'DRAFT' }, {
    $set: { status: 'SUBMITTING', processing_started_at: new Date() },
  }, { new: true });
}

async function submitPayoutToRazorpay(payoutId, actorUserId) {
  let payout = await claimPayout(payoutId);
  if (!payout) throw new ApiError(409, 'Payout is already processing or requires reconciliation');
  try {
    await recordAuditLog({
      actorUserId,
      action: 'SALARY_PAYOUT_PROCESSING_STARTED',
      severity: 'INFO',
      entityType: 'Transaction',
      entityId: payout._id,
      metadata: { transaction_id: String(payout._id), driver_id: String(payout.driver_id), amount_paise: payout.amount_paise, salary_period: payout.salary_period || null, from_status: 'DRAFT', to_status: 'SUBMITTING' },
      throwOnFailure: true,
    });
  } catch (error) {
    await Transaction.updateOne({ _id: payout._id, status: 'SUBMITTING' }, { $set: { status: 'DRAFT', processing_started_at: null } });
    throw error;
  }
  let payoutRequestStarted = false;
  try {
    payout.narration = normalizePayoutNarration(payout.narration);
    const [driver, bank] = await Promise.all([
      Driver.findById(payout.driver_id).select('_id full_name user_code email mobile_number'),
      Bank.findOne({ driver_id: payout.driver_id }),
    ]);
    if (!driver || !bank) throw new ApiError(409, 'Driver or bank details are missing');
    const snapshot = payout.bank_snapshot || {};
    if (!snapshot.account_holder_name || !snapshot.account_number || !snapshot.ifsc_code) {
      throw new ApiError(409, 'Payout has no complete beneficiary snapshot');
    }
    if (snapshot.account_holder_name !== bank.account_holder_name
      || snapshot.account_number !== bank.account_number
      || snapshot.ifsc_code !== bank.ifsc_code) {
      throw new ApiError(409, 'Driver bank details changed after payout creation; review the beneficiary before processing');
    }

    let contactId = bank.razorpay_contact_id;
    if (!contactId) {
      const contact = await createContact(driver);
      contactId = contact.id;
      await Bank.updateOne({ _id: bank._id, razorpay_contact_id: null }, { $set: { razorpay_contact_id: contactId } });
      const currentBank = await Bank.findById(bank._id).select('razorpay_contact_id').lean();
      contactId = currentBank?.razorpay_contact_id || contactId;
    }
    let fundAccountId = payout.razorpay_fund_account_id;
    if (!fundAccountId) {
      const fundAccount = await createBankFundAccount(contactId, snapshot);
      fundAccountId = fundAccount.id;
      payout = await Transaction.findOneAndUpdate({ _id: payout._id, status: 'SUBMITTING', razorpay_fund_account_id: null }, {
        $set: { razorpay_fund_account_id: fundAccountId },
      }, { new: true });
      if (!payout) throw new ApiError(409, 'Payout state changed during fund-account setup');
    }
    payoutRequestStarted = true;
    const providerPayout = await createPayout({
      fundAccountId,
      amountPaise: payout.amount_paise,
      referenceId: payout.reference_id,
      narration: payout.narration,
      mode: payout.mode,
      idempotencyKey: payout.idempotency_key || String(payout._id),
    });
    const updated = await recordPayoutState(payout, providerPayout, actorUserId);
    return { payout: updated, driver };
  } catch (error) {
    if (!payoutRequestStarted) {
      await Transaction.updateOne({ _id: payout._id, status: 'SUBMITTING' }, {
        $set: { status: 'DRAFT', processing_started_at: null, failure_reason: error.message || 'Payout setup failed' },
      });
    }
    await recordAuditLog({
      actorUserId,
      action: payoutRequestStarted ? 'SALARY_PAYOUT_SUBMISSION_UNCERTAIN' : 'SALARY_PAYOUT_SUBMISSION_FAILED',
      severity: payoutRequestStarted ? 'WARNING' : 'ERROR',
      entityType: 'Transaction',
      entityId: payout._id,
      metadata: { transaction_id: String(payout._id), driver_id: String(payout.driver_id), amount_paise: payout.amount_paise, salary_period: payout.salary_period || null, provider_reference: payout.reference_id, from_status: 'SUBMITTING', to_status: payoutRequestStarted ? 'SUBMITTING' : 'DRAFT' },
      throwOnFailure: true,
    });
    throw error;
  }
}

export const confirmSalaryPayoutBeneficiary = asyncHandler(async (req, res) => {
  const { payoutId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(payoutId)) throw new ApiError(400, 'payoutId is invalid');
  const payout = await getScopedPayout(req.authUser, payoutId);
  if (payout.status !== 'DRAFT') throw new ApiError(409, 'Beneficiary details can only be reviewed before payout submission');
  const bank = await Bank.findOne({ driver_id: payout.driver_id });
  if (!bank?.account_holder_name || !bank?.account_number || !bank?.ifsc_code) {
    throw new ApiError(409, 'Complete bank details are required');
  }
  const updated = await Transaction.findOneAndUpdate({ _id: payout._id, status: 'DRAFT' }, {
    $set: {
      bank_snapshot: {
        account_holder_name: bank.account_holder_name,
        account_number: bank.account_number,
        ifsc_code: bank.ifsc_code,
        bank_name: bank.bank_name,
        branch_name: bank.branch_name ?? null,
        upi_id: bank.upi_id ?? null,
      },
      beneficiary_reviewed_by: req.authUser.id,
      beneficiary_reviewed_at: new Date(),
      failure_reason: null,
    },
  }, { new: true });
  if (!updated) throw new ApiError(409, 'Payout state changed while beneficiary details were being reviewed');
  await recordAuditLog({
    actorUserId: req.authUser.id,
    action: 'SALARY_PAYOUT_BENEFICIARY_REVIEWED',
    entityType: 'Transaction',
    entityId: updated._id,
    metadata: { transaction_id: String(updated._id), amount_paise: updated.amount_paise, salary_period: updated.salary_period || null, provider_reference: updated.reference_id, from_status: 'DRAFT', to_status: 'DRAFT' },
    throwOnFailure: true,
  });
  const driver = await Driver.findById(updated.driver_id).select('_id full_name user_code');
  res.json({ payout: payoutView(updated, driver) });
});

async function getScopedPayout(authUser, payoutId) {
  const payout = await Transaction.findById(payoutId);
  if (!payout) throw new ApiError(404, 'Salary payout not found');
  await assertPayoutDriverScope(authUser, payout.driver_id);
  return payout;
}

async function prepareConfirmedFailureRetry(payout, actorUserId) {
  if (!payout.razorpay_payout_id) {
    throw new ApiError(409, 'Payout outcome is uncertain; reconcile it before retrying');
  }
  const remote = await getPayout(payout.razorpay_payout_id);
  if (!['failed', 'rejected', 'cancelled'].includes(remote.status)) {
    await recordPayoutState(payout, remote, actorUserId);
    throw new ApiError(409, 'Razorpay has not confirmed a final failed payout; reconcile it before retrying');
  }

  const nextReferenceId = `sal-${randomUUID()}`;
  const nextIdempotencyKey = randomUUID();
  const retried = await Transaction.findOneAndUpdate({
    _id: payout._id,
    status: payout.status,
    razorpay_payout_id: payout.razorpay_payout_id,
  }, {
    $push: {
      payout_attempts: {
        idempotency_key: payout.idempotency_key || String(payout._id),
        reference_id: payout.reference_id,
        razorpay_payout_id: payout.razorpay_payout_id,
        razorpay_fund_account_id: payout.razorpay_fund_account_id || null,
        mode: payout.mode,
        status: PROVIDER_STATUS[remote.status],
        utr: remote.utr || null,
        failure_reason: remote.failure_reason || remote.status_details?.description || null,
      },
    },
    $set: {
      status: 'DRAFT',
      reference_id: nextReferenceId,
      idempotency_key: nextIdempotencyKey,
      razorpay_payout_id: null,
      failure_reason: null,
      processed_at: null,
      utr: null,
      processing_started_at: null,
    },
  }, { new: true });
  if (!retried) throw new ApiError(409, 'Payout state changed during retry preparation');
  await recordAuditLog({
    actorUserId,
    action: 'SALARY_PAYOUT_RETRY_CREATED',
    entityType: 'Transaction',
    entityId: payout._id,
    metadata: {
      transaction_id: String(payout._id),
      driver_id: String(payout.driver_id),
      amount_paise: payout.amount_paise,
      salary_period: payout.salary_period || null,
      from_status: payout.status,
      to_status: 'DRAFT',
      provider_reference: payout.razorpay_payout_id,
      prior_status: PROVIDER_STATUS[remote.status],
      next_reference: nextReferenceId,
    },
    throwOnFailure: true,
  });
  return retried;
}

export const processSalaryPayout = asyncHandler(async (req, res) => {
  const { payoutId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(payoutId)) throw new ApiError(400, 'payoutId is invalid');
  let payout = await getScopedPayout(req.authUser, payoutId);
  if (['FAILED', 'REJECTED', 'CANCELLED'].includes(payout.status)) {
    payout = await prepareConfirmedFailureRetry(payout, req.authUser.id);
  }
  const { payout: submitted, driver } = await submitPayoutToRazorpay(payout._id, req.authUser.id);
  res.json({ message: 'Payout submitted to Razorpay', payout: payoutView(submitted, driver) });
});

async function scopedDriverFilter(authUser, activeOnly = true) {
  if (authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: authUser.id }).distinct('_id');
    return projectManagerDriverScope(unitManagerIds, activeOnly);
  }
  return activeOnly ? { status: 'active' } : {};
}

async function scopedActiveDriverFilter(authUser) {
  return scopedDriverFilter(authUser, true);
}

function monthPeriod(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month || ''))) throw new ApiError(400, 'month is required in YYYY-MM format');
  const [year, monthNumber] = month.split('-').map(Number);
  return {
    start: new Date(Date.UTC(year, monthNumber - 1, 1)),
    end: new Date(Date.UTC(year, monthNumber, 0, 23, 59, 59, 999)),
  };
}

export const getBulkSalaryPayoutPreview = asyncHandler(async (req, res) => {
  const { start } = monthPeriod(String(req.query.month || ''));
  const drivers = await Driver.find(await scopedActiveDriverFilter(req.authUser))
    .select('_id full_name user_code mobile_number').sort({ full_name: 1 }).lean();
  const ids = drivers.map((driver) => driver._id);
  const [banks, existing] = await Promise.all([
    Bank.find({ driver_id: { $in: ids } }).select('driver_id account_holder_name account_number ifsc_code bank_name branch_name').lean(),
    Transaction.find({
      driver_id: { $in: ids },
      $or: [
        { salary_period: `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}` },
        { salary_period: { $exists: false }, period_start: { $gte: start, $lte: end } },
      ],
    }).select('_id driver_id status amount_paise razorpay_payout_id').lean(),
  ]);
  const bankMap = new Map(banks.map((bank) => [String(bank.driver_id), bank]));
  const existingMap = new Map(existing.map((payout) => [String(payout.driver_id), payout]));
  res.json({ month: req.query.month, drivers: drivers.map((driver) => {
    const bank = bankMap.get(String(driver._id));
    const payout = existingMap.get(String(driver._id));
    return {
      id: String(driver._id), full_name: driver.full_name, user_code: driver.user_code, mobile_number: driver.mobile_number,
      bank_details: bank ? { account_holder_name: bank.account_holder_name, account_number: maskBankAccountNumber(bank.account_number), account_number_last4: String(bank.account_number).slice(-4), ifsc_code: bank.ifsc_code, bank_name: bank.bank_name, branch_name: bank.branch_name ?? null } : null,
      existing_payout: payout ? { id: String(payout._id), status: payout.status, amount: payout.amount_paise / 100, razorpay_payout_id: payout.razorpay_payout_id ?? null } : null,
    };
  }) });
});

export const processBulkSalaryPayouts = asyncHandler(async (req, res) => {
  const month = String(req.body?.month || '');
  const { start, end } = monthPeriod(month);
  const rows = req.body?.payouts;
  const mode = String(req.body?.mode || 'IMPS').toUpperCase();
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 100) throw new ApiError(400, 'payouts must contain between 1 and 100 drivers');
  if (!['NEFT', 'IMPS'].includes(mode)) throw new ApiError(400, 'mode must be NEFT or IMPS');
  const ids = rows.map((row) => String(row?.driver_id || ''));
  if (ids.some((id) => !mongoose.Types.ObjectId.isValid(id)) || new Set(ids).size !== ids.length) {
    throw new ApiError(400, 'Each driver_id must be valid and unique');
  }
  const allowedDrivers = await Driver.find({ ...await scopedActiveDriverFilter(req.authUser), _id: { $in: ids } }).select('_id').lean();
  if (allowedDrivers.length !== ids.length) throw new ApiError(403, 'One or more drivers are outside your scope or inactive');

  const results = [];
  for (const row of rows) {
    const driverId = String(row.driver_id);
    let payout;
    try {
      const salaryPeriod = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`;
      const existing = await Transaction.findOne({
        driver_id: driverId,
        $or: [
          { salary_period: salaryPeriod },
          { salary_period: { $exists: false }, period_start: { $gte: start, $lte: end } },
        ],
      });
      if (existing) {
        results.push({ driver_id: driverId, status: 'SKIPPED', message: `A payout already exists (${existing.status})` });
        continue;
      }
      const [driver, bank] = await Promise.all([
        Driver.findById(driverId).select('_id full_name user_code email mobile_number'),
        Bank.findOne({ driver_id: driverId }),
      ]);
      if (!bank?.account_holder_name || !bank?.account_number || !bank?.ifsc_code) throw new ApiError(409, 'Complete bank details are required');
      const amountPaise = paiseFromAmount(row.amount);
      payout = await createUniqueSalaryTransaction(Transaction, {
        driver_id: driver._id, salary_period: salaryPeriod, period_start: start, period_end: end, amount_paise: amountPaise, mode,
        reference_id: `sal-${randomUUID()}`, narration: normalizePayoutNarration(null, `Salary ${driver.user_code}`),
        bank_snapshot: { account_holder_name: bank.account_holder_name, account_number: bank.account_number, ifsc_code: bank.ifsc_code, bank_name: bank.bank_name, branch_name: bank.branch_name ?? null },
        created_by: req.authUser.id,
      });
      await recordAuditLog({
        actorUserId: req.authUser.id,
        action: 'SALARY_PAYOUT_CREATED',
        entityType: 'Transaction',
        entityId: payout._id,
        metadata: { transaction_id: String(payout._id), driver_id: driverId, amount_paise: amountPaise, salary_period: salaryPeriod, from_status: null, to_status: payout.status },
        throwOnFailure: true,
      });
      const submitted = await submitPayoutToRazorpay(payout._id, req.authUser.id);
      results.push({ driver_id: driverId, status: submitted.payout.status, payout: payoutView(submitted.payout, submitted.driver) });
    } catch (error) {
      const current = payout ? await Transaction.findById(payout._id).select('status').lean() : null;
      if (!payout && error?.status === 409 && String(error.message).includes('already exists for this driver and salary period')) {
        results.push({ driver_id: driverId, status: 'SKIPPED', message: 'A payout already exists for this driver and salary period' });
        continue;
      }
      results.push({ driver_id: driverId, status: current?.status || 'FAILED', payout_id: payout ? String(payout._id) : null, message: error.message || 'Payout submission failed' });
    }
  }
  res.json({
    month,
    total: rows.length,
    submitted: results.filter((result) => ['PENDING', 'QUEUED', 'PROCESSING', 'PROCESSED', 'REVERSED'].includes(result.status)).length,
    failed: results.filter((result) => ['FAILED', 'CANCELLED', 'REJECTED'].includes(result.status)).length,
    skipped: results.filter((result) => result.status === 'SKIPPED').length,
    uncertain: results.filter((result) => result.status === 'SUBMITTING').length,
    results,
  });
});

export const refreshSalaryPayout = asyncHandler(async (req, res) => {
  const { payoutId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(payoutId)) throw new ApiError(400, 'payoutId is invalid');
  const payout = await getScopedPayout(req.authUser, payoutId);
  const remote = payout.razorpay_payout_id
    ? await getPayout(payout.razorpay_payout_id)
    : await getPayoutByReference(payout.reference_id);
  if (!remote) throw new ApiError(409, 'No provider payout is visible yet; leave this payout for reconciliation and do not retry it');
  const updated = await recordPayoutState(payout, remote, req.authUser.id);
  await recordAuditLog({
    actorUserId: req.authUser.id,
    action: 'SALARY_PAYOUT_RECONCILIATION_CHECKED',
    severity: ['processed', 'failed', 'rejected', 'cancelled'].includes(remote.status) ? 'SUCCESS' : 'INFO',
    entityType: 'Transaction',
    entityId: updated._id,
    metadata: { transaction_id: String(updated._id), driver_id: String(updated.driver_id), amount_paise: updated.amount_paise, salary_period: updated.salary_period || null, from_status: payout.status, to_status: updated.status, provider_status: remote.status, provider_reference: remote.id },
    throwOnFailure: true,
  });
  const driver = await Driver.findById(updated.driver_id).select('_id full_name user_code');
  res.json({ payout: payoutView(updated, driver) });
});

export const listSalaryPayouts = asyncHandler(async (req, res) => {
  const driverScope = await scopedDriverFilter(req.authUser, false);
  const scopedDriverIds = req.authUser.role === 'admin'
    ? null : await Driver.find(driverScope).distinct('_id');
  const filter = scopedDriverIds === null ? {} : { driver_id: { $in: scopedDriverIds } };
  const [payouts, grouped] = await Promise.all([
    Transaction.find(filter).sort({ created_at: -1 }).limit(500).lean(),
    Transaction.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 }, amount_paise: { $sum: '$amount_paise' } } },
    ]),
  ]);
  const ids = [...new Set(payouts.map((payout) => String(payout.driver_id)))];
  const drivers = await Driver.find({ _id: { $in: ids } }).select('_id full_name user_code').lean();
  const driverMap = new Map(drivers.map((driver) => [String(driver._id), driver]));
  const totals = new Map(grouped.map((row) => [row._id, row]));
  const summary = {
    total: grouped.reduce((sum, row) => sum + row.amount_paise, 0) / 100,
    paid: (totals.get('PROCESSED')?.amount_paise || 0) / 100,
    processing: ['SUBMITTING', 'PENDING', 'QUEUED', 'PROCESSING'].reduce((sum, status) => sum + (totals.get(status)?.count || 0), 0),
    failed: ['FAILED', 'REVERSED', 'CANCELLED', 'REJECTED'].reduce((sum, status) => sum + (totals.get(status)?.count || 0), 0),
  };
  res.json({
    summary,
    payouts: payouts.map((payout) => payoutView(payout, driverMap.get(String(payout.driver_id)))),
  });
});

export const exportBankSalaryBatch = asyncHandler(async (req, res) => {
  const month = String(req.query.month || '');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new ApiError(400, 'month is required in YYYY-MM format');

  const driverFilter = {};
  if (req.authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    driverFilter.$or = [
      { assigned_unit_manager_id: { $in: unitManagerIds } },
      { assigned_unit_id: { $in: unitManagerIds } },
    ];
  }

  const drivers = await Driver.find(driverFilter).select('_id full_name user_code mobile_number status').sort({ full_name: 1, _id: 1 }).lean();
  const driverIds = drivers.map((driver) => driver._id);
  const banks = await Bank.find({ driver_id: { $in: driverIds } })
    .select('driver_id account_holder_name account_number ifsc_code bank_name branch_name')
    .lean();
  const bankMap = new Map(banks.map((bank) => [String(bank.driver_id), bank]));

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TransfortHub';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet('Salary Bank Transfer');
  sheet.addRow(['Monthly Driver Salary Bank Transfer']);
  sheet.addRow([`Salary month: ${month}`]);
  sheet.addRow([]);
  const headers = ['Driver Code', 'Driver Name', 'Mobile Number', 'Driver Status', 'Beneficiary Name', 'Account Number', 'IFSC Code', 'Bank Name', 'Branch', 'Amount (INR)', 'Salary Month', 'Bank Details Status'];
  const headerRow = sheet.addRow(headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF102957' } };

  drivers.forEach((driver) => {
    const bank = bankMap.get(String(driver._id));
    const complete = Boolean(bank?.account_holder_name && bank?.account_number && bank?.ifsc_code && bank?.bank_name);
    sheet.addRow([
      driver?.user_code || '',
      driver?.full_name || '',
      driver?.mobile_number || '',
      driver?.status || '',
      bank?.account_holder_name || '',
      bank?.account_number || '',
      bank?.ifsc_code || '',
      bank?.bank_name || '',
      bank?.branch_name || '',
      '',
      month,
      complete ? 'Complete' : 'Missing bank details',
    ]);
  });
  sheet.autoFilter = { from: { row: headerRow.number, column: 1 }, to: { row: headerRow.number, column: headers.length } };
  sheet.views = [{ state: 'frozen', ySplit: headerRow.number }];
  sheet.columns = headers.map((header, index) => ({
    width: index === 5 ? 24 : index === 9 ? 18 : Math.max(header.length + 3, 16),
    style: index === 9 ? { numFmt: '#,##0.00' } : {},
  }));

  const instructions = workbook.addWorksheet('Instructions');
  instructions.addRows([
    ['Bank salary upload notes'],
    [`Salary month: ${month}`],
    ['Fill the Amount (INR) column for every driver who should receive salary.'],
    ['Check beneficiary name, account number, IFSC, bank and branch details before payment.'],
    ['Resolve rows marked Missing bank details before submitting the bank payment.'],
    ['Confirm your bank accepts this column layout and map columns to its required template if needed.'],
    ['This is a payroll preparation sheet only; it does not create or update Razorpay payouts or payment status.'],
  ]);
  instructions.getRow(1).font = { bold: true, size: 14, color: { argb: 'FF102957' } };
  instructions.getColumn(1).width = 110;
  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="transforthub-monthly-salary-bank-sheet-${month}.xlsx"`);
  return res.send(Buffer.from(buffer));
});

export const listPayments = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  const filter = {};
  if (req.authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    const driverIds = unitManagerIds.length ? await Driver.find({ $or: [
      { assigned_unit_manager_id: { $in: unitManagerIds } },
      { assigned_unit_id: { $in: unitManagerIds } },
    ] }).distinct('_id') : [];
    filter.driver_id = { $in: driverIds };
  }
  if (req.query.status) filter.status = String(req.query.status).trim().toUpperCase();
  if (req.query.from || req.query.to) {
    const createdAt = {};
    if (req.query.from) {
      const from = new Date(String(req.query.from));
      if (Number.isNaN(from.getTime())) throw new ApiError(400, 'from must be a valid date');
      createdAt.$gte = from;
    }
    if (req.query.to) {
      const to = new Date(String(req.query.to));
      if (Number.isNaN(to.getTime())) throw new ApiError(400, 'to must be a valid date');
      to.setHours(23, 59, 59, 999);
      createdAt.$lte = to;
    }
    filter.created_at = createdAt;
  }
  const search = String(req.query.search ?? '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const drivers = await Driver.find({ $or: [
      { full_name: { $regex: escaped, $options: 'i' } },
      { user_code: { $regex: escaped, $options: 'i' } },
    ] }).distinct('_id');
    filter.$or = [
      { driver_id: { $in: drivers } },
      { reference_id: { $regex: escaped, $options: 'i' } },
      { razorpay_payout_id: { $regex: escaped, $options: 'i' } },
    ];
  }

  const [records, total, grouped] = await Promise.all([
    Transaction.find(filter).sort({ created_at: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Transaction.countDocuments(filter),
    Transaction.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);
  const driverIds = [...new Set(records.map((record) => String(record.driver_id)))];
  const drivers = await Driver.find({ _id: { $in: driverIds } }).select('_id full_name user_code').lean();
  const driverMap = new Map(drivers.map((driver) => [String(driver._id), driver]));
  const counts = Object.fromEntries(grouped.map((item) => [item._id, item.count]));
  res.json({
    page, limit, total,
    summary: {
      total: grouped.reduce((sum, item) => sum + item.count, 0),
      paid: counts.PROCESSED || 0,
      processing: (counts.SUBMITTING || 0) + (counts.PENDING || 0) + (counts.QUEUED || 0) + (counts.PROCESSING || 0),
      needs_review: (counts.FAILED || 0) + (counts.REVERSED || 0) + (counts.CANCELLED || 0) + (counts.REJECTED || 0),
    },
    payments: records.map((record) => {
      const driver = driverMap.get(String(record.driver_id));
      return {
        id: String(record._id), type: 'SALARY', recipient_name: driver?.full_name ?? 'Unknown driver',
        recipient_code: driver?.user_code ?? null, date: record.processed_at ?? record.created_at,
        method: record.mode, amount: record.amount_paise / 100, currency: record.currency,
        status: record.status, reference_id: record.reference_id,
        provider_payment_id: record.razorpay_payout_id ?? null, utr: record.utr ?? null,
        failure_reason: record.failure_reason ?? null,
      };
    }),
  });
});

export const razorpayPayoutWebhook = asyncHandler(async (req, res) => {
  if (!Buffer.isBuffer(req.body)) throw new ApiError(400, 'Webhook raw body is required');
  const rawBody = req.body;
  verifyWebhookSignature(rawBody, req.get('x-razorpay-signature'));
  const eventId = String(req.get('x-razorpay-event-id') || '').trim();
  if (!eventId) throw new ApiError(400, 'Razorpay webhook event ID is missing');
  let event;
  try {
    event = JSON.parse(rawBody.toString('utf8'));
  } catch {
    throw new ApiError(400, 'Webhook body is not valid JSON');
  }
  const payoutEntity = event?.payload?.payout?.entity;
  const persistedEvent = await persistUniquePayoutWebhookEvent(PayoutWebhookEvent, {
    provider_event_id: eventId,
    event_type: String(event?.event || 'unknown'),
    provider_payout_id: payoutEntity?.id || null,
    reference_id: payoutEntity?.reference_id || null,
  });
  let webhookEvent = persistedEvent.event;
  if (persistedEvent.duplicate && webhookEvent.state === 'PROCESSED') {
    res.status(200).json({ received: true, duplicate: true });
    return;
  }

  const claimedEvent = await PayoutWebhookEvent.findOneAndUpdate({
    _id: webhookEvent._id,
    $or: [
      { state: 'RECEIVED' },
      { state: 'PROCESSING', processing_started_at: { $lt: new Date(Date.now() - 60_000) } },
    ],
  }, { $set: { state: 'PROCESSING', processing_started_at: new Date(), last_error: null } }, { new: true });
  if (!claimedEvent) {
    throw new ApiError(503, 'Webhook event is already being processed; retry delivery later');
  }
  webhookEvent = claimedEvent;

  try {
    const relevant = ['payout.pending', 'payout.queued', 'payout.processing', 'payout.processed', 'payout.failed', 'payout.reversed', 'payout.cancelled', 'payout.rejected'].includes(event?.event);
    if (relevant && payoutEntity?.id) {
      const payout = await Transaction.findOne({
        $or: [
          { razorpay_payout_id: payoutEntity.id },
          ...(payoutEntity.reference_id ? [{ reference_id: payoutEntity.reference_id }] : []),
        ],
      });
      if (payout) {
        const providerPayout = await getPayout(payoutEntity.id);
        if (providerPayout.reference_id !== payout.reference_id) {
          throw new ApiError(409, 'Provider payout reference does not match the local transaction');
        }
        await recordPayoutState(payout, providerPayout, null, 'SALARY_PAYOUT_WEBHOOK_STATE_CHANGE', {
          provider_event_id: eventId,
          event_type: event.event,
        });
      }
    }
    webhookEvent.state = 'PROCESSED';
    webhookEvent.processed_at = new Date();
    webhookEvent.processing_started_at = null;
    webhookEvent.last_error = null;
    await webhookEvent.save();
  } catch (error) {
    await PayoutWebhookEvent.updateOne({ _id: webhookEvent._id }, { $set: {
      state: 'RECEIVED',
      processing_started_at: null,
      last_error: String(error.message || 'Webhook processing failed').slice(0, 500),
    } });
    throw error;
  }
  res.status(200).json({ received: true });
});
