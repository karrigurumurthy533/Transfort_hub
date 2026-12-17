import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';
import { signOut } from '../store/authSlice';

const pageNames: Record<string, string> = {
  users: 'Users', profile: 'Profile', 'change-password': 'Change Password', notifications: 'Notifications', settings: 'Settings', reports: 'Reports', payments: 'Payments', invoices: 'Invoices', documents: 'Documents', leaves: 'Leaves', attendances: 'Attendances',
  'delivery-agents': 'Drivers', supervisors: 'Project Managers', staff: 'Unit Managers', dmart: 'Dmart', 'ramco-cement-limited': 'Ramco Cement Limited', 'hostel-services': 'Hostel Services', 'tbs-service': 'TBS Service',
};

export function HeaderBar() {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector((state: RootState) => state.auth.user);
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const [loginSuccessToast, setLoginSuccessToast] = useState(false);
  useEffect(() => {
    const theme = user?.role === 'admin'
      ? 'light'
      : window.localStorage.getItem('transforthub-theme') === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    if (user?.role === 'admin') window.localStorage.setItem('transforthub-theme', 'light');
  }, [user?.role]);

  useEffect(() => {
    if ((location.state as { loginSuccess?: boolean } | null)?.loginSuccess) {
      setLoginSuccessToast(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!loginSuccessToast) return;
    const timeoutId = window.setTimeout(() => setLoginSuccessToast(false), 800);
    return () => window.clearTimeout(timeoutId);
  }, [loginSuccessToast]);
  function handleSignOut() {
    void dispatch(signOut(accessToken));
    window.localStorage.removeItem('transforthub-access-token');
    window.localStorage.removeItem('transforthub-user');
    window.location.replace('/');
  }

  const pageKey = pathname.split('/').filter(Boolean).at(-1) ?? '';
  const title = pathname === '/' ? 'Dashboard' : pathname === '/leaves/new' ? 'Add Leave' : pathname === '/users/unit-managers/new' ? 'Create Unit Manager' : pathname === '/users/project-managers/new' ? 'Create Project Manager' : (pathname === '/users' && user?.role === 'project_manager' ? 'Unit Managers' : pageNames[pageKey] ?? 'Dashboard');

  return <>
    {loginSuccessToast && <div className="portal-login-toast" role="status"> <span aria-hidden="true">{'\u2713'}</span><strong>Login successful</strong></div>}
    <header className="topbar">
    <h1 className="header-page-title">{title}</h1>
    <div className="top-actions">
      <label className="searchbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input aria-label="Search" placeholder="Search here..."/></label>
      <button className="notification-button" type="button" aria-label="Notifications" onClick={() => navigate('/notifications')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><i>3</i></button>
      <span className="header-divider" />
      <button className="profile-button" type="button" aria-label="Profile" onClick={() => navigate('/profile')}><span className="profile-avatar">{user?.full_name?.charAt(0).toUpperCase() || 'U'}</span><span className="profile-copy"><b>{user?.full_name || 'User'}</b><small>{user?.role || 'Account'}</small></span></button>
      <button className="signout-button" type="button" onClick={handleSignOut}>Sign out</button>
    </div>
  </header>
  </>;
}

