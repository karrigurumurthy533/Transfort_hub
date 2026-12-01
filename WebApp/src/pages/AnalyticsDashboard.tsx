import React from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";
import { ProjectManagerDashboard } from "./ProjectManagerDashboard";
import { UnitManagerDashboard } from "./UnitManagerDashboard";
import { Link } from "react-router-dom";

const metrics = [
  {
    label: "Total Users",
    value: "2,480",
    change: "12.5%",
    icon: "users",
    tone: "blue",
  },
  {
    label: "Total Services",
    value: "148",
    change: "8.2%",
    icon: "bus",
    tone: "sky",
  },
  {
    label: "Total Revenue",
    value: "â‚¹4,82,500",
    change: "15.8%",
    icon: "wallet",
    tone: "cyan",
  },
  {
    label: "Pending Payments",
    value: "â‚¹28,400",
    change: "12 pending",
    icon: "clock",
    tone: "amber",
  },
  {
    label: "Active Staff",
    value: "86",
    change: "5.4%",
    icon: "staff",
    tone: "blue",
  },
];

metrics[2].value = "\u20B94,82,500";
metrics[3].value = "\u20B928,400";

const monthlyRevenue = [
  ["Jan", 35],
  ["Feb", 48],
  ["Mar", 42],
  ["Apr", 65],
  ["May", 58],
  ["Jun", 82],
];

