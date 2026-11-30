import nodemailer from 'nodemailer';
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
  const { host, port, secure, user, password, from } = env.smtp;
  if (!host || !from) {
    throw new ApiError(503, 'Email service is not configured. Set SMTP_HOST and SMTP_FROM in Server/.env.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 25_000,
    ...(user && password ? { auth: { user, pass: password } } : {}),
  });
  const safeName = escapeHtml(fullName);
  const safeCode = escapeHtml(userCode);
  const safePassword = escapeHtml(temporaryPassword);

  try {
    await transporter.sendMail({
      from,
      to: email,
      subject: `Your TransfortHub ${roleLabel} account`,
      text: `Hello ${fullName},\n\nYour ${roleLabel} account is ready.\nUser code: ${userCode}\nEmail: ${email}\nTemporary password: ${temporaryPassword}\n\nSign in to TransfortHub using these credentials.`,
      html: `<p>Hello ${safeName},</p><p>Your TransfortHub ${escapeHtml(roleLabel)} account is ready.</p><p><strong>User code:</strong> ${safeCode}<br><strong>Email:</strong> ${escapeHtml(email)}<br><strong>Temporary password:</strong> ${safePassword}</p><p>Sign in to TransfortHub using these credentials.</p>`,
    });
  } catch (error) {
    const smtpError = error as { code?: string; command?: string; responseCode?: number };
    console.error('Temporary password email delivery failed:', {
      code: smtpError.code,
      command: smtpError.command,
      responseCode: smtpError.responseCode,
    });
    throw new ApiError(502, 'Could not send the temporary password email. Check the SMTP settings and server logs. The account was not created.');
  }
}

export async function sendPasswordResetLink(email: string, fullName: string, resetUrl: string): Promise<void> {
  const { host, port, secure, user, password, from } = env.smtp;
  if (!host || !from) throw new ApiError(503, 'Email service is not configured.');
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 25_000,
    ...(user && password ? { auth: { user, pass: password } } : {}),
  });
  const safeName = escapeHtml(fullName);
  const safeUrl = escapeHtml(resetUrl);
  try {
    await transporter.sendMail({
      from,
      to: email,
      subject: 'Reset your TransfortHub password',
      text: `Hello ${fullName},\n\nUse this link to reset your TransfortHub password. It expires in 30 minutes.\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Hello ${safeName},</p><p>Use the link below to reset your TransfortHub password. It expires in 30 minutes.</p><p><a href="${safeUrl}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    });
  } catch (error) {
    const smtpError = error as { code?: string; command?: string; responseCode?: number };
    console.error('Password reset email delivery failed:', {
      code: smtpError.code,
      command: smtpError.command,
      responseCode: smtpError.responseCode,
    });
    throw new ApiError(502, 'Could not send the password reset email. Check the SMTP settings.');
  }
}
