import React from 'react'

export function Header() {
  return (
    <header className="topbar">
      <button className="mobile-menu" type="button" aria-label="Toggle navigation" onClick={() => document.querySelector('#sidebar')?.classList.toggle('sidebar-open')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <div className="top-actions">
        <label className="searchbox">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
          <input aria-label="Search" placeholder="Search here..." />
        </label>
        <button className="notification-button" type="button" aria-label="Notifications"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg><i>3</i></button>
        <span className="header-divider" />
        <button className="profile-button" type="button" aria-label="Profile"><span className="profile-avatar">SG</span><span className="profile-copy"><b>Sonu Gedala</b><small>Supervisor</small></span><span className="profile-caret">⌄</span></button>
      </div>
    </header>
  )
}
