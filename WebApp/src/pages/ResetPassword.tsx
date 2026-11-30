import React, { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '../store/store';
import { resetPasswordApi } from '../api/api.js';
import { clearAuth } from '../store/authSlice';
import { PasswordInput } from '../components/PasswordInput';

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('This password reset link is invalid or expired.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      await resetPasswordApi({ token, new_password: password });
      dispatch(clearAuth());
      setSuccess(true);
    } catch (requestError) {
      if (axios.isAxiosError<{ error?: { message?: string } }>(requestError)) {
        setError(requestError.response?.data?.error?.message || 'Could not reset password. Request a new reset link.');
      } else {
        setError('Could not reset password. Request a new reset link.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <main className="password-flow-page"><section className="password-flow-card"><span className="password-flow-eyebrow">ACCOUNT SECURITY</span><h1>Choose a new password</h1>{success ? <><p>Your password has been reset. Sign in with your new password.</p><button type="button" onClick={() => navigate('/login', { replace: true })}>Go to sign in</button></> : <><p>Use at least 8 characters for your new password.</p><form onSubmit={handleSubmit}><PasswordInput label="New password" autoComplete="new-password" value={password} onChange={setPassword} /><PasswordInput label="Confirm new password" autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword} />{error && <p className="password-security-error" role="alert">{error}</p>}<button type="submit" disabled={busy}>{busy ? 'Resetting...' : 'Reset password'}</button></form><Link to="/login">Back to sign in</Link></>}</section></main>;
}
