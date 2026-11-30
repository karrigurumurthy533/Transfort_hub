import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';
import { clearAuth, signOut } from '../store/authSlice';

const pageNames: Record<string, string> = {
  users: 'Users', profile: 'Profile', 'change-password': 'Change Password', notifications: 'Notifications', settings: 'Settings', reports: 'Reports', payments: 'Payments', invoices: 'Invoices', documents: 'Documents', leaves: 'Leaves', attendances: 'Attendances',
  'delivery-agents': 'Drivers', supervisors: 'Project Managers', staff: 'Unit Managers', dmart: 'Dmart', 'ramco-cement-limited': 'Ramco Cement Limited', 'hostel-services': 'Hostel Services', 'tbs-service': 'TBS Service',
};

export function HeaderBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector((state: RootState) => state.auth.user);
  useEffect(() => {
    const theme = user?.role === 'admin'
      ? 'light'
      : window.localStorage.getItem('transforthub-theme') === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    if (user?.role === 'admin') window.localStorage.setItem('transforthub-theme', 'light');
  }, [user?.role]);

  async function handleSignOut() {
    try {
      await dispatch(signOut()).unwrap();
    } catch {
      // Clear local auth even if the API is unavailable or the session has expired.
    } finally {
      dispatch(clearAuth());
      navigate('/login', { replace: true });
    }
  }

  const pageKey = pathname.split('/').filter(Boolean).at(-1) ?? '';
  const title = pathname === '/' ? 'Dashboard' : pathname === '/leaves/new' ? 'Add Leave' : pathname === '/users/unit-managers/new' ? 'Create Unit Manager' : pathname === '/users/project-managers/new' ? 'Create Project Manager' : (pathname === '/users' && user?.role === 'project_manager' ? 'Unit Managers' : pageNames[pageKey] ?? 'Dashboard');

  return <header className="topbar">
    <h1 className="header-page-title">{title}</h1>
    <div className="top-actions">
      <label className="searchbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input aria-label="Search" placeholder="Search here..."/></label>
      <button className="notification-button" type="button" aria-label="Notifications" onClick={() => navigate('/notifications')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><i>3</i></button>
      <span className="header-divider" />
      <button className="profile-button" type="button" aria-label="Profile" onClick={() => navigate('/profile')}><span className="profile-avatar">{user?.full_name?.charAt(0).toUpperCase() || 'U'}</span><span className="profile-copy"><b>{user?.full_name || 'User'}</b><small>{user?.role || 'Account'}</small></span></button>
      <button className="signout-button" type="button" onClick={handleSignOut}>Sign out</button>
    </div>
  </header>;
}
