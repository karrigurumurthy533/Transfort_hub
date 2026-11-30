import React, { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { requestPasswordResetApi } from '../api/api.js';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await requestPasswordResetApi(email);
      setNotice(response.message);
    } catch (requestError) {
      if (axios.isAxiosError<{ error?: { message?: string } }>(requestError)) {
        setError(requestError.response?.data?.error?.message || 'Could not request a reset link. Please try again.');
      } else {
        setError('Could not request a reset link. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <main className="password-flow-page"><section className="password-flow-card"><span className="password-flow-eyebrow">ACCOUNT SECURITY</span><h1>Reset your password</h1><p>Enter your account email and we’ll send a secure reset link if the account is active.</p><form onSubmit={handleSubmit}><label>Email<input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label>{error && <p className="password-security-error" role="alert">{error}</p>}{notice && <p className="password-security-notice" role="status">{notice}</p>}<button type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</button></form><Link to="/login">Back to sign in</Link></section></main>;
}
