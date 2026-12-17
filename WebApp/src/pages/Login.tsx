import React, { useEffect, useState, type FormEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import type { AppDispatch, RootState } from '../store/store';
import { PublicBrand } from '../components/PublicBrand';
import { clearAuthError, signIn } from '../store/authSlice';

export function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [unitManagerMode, setUnitManagerMode] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { status, error } = useSelector((state: RootState) => state.auth);
  const loginErrorMessage = error ? (/401|invalid email|password/i.test(error) ? 'Invalid Email or Password' : 'Unable to sign in. Please try again.') : null;
  useEffect(() => {
    if (!error) return;
    const timeoutId = window.setTimeout(() => dispatch(clearAuthError()), 800);
    return () => window.clearTimeout(timeoutId);
  }, [error, dispatch]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await dispatch(signIn({ email, password })).unwrap();
      navigate('/dashboard', { replace: true, state: { loginSuccess: true } });
    } catch {
      // Redux stores and displays the API error.
    }
  }

  return (
    <main className="portal-login-page">
      {loginErrorMessage && <div className="portal-login-toast" role="alert"><span aria-hidden="true">!</span><strong>{loginErrorMessage}</strong><button type="button" aria-label="Dismiss notification" onClick={() => dispatch(clearAuthError())}>×</button></div>}
      <div className="portal-login-shell">
      <section className="portal-login-brand-panel">
        <Link to="/" className="portal-login-brand-link" aria-label="Back to Srirangam homepage"><PublicBrand inverse/></Link>
        <div className="portal-login-message"><span>SRIRANGAM OPERATIONS PORTAL</span><h1>Welcome <em>Back.</em></h1><p>Sign in to manage your fleet, track deliveries, and oversee daily operations.</p></div>
        <div className="portal-login-art"><img src="/login.png" alt="Srirangam delivery truck on a connected logistics route" /></div>
        <p className="portal-login-tagline">One network. Every delivery in view.</p>
      </section>
      <section className="portal-login-main">
        <nav className="portal-login-topbar" aria-label="Login page links"><Link to="/">{'\u2190'} <span>Back to Homepage</span></Link><span className="portal-login-language">English <span aria-hidden="true">{'\u2192'}</span></span></nav>
        <div className="portal-login-card-wrap">
          <div className="portal-login-card">
            <Link to="/" className="portal-login-card-brand" aria-label="Srirangam home"><PublicBrand/></Link>
            <header className="portal-login-heading"><h2>{unitManagerMode ? 'Login to Unit Manager' : 'Login to Admin Portal'}</h2><p>{unitManagerMode ? 'Enter your unit manager credentials to access the dashboard.' : 'Enter your credentials to access the dashboard.'}</p></header>
            <form className="portal-login-form" onSubmit={handleSubmit}>
              <label htmlFor="portal-login-email">{unitManagerMode ? 'Email' : 'Email / Admin ID'}</label>
              <div className="portal-login-input"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg><input id="portal-login-email" type="text" autoComplete="username" required value={email} onChange={(event) => { setEmail(event.target.value); if (error) dispatch(clearAuthError()); }} placeholder={unitManagerMode ? 'Enter your unit manager email' : 'admin@srirangam.com or Admin ID'} /></div>
              <div className="portal-login-password-label"><label htmlFor="portal-login-password">Password</label><Link to="/forgot-password">Forgot Password?</Link></div>
              <div className="portal-login-input"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input id="portal-login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => { setPassword(event.target.value); if (error) dispatch(clearAuthError()); }} placeholder="Enter your password"/><button className="portal-login-show-password" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? 'Hide' : 'Show'}</button></div>
              <label className="portal-login-remember"><input type="checkbox"/><span>Remember me</span></label>
              <button className="portal-login-submit" type="submit" disabled={status === 'loading'}>{status === 'loading' ? 'Signing in...' : 'Login'} <span aria-hidden="true">{'\u2192'}</span></button>
            </form>
            <div className="portal-login-divider"><span>or</span></div>
            <button className="portal-login-driver-button" type="button" onClick={() => setUnitManagerMode((mode) => !mode)}>{unitManagerMode ? 'Login to Admin' : 'Login With Unit Manager'}</button>
            <div className="portal-login-card-footer"><Link to="/">{'\u2190'} Back to Homepage</Link><span id="login-help">{'\u2659'} Secure Admin Access</span></div>
          </div>
        </div>
      </section>
      </div>
    </main>
  );
}