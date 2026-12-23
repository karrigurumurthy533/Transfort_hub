import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import { Admin, Bank, Driver, Transaction } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordAuditLog } from '../utils/auditLogger.js';
import {
  createBankFundAccount,
  createContact,
  createPayout,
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

function payoutView(payout, driver = null) {
  return {
    id: String(payout._id),
    driver_id: String(payout.driver_id),
    driver_name: driver?.full_name ?? null,
    driver_code: driver?.user_code ?? null,
    period_start: payout.period_start,
    period_end: payout.period_end,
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
  if (!periodStart || Number.isNaN(periodStart.getTime()) || !periodEnd || Number.isNaN(periodEnd.getTime())) {
    throw new ApiError(400, 'Valid period_start and period_end values are required');
  }
  if (periodEnd < periodStart) throw new ApiError(400, 'period_end cannot be before period_start');

  const [driver, bank] = await Promise.all([
    Driver.findOne({ _id: driverId, status: 'active' }).select('_id full_name user_code email mobile_number'),
    Bank.findOne({ driver_id: driverId }),
  ]);
  if (!driver) throw new ApiError(404, 'Active driver not found');
  if (!bank) throw new ApiError(409, 'Driver bank details are missing');
  if (!bank.account_holder_name || !bank.account_number || !bank.ifsc_code) {
    throw new ApiError(409, 'Driver bank account, holder name, and IFSC code are required');
  }

  const narration = normalizePayoutNarration(req.body?.narration, `Salary ${driver.user_code}`);
  const amountPaise = paiseFromAmount(req.body?.amount);
  const mode = String(req.body?.mode ?? 'IMPS').toUpperCase();
  if (!['NEFT', 'IMPS'].includes(mode)) throw new ApiError(400, 'mode must be NEFT or IMPS');
  const referenceId = `sal-${randomUUID()}`;
  const payout = await Transaction.create({
    driver_id: driver._id,
    period_start: periodStart,
    period_end: periodEnd,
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

  void recordAuditLog({
    actorUserId: req.authUser.id,
    action: 'SALARY_PAYOUT_CREATED',
    entityType: 'Transaction',
    entityId: payout._id,
    metadata: { driver_id: String(driver._id), amount_paise: amountPaise, period_start: periodStart, period_end: periodEnd },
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
      account_number: bank.account_number,
      ifsc_code: bank.ifsc_code,
      bank_name: bank.bank_name,
      branch_name: bank.branch_name ?? null,
      upi_id: bank.upi_id ?? null,
    },
  });
});

async function submitPayoutToRazorpay(payout, actorUserId) {
  payout.narration = normalizePayoutNarration(payout.narration);
  const [driver, bank] = await Promise.all([
    Driver.findById(payout.driver_id).select('_id full_name user_code email mobile_number'),
    Bank.findOne({ driver_id: payout.driver_id }),
  ]);
  if (!driver || !bank) throw new ApiError(409, 'Driver or bank details are missing');

  let contactId = bank.razorpay_contact_id;
  if (!contactId) {
    const contact = await createContact(driver);
    contactId = contact.id;
    bank.razorpay_contact_id = contactId;
  }
  let fundAccountId = bank.razorpay_fund_account_id;
  if (!fundAccountId) {
    const fundAccount = await createBankFundAccount(contactId, bank);
    fundAccountId = fundAccount.id;
    bank.razorpay_fund_account_id = fundAccountId;
  }
  await bank.save();
  const razorpayPayout = await createPayout({
    fundAccountId,
    amountPaise: payout.amount_paise,
    referenceId: payout.reference_id,
    narration: payout.narration,
    mode: payout.mode,
    idempotencyKey: String(payout._id),
  });
  payout.razorpay_payout_id = razorpayPayout.id;
  payout.razorpay_fund_account_id = fundAccountId;
  payout.status = ({ queued: 'QUEUED', processing: 'PROCESSING', processed: 'PROCESSED', failed: 'FAILED', reversed: 'REVERSED' })[razorpayPayout.status] || 'PROCESSING';
  payout.utr = razorpayPayout.utr || null;
  payout.processed_at = payout.status === 'PROCESSED' ? new Date() : null;
  payout.failure_reason = razorpayPayout.status === 'failed' ? razorpayPayout.failure_reason || null : null;
  await payout.save();
  void recordAuditLog({
    actorUserId,
    action: 'SALARY_PAYOUT_PROCESSED',
    entityType: 'Transaction',
    entityId: payout._id,
    metadata: { razorpay_payout_id: razorpayPayout.id, status: payout.status },
  });
  return { payout, driver };
}

export const processSalaryPayout = asyncHandler(async (req, res) => {
  const { payoutId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(payoutId)) throw new ApiError(400, 'payoutId is invalid');
  const payout = await Transaction.findById(payoutId);
  if (!payout) throw new ApiError(404, 'Salary payout not found');
  if (['PROCESSED', 'PROCESSING', 'QUEUED'].includes(payout.status)) {
    throw new ApiError(409, `Payout is already ${payout.status.toLowerCase()}`);
  }
  if (payout.reference_id.length > 40) {
    payout.reference_id = `sal-${randomUUID()}`;
    await payout.save();
  }

  await payout.save();
  const { payout: submitted, driver } = await submitPayoutToRazorpay(payout, req.authUser.id);
  res.json({ message: 'Payout submitted to Razorpay', payout: payoutView(submitted, driver) });
});

async function scopedActiveDriverFilter(authUser) {
  const filter = { status: 'active' };
  if (authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: authUser.id }).distinct('_id');
    filter.$or = [
      { assigned_unit_manager_id: { $in: unitManagerIds } },
      { assigned_unit_id: { $in: unitManagerIds } },
    ];
  }
  return filter;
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
  const { start, end } = monthPeriod(String(req.query.month || ''));
  const drivers = await Driver.find(await scopedActiveDriverFilter(req.authUser))
    .select('_id full_name user_code mobile_number').sort({ full_name: 1 }).lean();
  const ids = drivers.map((driver) => driver._id);
  const [banks, existing] = await Promise.all([
    Bank.find({ driver_id: { $in: ids } }).select('driver_id account_holder_name account_number ifsc_code bank_name branch_name').lean(),
    Transaction.find({ driver_id: { $in: ids }, period_start: { $gte: start, $lte: end } }).select('_id driver_id status amount_paise razorpay_payout_id').lean(),
  ]);
  const bankMap = new Map(banks.map((bank) => [String(bank.driver_id), bank]));
  const existingMap = new Map(existing.map((payout) => [String(payout.driver_id), payout]));
  res.json({ month: req.query.month, drivers: drivers.map((driver) => {
    const bank = bankMap.get(String(driver._id));
    const payout = existingMap.get(String(driver._id));
    return {
      id: String(driver._id), full_name: driver.full_name, user_code: driver.user_code, mobile_number: driver.mobile_number,
      bank_details: bank ? { account_holder_name: bank.account_holder_name, account_number: bank.account_number, ifsc_code: bank.ifsc_code, bank_name: bank.bank_name, branch_name: bank.branch_name ?? null } : null,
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
      const existing = await Transaction.findOne({ driver_id: driverId, period_start: { $gte: start, $lte: end } });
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
      payout = await Transaction.create({
        driver_id: driver._id, period_start: start, period_end: end, amount_paise: amountPaise, mode,
        reference_id: `sal-${randomUUID()}`, narration: normalizePayoutNarration(null, `Salary ${driver.user_code}`),
        bank_snapshot: { account_holder_name: bank.account_holder_name, account_number: bank.account_number, ifsc_code: bank.ifsc_code, bank_name: bank.bank_name, branch_name: bank.branch_name ?? null },
        created_by: req.authUser.id,
      });
      const submitted = await submitPayoutToRazorpay(payout, req.authUser.id);
      results.push({ driver_id: driverId, status: submitted.payout.status, payout: payoutView(submitted.payout, submitted.driver) });
    } catch (error) {
      if (payout && !payout.razorpay_payout_id) {
        payout.status = 'FAILED';
        payout.failure_reason = error.message || 'Payout submission failed';
        await payout.save();
      }
      results.push({ driver_id: driverId, status: 'FAILED', payout_id: payout ? String(payout._id) : null, message: error.message || 'Payout submission failed' });
    }
  }
  res.json({ month, total: rows.length, submitted: results.filter((result) => !['FAILED', 'SKIPPED'].includes(result.status)).length, failed: results.filter((result) => result.status === 'FAILED').length, skipped: results.filter((result) => result.status === 'SKIPPED').length, results });
});

export const refreshSalaryPayout = asyncHandler(async (req, res) => {
  const { payoutId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(payoutId)) throw new ApiError(400, 'payoutId is invalid');
  const payout = await Transaction.findById(payoutId);
  if (!payout) throw new ApiError(404, 'Salary payout not found');
  if (!payout.razorpay_payout_id) throw new ApiError(409, 'Payout has not been submitted to Razorpay');
  const remote = await getPayout(payout.razorpay_payout_id);
  const statusMap = { queued: 'QUEUED', processing: 'PROCESSING', processed: 'PROCESSED', failed: 'FAILED', reversed: 'REVERSED' };
  payout.status = statusMap[remote.status] || payout.status;
  payout.utr = remote.utr || payout.utr;
  payout.failure_reason = remote.status === 'failed' ? remote.failure_reason || payout.failure_reason : null;
  payout.processed_at = remote.status === 'processed' ? new Date() : payout.processed_at;
  await payout.save();
  const driver = await Driver.findById(payout.driver_id).select('_id full_name user_code');
  res.json({ payout: payoutView(payout, driver) });
});

export const listSalaryPayouts = asyncHandler(async (_req, res) => {
  const payouts = await Transaction.find().sort({ created_at: -1 }).limit(500).lean();
  const ids = [...new Set(payouts.map((payout) => String(payout.driver_id)))];
  const drivers = await Driver.find({ _id: { $in: ids } }).select('_id full_name user_code').lean();
  const driverMap = new Map(drivers.map((driver) => [String(driver._id), driver]));
  const summary = {
    total: payouts.reduce((sum, payout) => sum + payout.amount_paise, 0) / 100,
    paid: payouts.filter((payout) => payout.status === 'PROCESSED').reduce((sum, payout) => sum + payout.amount_paise, 0) / 100,
    processing: payouts.filter((payout) => ['QUEUED', 'PROCESSING'].includes(payout.status)).length,
    failed: payouts.filter((payout) => payout.status === 'FAILED').length,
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
      processing: (counts.QUEUED || 0) + (counts.PROCESSING || 0),
      needs_review: (counts.FAILED || 0) + (counts.REVERSED || 0),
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
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
  verifyWebhookSignature(rawBody, req.get('x-razorpay-signature'));
  const event = JSON.parse(rawBody.toString('utf8'));
  const payoutEntity = event?.payload?.payout?.entity;
  if (!payoutEntity?.id) {
    res.status(200).json({ received: true });
    return;
  }
  const statusMap = {
    'payout.processed': 'PROCESSED',
    'payout.failed': 'FAILED',
    'payout.reversed': 'REVERSED',
  };
  const status = statusMap[event.event];
  if (status) {
    const payout = await Transaction.findOne({ razorpay_payout_id: payoutEntity.id });
    if (payout) {
      payout.status = status;
      payout.utr = payoutEntity.utr || payout.utr;
      payout.failure_reason = status === 'FAILED' ? payoutEntity.failure_reason || payout.failure_reason : null;
      payout.processed_at = status === 'PROCESSED' ? new Date() : payout.processed_at;
      await payout.save();
    }
  }
  res.status(200).json({ received: true });
});
