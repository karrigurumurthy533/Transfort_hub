import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const pageNames: Record<string, string> = {
  users: 'Users', profile: 'Profile', notifications: 'Notifications', settings: 'Settings', reports: 'Reports', payments: 'Payments', invoices: 'Invoices', documents: 'Documents', leaves: 'Leaves', attendances: 'Attendances',
  'delivery-agents': 'Drivers', supervisors: 'Project Managers', staff: 'Unit Managers', dmart: 'Dmart', 'ramco-cement-limited': 'Ramco Cement Limited', 'hostel-services': 'Hostel Services', 'tbs-service': 'TBS Service',
}

export function HeaderBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [theme, setTheme] = useState<'light' | 'dark'>(() => window.localStorage.getItem('transforthub-theme') === 'dark' ? 'dark' : 'light')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('transforthub-theme', theme)
  }, [theme])
  const pageKey = pathname.split('/').filter(Boolean).at(-1) ?? ''
  const title = pathname === '/' ? 'Dashboard' : pageNames[pageKey] ?? 'Dashboard'

  return <header className="topbar">
    <h1 className="header-page-title">{title}</h1>
    <div className="top-actions">
      <label className="searchbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input aria-label="Search" placeholder="Search here..."/></label>
      <button className="theme-toggle-button" type="button" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/></svg>}</button>
      <button className="notification-button" type="button" aria-label="Notifications" onClick={() => navigate('/notifications')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><i>3</i></button>
      <span className="header-divider"/>
      <button className="profile-button" type="button" aria-label="Profile" onClick={() => navigate("/profile")}><span className="profile-avatar">A</span><span className="profile-copy"><b>Admin</b><small>Admin</small></span></button>
    </div>
  </header>
}


