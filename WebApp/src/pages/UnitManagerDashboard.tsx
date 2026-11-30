import React from 'react';
import { Link } from 'react-router-dom';

const activity = [
  ['RK', 'Ravi Kumar checked in', 'Today · 8:42 AM', 'Present'],
  ['SR', 'Route 12 service started', 'Today · 8:30 AM', 'On route'],
  ['PS', 'Priya Sharma requested leave', 'Yesterday · 4:15 PM', 'Review'],
  ['DM', 'Dmart invoice submitted', 'Yesterday · 2:05 PM', 'Pending'],
];

function UnitIcon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    staff: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M19 8v6m-3-3h6"/></>,
    bus: <><rect x="3" y="4" width="18" height="15" rx="3"/><path d="M3 10h18M7 19v2m10-2v2M7 15h.01M17 15h.01"/></>,
    payment: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    chart: <><path d="M3 3v18h18M8 17v-4M13 17V8M18 17V5"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function UnitManagerDashboard() {
  return <div className="unit-dashboard">
    <section className="unit-balance"><div><span>Unit activity</span><strong>Today’s operations</strong><small><i/> Unit running smoothly</small></div><div className="unit-balance-actions"><Link to="/users/staff">Manage staff</Link><Link to="/services">View services</Link></div><div className="unit-balance-pattern"/></section>

    <section className="unit-stats" aria-label="Unit metrics">
      <article><span className="unit-stat-icon teal"><UnitIcon name="staff"/></span><div><small>Staff on duty</small><strong>24 <em>of 28</em></strong><span className="unit-stat-note">4 on approved leave</span></div></article>
      <article><span className="unit-stat-icon green"><UnitIcon name="bus"/></span><div><small>Active services</small><strong>12 <em>today</em></strong><span className="unit-stat-note">10 completed · 2 in progress</span></div></article>
      <article><span className="unit-stat-icon blue"><UnitIcon name="payment"/></span><div><small>Pending payments</small><strong>03</strong><span className="unit-stat-note">LKR 84,500 awaiting review</span></div></article>
    </section>

    <section className="unit-lower-grid">
      <article className="unit-panel unit-activity"><header><div><h3><UnitIcon name="clock"/> Recent activity</h3><p>Latest updates from your unit</p></div><Link to="/reports">View all <span>↗</span></Link></header>
        <div className="unit-table-wrap"><table><thead><tr><th>ACTIVITY</th><th>TIME</th><th>STATUS</th></tr></thead><tbody>{activity.map(([initials, title, time, status]) => <tr key={title}><td><span className="unit-avatar">{initials}</span><b>{title}</b></td><td>{time}</td><td><span className={`unit-status ${status === 'Review' || status === 'Pending' ? 'waiting' : ''}`}>{status}</span></td></tr>)}</tbody></table></div>
      </article>
      <article className="unit-panel unit-shortcuts"><header><div><h3><UnitIcon name="calendar"/> Quick access</h3><p>Common unit tasks</p></div></header><div className="unit-shortcut-list">
        <Link to="/users/staff"><span className="unit-shortcut-icon"><UnitIcon name="staff"/></span><span><b>Manage staff</b><small>View team and attendance</small></span><i>↗</i></Link>
        <Link to="/services"><span className="unit-shortcut-icon"><UnitIcon name="bus"/></span><span><b>Unit services</b><small>Check active services</small></span><i>↗</i></Link>
        <Link to="/leaves"><span className="unit-shortcut-icon"><UnitIcon name="calendar"/></span><span><b>Leave requests</b><small>Review team requests</small></span><i>↗</i></Link>
        <Link to="/payments"><span className="unit-shortcut-icon"><UnitIcon name="payment"/></span><span><b>Payments</b><small>Review pending items</small></span><i>↗</i></Link>
      </div></article>
    </section>
  </div>;
}
