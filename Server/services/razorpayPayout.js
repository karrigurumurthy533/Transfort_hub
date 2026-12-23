import crypto from 'node:crypto';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const BASE_URL = 'https://api.razorpay.com/v1';

export function normalizePayoutNarration(value, fallback = 'Driver salary') {
  const sanitize = (text) => String(text ?? '')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const narration = sanitize(value).slice(0, 30).trim();
  const fallbackNarration = sanitize(fallback).slice(0, 30).trim();
  return narration || fallbackNarration || 'Driver salary';
}

function assertConfigured() {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw new ApiError(500, 'Razorpay API credentials are not configured');
  }
  if (!env.razorpay.accountNumber) {
    throw new ApiError(500, 'RazorpayX source account number is not configured');
  }
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  assertConfigured();
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const description = payload?.error?.description || payload?.error?.reason || 'Razorpay request failed';
    throw new ApiError(response.status === 401 ? 502 : response.status, description);
  }
  return payload;
}

export function createContact(driver) {
  return request('/contacts', {
    method: 'POST',
    body: {
      name: driver.full_name,
      email: driver.email || undefined,
      contact: driver.mobile_number,
      type: 'vendor',
      reference_id: `driver_${String(driver._id)}`,
    },
  });
}

export function createBankFundAccount(contactId, bank) {
  return request('/fund_accounts', {
    method: 'POST',
    body: {
      contact_id: contactId,
      account_type: 'bank_account',
      bank_account: {
        name: bank.account_holder_name,
        ifsc: bank.ifsc_code,
        account_number: bank.account_number,
      },
    },
  });
}

export function createPayout({ fundAccountId, amountPaise, referenceId, narration, mode = 'IMPS', idempotencyKey }) {
  return request('/payouts', {
    method: 'POST',
    headers: idempotencyKey ? { 'X-Payout-Idempotency': idempotencyKey } : {},
    body: {
      account_number: env.razorpay.accountNumber,
      fund_account_id: fundAccountId,
      amount: amountPaise,
      currency: 'INR',
      mode,
      purpose: 'salary',
      narration: normalizePayoutNarration(narration),
      reference_id: referenceId,
      queue_if_low_balance: true,
    },
  });
}

export function getPayout(payoutId) {
  return request(`/payouts/${encodeURIComponent(payoutId)}`);
}

export async function getPayoutByReference(referenceId) {
  const query = new URLSearchParams({
    account_number: env.razorpay.accountNumber,
    reference_id: referenceId,
    count: '100',
  });
  const result = await request(`/payouts?${query.toString()}`);
  const matches = (Array.isArray(result.items) ? result.items : [])
    .filter((item) => item.reference_id === referenceId);
  if (matches.length > 1) throw new ApiError(502, 'Multiple Razorpay payouts match this transaction reference; manual reconciliation is required');
  return matches[0] || null;
}

export function verifyWebhookSignature(rawBody, signature) {
  if (!env.razorpay.webhookSecret) throw new ApiError(500, 'Razorpay webhook secret is not configured');
  if (!signature) throw new ApiError(400, 'Razorpay webhook signature is missing');
  const expected = crypto.createHmac('sha256', env.razorpay.webhookSecret).update(rawBody).digest('hex');
  const actual = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (actual.length !== wanted.length || !crypto.timingSafeEqual(actual, wanted)) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature');
  }
}
