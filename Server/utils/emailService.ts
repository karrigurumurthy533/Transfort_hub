import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import env from '../config/env';
import ApiError from './ApiError';

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

export async function sendUserCredentials(
  email: string,
  fullName: string,
  userCode: string,
  temporaryPassword: string,
  roleLabel: string,
): Promise<void> {
  const safeName = escapeHtml(fullName);
  const safeCode = escapeHtml(userCode);
  const safePassword = escapeHtml(temporaryPassword);
  await sendEmail({
    to: email,
    subject: `Your TransfortHub ${roleLabel} account`,
    text: `Hello ${fullName},\n\nYour ${roleLabel} account is ready.\nUser code: ${userCode}\nEmail: ${email}\nTemporary password: ${temporaryPassword}\n\nSign in to TransfortHub using these credentials.`,
    html: `<p>Hello ${safeName},</p><p>Your TransfortHub ${escapeHtml(roleLabel)} account is ready.</p><p><strong>User code:</strong> ${safeCode}<br><strong>Email:</strong> ${escapeHtml(email)}<br><strong>Temporary password:</strong> ${safePassword}</p><p>Sign in to TransfortHub using these credentials.</p>`,
    failureMessage: 'Could not send the temporary password email. Check SMTP connectivity and server logs. The account was not created.',
  });
}

export async function sendPasswordResetLink(email: string, fullName: string, resetUrl: string): Promise<void> {
  const safeName = escapeHtml(fullName);
  const safeUrl = escapeHtml(resetUrl);
  await sendEmail({
    to: email,
    subject: 'Reset your TransfortHub password',
    text: `Hello ${fullName},\n\nUse this link to reset your TransfortHub password. It expires in 30 minutes.\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hello ${safeName},</p><p>Use the link below to reset your TransfortHub password. It expires in 30 minutes.</p><p><a href="${safeUrl}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    failureMessage: 'Could not send the password reset email. Check SMTP connectivity and server logs.',
  });
}

async function sendEmail({
  to,
  subject,
  text,
  html,
  failureMessage,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
  failureMessage: string;
}): Promise<void> {
  const transporter = createSmtpTransporter();
  const from = env.smtp.from;
  try {
    await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
  } catch (error) {
    const smtpError = error as { code?: string; command?: string; responseCode?: number };
    console.error('SMTP email delivery failed:', {
      code: smtpError.code,
      command: smtpError.command,
      responseCode: smtpError.responseCode,
    });
    throw new ApiError(502, failureMessage);
  } finally {
    transporter.close();
  }
}

function createSmtpTransporter(): Transporter {
  const { host, port: rawPort, secure: rawSecure, user, pass, from } = env.smtp;
  const missing = [
    ['SMTP_HOST', host],
    ['SMTP_PORT', rawPort],
    ['SMTP_SECURE', rawSecure],
    ['SMTP_USER', user],
    ['SMTP_PASS', pass],
    ['EMAIL_FROM', from],
  ].filter(([, value]) => !value).map(([name]) => name);

  if (missing.length) {
    throw new ApiError(503, `Email service is not configured. Set: ${missing.join(', ')}.`);
  }

  const port = Number(rawPort);
  if (!Number.isInteger(port) || (port !== 465 && port !== 587)) {
    throw new ApiError(503, 'SMTP_PORT must be 465 or 587.');
  }
  if (rawSecure !== 'true' && rawSecure !== 'false') {
    throw new ApiError(503, 'SMTP_SECURE must be true or false.');
  }

  const secure = port === 465;
  if (rawSecure !== String(secure)) {
    throw new ApiError(503, `SMTP_SECURE must be ${secure} when SMTP_PORT is ${port}.`);
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    ...(port === 587 ? { requireTLS: true } : {}),
  });
}
