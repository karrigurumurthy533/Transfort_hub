import React from "react";
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';
import { signOut } from '../store/authSlice';
import { PasswordSecurity } from '../components/PasswordSecurity';

export function Profile() {
  const dispatch = useDispatch<AppDispatch>();
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);
  const user = useSelector((state: RootState) => state.auth.user);
  const fullName = user?.full_name || 'User';
  const roleLabel = user?.role?.replaceAll('_', ' ') || 'Account';
  function handleSignOut() {
    void dispatch(signOut(accessToken));
    window.localStorage.removeItem('transforthub-access-token');
    window.localStorage.removeItem('transforthub-user');
    window.location.replace('/');
  }
  return <section className="profile-page">
    <section className="profile-hero-card">
      <div className="profile-hero-decoration" aria-hidden="true"/>
      <div className="profile-hero-main"><div className="profile-page-avatar">{fullName.charAt(0).toUpperCase()}</div><div className="profile-page-heading"><span className="profile-role-label">{roleLabel.toUpperCase()}</span><h3>{fullName}</h3><p>{roleLabel} account</p></div></div>
      <div className="profile-workspace-chip"><span className="profile-workspace-icon">T</span><span><small>WORKSPACE</small><strong>TransfortHub</strong></span></div>
    </section>
    <div className="profile-cards-grid">
      <section className="profile-info-card">
        <header className="profile-info-heading"><span className="profile-info-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></span><div><h3>Account information</h3><p>Your profile details for this workspace.</p></div></header>
        <div className="profile-info-grid">
          <div className="profile-info-item"><span>Full name</span><strong>{fullName}</strong></div>
          <div className="profile-info-item"><span>Account role</span><strong>{roleLabel}</strong></div>
          <div className="profile-info-item"><span>Workspace</span><strong>TransfortHub</strong></div>
          <div className="profile-info-item"><span>Email</span><strong>{user?.email || '—'}</strong></div>
        </div>
      </section>
      <PasswordSecurity />
    </div>
    <button className="profile-logout-button" type="button" onClick={handleSignOut}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6"/></svg>Log out</button>
  </section>
}