const users = [
  ["RK", "Ravi Kumar", "Staff", "Active", "Nov 24, 2025"],
  ["SR", "Suresh Reddy", "Supervisor", "Active", "Nov 24, 2025"],
  ["PS", "Priya Sharma", "Staff", "Pending", "Nov 23, 2025"],
  ["AK", "Arun Kumar", "Staff", "Active", "Nov 22, 2025"],
];

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3 20a6 6 0 0 1 12 0M15 16a5 5 0 0 1 6 4" />
      </>
    ),
    bus: (
      <>
        <rect x="3" y="4" width="18" height="15" rx="3" />
        <path d="M3 10h18M7 19v2M17 19v2M7 15h.01M17 15h.01" />
      </>
    ),
    wallet: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18M7 15h3" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    staff: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-1a6 6 0 0 1 12 0v1M19 8v6M16 11h6" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18M8 17v-4M13 17V8M18 17V5" />
      </>
    ),
    pie: (
      <>
        <path d="M12 3v9h9A9 9 0 1 1 12 3Z" />
        <path d="M15 3.5A9 9 0 0 1 20.5 9H15Z" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    file: (
      <>
        <path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h7" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z" />
      </>
    ),
  };
  return (
    <svg
      className="text-blue-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function AnalyticsDashboard() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  if (role === "project_manager") return <ProjectManagerDashboard />;
  if (role === "unit_manager") return <UnitManagerDashboard />;

  return (
    <div className="analytics-dashboard">
      <section className="analytics-stats" aria-label="Workspace statistics">
        {metrics.map((metric) => (
          <article
            className={`analytics-stat ${metric.tone}`}
            key={metric.label}
          >
            <div className="analytics-stat-icon bg-blue-50 text-blue-600">
              <Icon name={metric.icon} />
            </div>
            <div className="analytics-stat-copy">
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
              <small className={metric.tone === "amber" ? "warning-text" : ""}>
                {metric.tone === "amber" ? "" : "↑ "}
                {metric.change}
              </small>
            </div>
          </article>
        ))}
      </section>

      <section className="analytics-middle">
        <article className="analytics-panel revenue-panel">
          <header className="analytics-heading">
            <h2>
              <Icon name="chart" />
              Monthly Revenue
            </h2>
            <select
              defaultValue="Last 6 Months"
              aria-label="Revenue chart period"
            >
              <option>Last 6 Months</option>
              <option>This Year</option>
            </select>
          </header>
          <div className="bar-chart">
            <div className="bar-axis">
              <span>100K</span>
              <span>80K</span>
              <span>60K</span>
              <span>40K</span>
              <span>20K</span>
              <span>0K</span>
            </div>
            <div className="bar-plot">
              {monthlyRevenue.map(([month, value]) => (
                <div className="bar-column" key={month}>
                  <b>{value}K</b>
                  <i style={{ height: `${Number(value) * 1.75}px` }} />
                  <span>{month}</span>
                </div>
              ))}
            </div>
          </div>
        </article>
        <article className="analytics-panel distribution-panel">
          <header className="analytics-heading">
            <h2>
              <Icon name="pie" />
              User Distribution
            </h2>
          </header>
          <div className="distribution-content">
            <div className="pie-chart">
              <span className="pie-label pie-label-one">60%</span>
              <span className="pie-label pie-label-two">28%</span>
              <span className="pie-label pie-label-three">12%</span>
            </div>
            <div className="pie-legend">
              <span>
                <i className="legend-staff" />
                Staff <b>60%</b>
              </span>
              <span>
                <i className="legend-supervisor" />
                Supervisor <b>28%</b>
              </span>
              <span>
                <i className="legend-admin" />
                Admin <b>12%</b>
              </span>
            </div>
          </div>
        </article>
        <article className="analytics-panel quick-panel">
          <header className="analytics-heading">
            <h2>
              <Icon name="sparkle" />Quick Actions
            </h2>
          </header>
          <div className="analytics-quick-grid">
            <QuickAction to="/users/staff" icon="staff" label="Add User" />
            <QuickAction to="/services/dmart" icon="bus" label="Add Service" />
            <QuickAction to="/reports" icon="file" label="View Reports" />
            <QuickAction to="/payments" icon="wallet" label="Payments" />
          </div>
        </article>
      </section>

      <section className="analytics-bottom">
        <article className="analytics-panel users-panel">
          <header className="analytics-heading">
            <h2>
              <Icon name="users" />
              Recent Users
            </h2>
            <Link to="/users/staff">View All →</Link>
          </header>
          <div className="table-scroll">
            <table className="overview-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined On</th>
                </tr>
              </thead>
              <tbody>
                {users.map(([initials, name, role, status, joined]) => (
                  <tr key={initials}>
                    <td>
                      <span className="user-initials">{initials}</span>
                      {name}
                    </td>
                    <td>{role}</td>
                    <td>
                      <span className={`status-pill ${status.toLowerCase()}`}>
                        {status}
                      </span>
                    </td>
                    <td>{joined}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="analytics-panel activities-panel">
          <header className="analytics-heading">
            <h2>
              <Icon name="bell" />
              Recent Activities
            </h2>
            <Link to="/reports">View All →</Link>
          </header>
          <Activity
            icon="users"
            title="New staff registered"
            time="10 minutes ago"
            status="Completed"
          />
          <Activity
            icon="bus"
            title="New service added"
            time="25 minutes ago"
            status="Completed"
          />
          <Activity
            icon="wallet"
            title="Payment received"
            time="1 hour ago"
            status="Success"
          />
          <Activity
            icon="calendar"
            title="Leave request submitted"
            time="2 hours ago"
            status="Pending"
          />
        </article>
        <article className="analytics-panel schedule-panel">
          <header className="analytics-heading">
            <h2>
              <Icon name="calendar" />
              Upcoming Schedules
            </h2>
            <Link to="/services/dmart">View All →</Link>
          </header>
          <table className="overview-table schedule-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Service</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Nov 25, 2025</td>
                <td>City Route A</td>
                <td>
                  <span className="status-pill active">On Time</span>
                </td>
              </tr>
              <tr>
                <td>Nov 26, 2025</td>
                <td>Airport Shuttle</td>
                <td>
                  <span className="status-pill active">On Time</span>
                </td>
              </tr>
              <tr>
                <td>Nov 27, 2025</td>
                <td>Intercity Bus</td>
                <td>
                  <span className="status-pill pending">Pending</span>
                </td>
              </tr>
            </tbody>
          </table>
        </article>
      </section>
    </div>
  );
}

function QuickAction({
  to,
  icon,
  label,
}: {
  to: string;
  icon: string;
  label: string;
}) {
  return (
    <Link className="analytics-quick-action" to={to}>
      <Icon name={icon} />
      <b>{label}</b>
    </Link>
  );
}

function Activity({
  icon,
  title,
  time,
  status,
}: {
  icon: string;
  title: string;
  time: string;
  status: string;
}) {
  return (
    <div className="analytics-activity">
      <span className="analytics-activity-icon bg-blue-50 text-blue-600">
        <Icon name={icon} />
      </span>
      <div>
        <b>{title}</b>
        <small>{time}</small>
      </div>
      <span
        className={`status-pill ${status === "Pending" ? "pending" : "active"}`}
      >
        {status}
      </span>
    </div>
  );
}


