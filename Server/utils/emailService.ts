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
    failureMessage: 'Could not send the temporary password email. Check the Resend configuration and server logs. The account was not created.',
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
    failureMessage: 'Could not send the password reset email. Check the Resend configuration.',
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
  const { apiKey, from } = env.resend;
  if (!apiKey || !from) {
    throw new ApiError(503, 'Email service is not configured. Set RESEND_API_KEY and RESEND_FROM.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const details = await response.json().catch(() => null) as { name?: string; message?: string } | null;
      console.error('Resend email delivery failed:', {
        status: response.status,
        name: details?.name,
        message: details?.message,
      });
      throw new ApiError(502, failureMessage);
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error('Resend email request failed:', error instanceof Error ? error.message : 'Unknown error');
    throw new ApiError(502, failureMessage);
  } finally {
    clearTimeout(timeout);
  }
}
