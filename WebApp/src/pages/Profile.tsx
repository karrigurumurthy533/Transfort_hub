import React from "react";
import { useNavigate } from "react-router-dom";

export function Profile() {
  const navigate = useNavigate();
  return <section className="profile-page">
    <div className="profile-page-intro">
      <div><span className="profile-eyebrow">ACCOUNT</span><h2>My profile</h2><p>View your account details and workspace information.</p></div>
      <span className="profile-status"><i/> Active account</span>
    </div>
    <section className="profile-hero-card">
      <div className="profile-hero-decoration" aria-hidden="true"/>
      <div className="profile-hero-main"><div className="profile-page-avatar">A</div><div className="profile-page-heading"><span className="profile-role-label">WORKSPACE ADMIN</span><h3>Admin</h3><p>Administrator account</p></div></div>
      <div className="profile-workspace-chip"><span className="profile-workspace-icon">T</span><span><small>WORKSPACE</small><strong>TransfortHub</strong></span></div>
    </section>
    <section className="profile-info-card">
      <header className="profile-info-heading"><span className="profile-info-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></span><div><h3>Account information</h3><p>Your profile details for this workspace.</p></div></header>
      <div className="profile-info-grid">
        <div className="profile-info-item"><span>Full name</span><strong>Admin</strong></div>
        <div className="profile-info-item"><span>Account role</span><strong>Administrator</strong></div>
        <div className="profile-info-item"><span>Workspace</span><strong>TransfortHub</strong></div>
        <div className="profile-info-item"><span>Account status</span><strong className="profile-active-value"><i/>Active</strong></div>
      </div>
    </section>
    <button className="profile-logout-button" type="button" onClick={() => navigate("/login")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6"/></svg>Log out</button>
  </section>
}
