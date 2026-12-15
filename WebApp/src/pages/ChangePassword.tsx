import React, { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '../store/store';
import { changePasswordApi } from '../api/api.js';
import { PasswordInput } from '../components/PasswordInput';
import { clearAuth } from '../store/authSlice';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';

export function ChangePassword() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const isFirstLogin = Boolean(useSelector((state: RootState) => state.auth.user?.is_first_login));
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      await changePasswordApi({ current_password: currentPassword, new_password: newPassword });
      dispatch(clearAuth());
      navigate('/login', {
        replace: true,
        state: { passwordUpdated: true },
      });
    } catch (requestError) {
      if (axios.isAxiosError<{ error?: { message?: string } }>(requestError)) {
        setError(requestError.response?.data?.error?.message || 'Could not change password. Please try again.');
      } else {
        setError('Could not change password. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <section className="change-password-page">
    <header className="change-password-heading"><div><span>ACCOUNT SECURITY</span><h2>{isFirstLogin ? 'Set your password' : 'Change password'}</h2><p>{isFirstLogin ? 'Choose a new password. You’ll sign in again with it before opening your dashboard.' : 'Choose a new password to secure your account.'}</p></div>{!isFirstLogin && <Link to="/profile">Back to profile</Link>}</header>
    <form className="password-security-card change-password-form" onSubmit={handleSubmit}>
      <PasswordInput label="Current password" autoComplete="current-password" value={currentPassword} onChange={setCurrentPassword} />
      <PasswordInput label="New password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} />
      <PasswordInput label="Confirm new password" autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword} />
      {error && <p className="password-security-error" role="alert">{error}</p>}
      <div className="change-password-actions"><Link to="/profile">Cancel</Link><button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save new password'}</button></div>
    </form>
  </section>;
}
