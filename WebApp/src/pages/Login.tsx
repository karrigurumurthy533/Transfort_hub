import React, { useState, type FormEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import type { AppDispatch, RootState } from '../store/store';
import { signIn } from '../store/authSlice';

export function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { status, error } = useSelector((state: RootState) => state.auth);
  const location = useLocation();
  const passwordUpdated = Boolean((location.state as { passwordUpdated?: boolean } | null)?.passwordUpdated);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const response = await dispatch(signIn({ email, password })).unwrap();
      navigate(response.isFirstLogin ? '/change-password' : '/', { replace: true });
    } catch {
      // Redux stores and displays the API error.
    }
  }

  return (
    <main className="signin-page">
      <section className="signin-card" aria-label="Sign in to TransfortHub">
        <aside className="signin-brand-panel">
          <img src="/logo.png" alt="" />
          <h2>Transport <span>Hub</span></h2>
          <p>Your journey to better logistics begins here</p>
        </aside>
        <div className="signin-form-side">
          <div className="signin-form-wrap">
            <header className="signin-heading">
              <h1>Sign In</h1>
              <p>{passwordUpdated ? 'Password set. Sign in with your new password to continue.' : 'Your journey to better logistics begins here'}</p>
            </header>
            <form className="signin-form" onSubmit={handleSubmit}>
              <label htmlFor="signin-email">Email</label>
              <div className="signin-input-wrap">
                <span className="signin-input-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg></span>
                <input id="signin-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email address" />
              </div>
              <div className="signin-password-heading"><label htmlFor="signin-password">Password</label></div>
              <div className="signin-input-wrap">
                <span className="signin-input-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span>
                <input id="signin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
                <button className="signin-password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
                  <svg viewBox="0 0 24 24">{showPassword ? <><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7a10 10 0 0 0 3-.5"/></> : <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></>}</svg>
                </button>
              </div>
              <div className="signin-options">
                <label className="signin-remember"><input type="checkbox" /> <span>Remember me</span></label>
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
              {error && <p className="signin-error" role="alert">{error}</p>}
              <button className="signin-submit" type="submit" disabled={status === 'loading'}>
                {status === 'loading' ? 'Signing in…' : 'Sign In'} <span aria-hidden="true">&#8594;</span>
              </button>
            </form>
            <div className="signin-or"><span>or</span></div>
            <button className="signin-secure" type="button"><span aria-hidden="true">&#10022;</span> Secure Access</button>
          </div>
        </div>
      </section>
    </main>
  );
}
