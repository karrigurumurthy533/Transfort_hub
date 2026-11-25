import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const pageNames: Record<string, string> = {
  users: 'Users', profile: 'Profile', notifications: 'Notifications', settings: 'Settings', reports: 'Reports', payments: 'Payments', invoices: 'Invoices', documents: 'Documents', leaves: 'Leaves', attendances: 'Attendances',
  'delivery-agents': 'Drivers', supervisors: 'Supervisors', staff: 'Staff', dmart: 'Dmart', 'ramco-cement-limited': 'Ramco Cement Limited', 'hostel-services': 'Hostel Services', 'tbs-service': 'TBS Service',
}

export function HeaderBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const pageKey = pathname.split('/').filter(Boolean).at(-1) ?? ''
  const title = pathname === '/' ? 'Dashboard' : pageNames[pageKey] ?? 'Dashboard'

  return <header className="topbar">
    <h1 className="header-page-title">{title}</h1>
    <div className="top-actions">
      <label className="searchbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input aria-label="Search" placeholder="Search here..."/></label>
      <button className="notification-button" type="button" aria-label="Notifications" onClick={() => navigate('/notifications')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><i>3</i></button>
      <span className="header-divider"/>
      <button className="profile-button" type="button" aria-label="Profile" onClick={() => navigate("/profile")}><span className="profile-avatar">A</span><span className="profile-copy"><b>Admin</b><small>Admin</small></span></button>
    </div>
  </header>
}


