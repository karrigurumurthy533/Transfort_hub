import React, { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { requestPasswordResetApi } from '../api/api.js';

function errorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ error?: { message?: string } }>(error)) {
    return error.response?.data?.error?.message || fallback;
  }
  return fallback;
}

export function PasswordSecurity() {
  const email = useSelector((state: RootState) => state.auth.user?.email || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleResetRequest() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await requestPasswordResetApi(email);
      setNotice(`If an active account exists for ${email}, a reset link has been sent.`);
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not send a password reset email. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return <section className="password-security-card">
    <header><h3>Password &amp; security</h3><p>Update your password or request a secure reset link.</p></header>
    <div className="password-action-row"><span><b>Change your password</b><small>Update your sign-in password securely.</small></span><Link to="/change-password">Change password</Link></div>
    <div className="password-reset-row"><span><b>Forgot your password?</b><small>We can email a secure reset link to {email}.</small></span><button type="button" onClick={handleResetRequest} disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</button></div>
    {error && <p className="password-security-error" role="alert">{error}</p>}
    {notice && <p className="password-security-notice" role="status">{notice}</p>}
  </section>;
}
