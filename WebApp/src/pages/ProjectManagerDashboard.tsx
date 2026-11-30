import React from 'react';

const metrics = [
  { label: 'Active Projects', value: '06', change: '4 on track', icon: 'projects', tone: 'blue' },
  { label: 'Payments', value: 'LKR 482,500', change: '12.8%', icon: 'payments', tone: 'sky' },
  { label: 'Open Complaints', value: '03', change: '2 need review', icon: 'complaints', tone: 'amber' },
  { label: 'Services', value: '12', change: '8 active today', icon: 'services', tone: 'cyan' },
  { label: 'On-time rate', value: '94%', change: 'up 6% this month', icon: 'activity', tone: 'mint' },
];
const projectProgress = [['North', 72], ['Central', 58], ['South', 84], ['West', 46], ['East', 91], ['Metro', 67]];
const recentComplaints = [
  ['Late delivery reported', 'North Region', '12 min ago', 'Open'],
  ['Invoice amount mismatch', 'Central Region', '1 hour ago', 'Review'],
  ['Service reschedule request', 'South Region', '3 hours ago', 'Resolved'],
];

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    projects: <><path d="M3.5 7.5h6l2 2h9v9h-17z"/><path d="M3.5 7.5v-2h6l2 2"/></>,
    payments: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></>,
    complaints: <><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5m0 3h.01"/></>,
    services: <><path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3Z"/><path d="m3.8 7.8 8.2 4.4 8.2-4.4M12 12.2V21"/></>,
    chart: <><path d="M3 3v18h18M8 17v-4M13 17V8M18 17V5"/></>,
    pie: <><path d="M12 3v9h9A9 9 0 1 1 12 3Z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15Z"/></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function ProjectManagerDashboard() {
  return <div className="analytics-dashboard pm-analytics-dashboard">

    <section className="analytics-stats" aria-label="Project overview metrics">
      {metrics.map((metric) => <article className={`analytics-stat ${metric.tone}`} key={metric.label}>
        <div className="analytics-stat-icon"><Icon name={metric.icon}/></div>
        <div className="analytics-stat-copy"><span>{metric.label}</span><strong>{metric.value}</strong><small>{metric.change}</small></div>
      </article>)}
    </section>

    <section className="analytics-middle">
      <article className="analytics-panel revenue-panel">
        <header className="analytics-heading"><h2><Icon name="chart"/>Project Progress</h2><span className="pm-panel-caption">6 active projects</span></header>
        <div className="pm-line-chart" role="img" aria-label="Project progress trend by region: North 72%, Central 58%, South 84%, West 46%, East 91%, Metro 67%">
          <div className="pm-line-axis"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
          <svg className="pm-line-plot" viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="pm-area-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#234e4b" stopOpacity=".24"/><stop offset="100%" stopColor="#234e4b" stopOpacity=".015"/></linearGradient></defs>
            {[10, 50, 90, 130, 170].map(y => <line key={y} x1="0" y1={y} x2="600" y2={y} className="pm-chart-gridline"/>)}
            <path className="pm-line-area" d="M18 55 L130 78 L245 39 L357 97 L470 28 L582 63 L582 170 L18 170 Z"/>
            <path className="pm-line-stroke" d="M18 55 L130 78 L245 39 L357 97 L470 28 L582 63"/>
            {[[18,55],[130,78],[245,39],[357,97],[470,28],[582,63]].map(([cx,cy], i) => <circle key={i} cx={cx} cy={cy} r="4.5" className="pm-chart-point"/>)}
          </svg>
          <div className="pm-line-labels">{projectProgress.map(([name, progress]) => <span key={name}><b>{progress}%</b>{name}</span>)}</div>
        </div>
      </article>
      <article className="analytics-panel distribution-panel">
        <header className="analytics-heading"><h2><Icon name="pie"/>Complaint Status</h2></header>
        <div className="distribution-content"><div className="pie-chart"><span className="pie-label pie-label-one">58%</span><span className="pie-label pie-label-two">27%</span><span className="pie-label pie-label-three">15%</span></div><div className="pie-legend"><span><i className="legend-staff"/>Resolved <b>58%</b></span><span><i className="legend-supervisor"/>In Review <b>27%</b></span><span><i className="legend-admin"/>Open <b>15%</b></span></div></div>
      </article>
    </section>

    <section className="analytics-bottom pm-overview-bottom">
      <article className="analytics-panel users-panel">
        <header className="analytics-heading"><h2><Icon name="activity"/>Recent Complaints</h2></header>
        <div className="table-scroll"><table className="overview-table"><thead><tr><th>Complaint</th><th>Project</th><th>Received</th><th>Status</th></tr></thead><tbody>{recentComplaints.map(([complaint, project, received, status]) => <tr key={complaint}><td>{complaint}</td><td>{project}</td><td>{received}</td><td><span className={`status-pill ${status === 'Resolved' ? 'active' : status === 'Review' ? 'pending' : 'pending'}`}>{status}</span></td></tr>)}</tbody></table></div>
      </article>
      <article className="analytics-panel schedule-panel">
        <header className="analytics-heading"><h2><Icon name="calendar"/>Services &amp; Payments</h2></header>
        <table className="overview-table schedule-table"><thead><tr><th>Item</th><th>Overview</th><th>Status</th></tr></thead><tbody><tr><td>Active services</td><td>12 assigned</td><td><span className="status-pill active">Active</span></td></tr><tr><td>Payment approvals</td><td>08 pending</td><td><span className="status-pill pending">Review</span></td></tr><tr><td>Completed payments</td><td>LKR 482,500</td><td><span className="status-pill active">Updated</span></td></tr></tbody></table>
      </article>
    </section>
  </div>;
}
