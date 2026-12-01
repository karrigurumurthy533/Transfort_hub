import React from 'react'
import { Link } from 'react-router-dom'

const metrics = [
  { label: 'Total Users', value: '248', change: '12%', icon: 'users' },
  { label: 'Total Services', value: '48', change: '8%', icon: 'bus' },
  { label: 'Total Payments', value: '₹1,24,500', change: '15%', icon: 'card' },
  { label: 'Total Attendance', value: '320', change: '10%', icon: 'calendar' },
]

function MetricIcon({ name }: { name: string }) {
  const shapes: Record<string, React.ReactNode> = {
    users: <><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M15 15a5 5 0 0 1 6 5"/></>,
    bus: <><rect x="3" y="4" width="18" height="15" rx="3"/><path d="M3 10h18M7 19v2M17 19v2M7 15h.01M17 15h.01"/></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15l2 2 5-5"/></>,
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]}</svg>
}

export function Dashboard() {
  return <div className="dashboard-page">
    <section className="hero-banner">
      <div className="hero-copy"><span className="hero-kicker">MOVE WITH CONFIDENCE</span><p>Welcome back,</p><h1>Supervisors!</h1><span className="hero-description">Manage your workspace efficiently and stay productive.</span><Link className="hero-button" to="/reports">View Reports <span>→</span></Link></div>
      <div className="hero-art" aria-hidden="true"><div className="hero-sun"/><div className="hero-city"><i/><i/><i/><i/><i/></div><div className="hero-road"/><svg className="hero-bus" viewBox="0 0 440 220"><path d="M54 154V78q0-18 20-23l175-34q20-4 34 11l89 72q11 9 11 25v28q0 13-13 16l-292 25q-24 2-24-18Z" fill="#fff"/><path d="m78 76 167-30q13-2 22 7l66 57-255 14Z" fill="#e9e4ed"/><path d="m86 83 71-13v49l-71 4ZM166 68l73-13q9-1 15 5l32 28-120 7ZM294 96l-44-38v54l57-3Z" fill="#34101f"/><path d="m57 151 326-20M73 178l290-23" stroke="#6c142c" strokeWidth="7"/><circle cx="112" cy="176" r="25" fill="#30101c"/><circle cx="112" cy="176" r="11" fill="#d5cbd1"/><circle cx="324" cy="158" r="25" fill="#30101c"/><circle cx="324" cy="158" r="11" fill="#d5cbd1"/><path d="m64 144-17 2v17l17-2M370 124l17 6v14l-17 3" fill="#e94d63"/></svg></div>
    </section>
    <section className="metric-grid" aria-label="Workspace overview">{metrics.map((metric, index) => <article className={`metric-card metric-${index + 1}`} key={metric.label}><div className="metric-top"><span className="metric-icon"><MetricIcon name={metric.icon}/></span><span className="metric-change">↑ {metric.change}</span></div><strong>{metric.value}</strong><span className="metric-label">{metric.label}</span><div className="metric-wave"/></article>)}</section>
    <section className="dashboard-bottom"><article className="activity-card"><header className="section-heading"><span className="section-icon">ϟ</span><h2>Recent Activity</h2><Link to="/reports">View All <span>→</span></Link></header><div className="activity-list"><Activity icon="♟" title="New user registered" time="2 minutes ago" tag="Users"/><Activity icon="▰" title="New service added" time="5 minutes ago" tag="Services"/><Activity icon="▣" title="Payment received" time="10 minutes ago" tag="Payments"/><Activity icon="▦" title="Attendance updated" time="15 minutes ago" tag="Attendance"/></div></article><article className="quick-card"><header className="section-heading"><span className="rocket-icon">➤</span><h2>Quick Actions</h2></header><div className="quick-grid"><QuickAction to="/users/staff" icon="♟" title={<>Manage<br/>Users</>}/><QuickAction to="/services/dmart" icon="▰" title={<>Manage<br/>Services</>}/><QuickAction to="/reports" icon="▥" title={<>View<br/>Reports</>}/><QuickAction to="/payments" icon="▦" title={<>View<br/>Payments</>}/></div></article></section>
  </div>
}

function Activity({ icon, title, time, tag }: { icon: string; title: string; time: string; tag: string }) {
  return <div className="activity-row"><span className="activity-dot"/><span className="activity-symbol">{icon}</span><div className="activity-copy"><b>{title}</b><small>{time}</small></div><span className="activity-tag">{tag}</span></div>
}

function QuickAction({ to, icon, title }: { to: string; icon: string; title: React.ReactNode }) {
  return <Link className="quick-action" to={to}><span>{icon}</span><b>{title}</b><i>→</i></Link>
}

