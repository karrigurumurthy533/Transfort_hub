import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

const userLinks = [
  ["Drivers", "delivery-agents"],
  ["Project Managers", "project-managers"],
  ["Unit Managers", "unit-managers"],
];
const serviceLinks = [
  ["Dmart", "dmart"],
  ["Ramco Cement Limited", "ramco-cement-limited"],
  ["Hostel Services", "hostel-services"],
  ["TBS Service", "tbs-service"],
];
const iconPaths: Record<string, string> = {
  dashboard:
    '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  services:
    '<path d="m21 8-9-5-9 5 9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="m19 15 2 2-2 3-3-1-2 1-.5 3h-3L10 20l-2-1-3 1-2-3 2-2v-3l-2-2 2-3 3 1 2-1 .5-3h3L14 7l2 1 3-1 2 3-2 2v3Z"/>',
  reports: '<path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3"/>',
  payments:
    '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  invoices:
    '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  orders:
    '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/><rect x="2" y="2" width="20" height="20" rx="4"/>',
  documents: '<path d="M6 3h8l5 5v13H6zM14 3v6h5"/><path d="M9 13h7M9 17h7"/>',
  leaves:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  attendance: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  notification:
    '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
};

function Icon({ name }: { name: string }) {
  return (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: iconPaths[name] ?? iconPaths.users }}
    />
  );
}

export function Sidebar() {
  const [usersOpen, setUsersOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const isProjectManager = role === "project_manager";
  const isAdmin = role === "admin";
  const isUnitManager = role === "unit_manager";

  return (
    <aside
      className={`sidebar${collapsed ? " sidebar-collapsed" : ""}`}
      id="sidebar"
    >
      <button
        className="brand"
        type="button"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((value) => !value)}
      >
        <span className="brand-mark">T</span>
        <span>
          transfort<span className="brand-light">hub</span>
          <small>MOVE WITH CONFIDENCE</small>
        </span>
      </button>
      <div className="workspace">
        <span>
          <b>TransfortHub</b>
          <small>
            {isProjectManager ? "Project workspace" : "Business workspace"}
          </small>
        </span>
      </div>
      <nav aria-label="Main navigation">
        <NavLink end className="nav-item" to="/dashboard">
          <Icon name="dashboard" />
          Dashboard
        </NavLink>
        {isAdmin ? (
          <>
            <NavLink className="nav-item" to="/vehicles"><Icon name="documents" />Vehicles</NavLink>
            <NavLink className="nav-item" to="/attendances"><Icon name="attendance" />Attendances</NavLink>
            <button className="nav-item nav-group-toggle" type="button" aria-expanded={usersOpen} onClick={() => setUsersOpen((open) => !open)}><Icon name="users" /> Users <span className="nav-chevron">{usersOpen ? "−" : "+"}</span></button>
            {usersOpen && <div className="nav-submenu">{userLinks.map(([label, path]) => <NavLink className="nav-item nav-subitem" to={`/users/${path}`} key={path}>{label}</NavLink>)}</div>}
            <NavLink className="nav-item" to="/services"><Icon name="services" />Services</NavLink>
          </>
        ) : isProjectManager ? (
          <>
            <NavLink className="nav-item" to="/users/unit-managers">
              <Icon name="users" />
              Unit Managers
            </NavLink>
            <NavLink className="nav-item" to="/users/delivery-agents">
              <Icon name="users" />
              Drivers
            </NavLink>
            <NavLink className="nav-item" to="/leaves">
              <Icon name="leaves" />
              Leaves
            </NavLink>
            <NavLink className="nav-item" to="/attendances">
              <Icon name="attendance" />
              Attendances
            </NavLink>
            <NavLink className="nav-item" to="/documents">
              <Icon name="documents" />
              Documents
            </NavLink>
            <NavLink className="nav-item" to="/invoices">
              <Icon name="invoices" />
              Invoices
            </NavLink>
          </>
        ) : isUnitManager ? (
          <>
            <NavLink className="nav-item" to="/users/delivery-agents">
              <Icon name="users" />
              Drivers
            </NavLink>
            <NavLink className="nav-item" to="/orders">
              <Icon name="orders" />
              Order Management
            </NavLink>
            <NavLink className="nav-item" to="/payments">
              <Icon name="payments" />
              Payments
            </NavLink>
            <NavLink className="nav-item" to="/leaves">
              <Icon name="leaves" />
              Leaves
            </NavLink>
            <NavLink className="nav-item" to="/attendances">
              <Icon name="attendance" />
              Attendances
            </NavLink>
            <NavLink className="nav-item" to="/invoices">
              <Icon name="invoices" />
              Invoices
            </NavLink>
          </>
        ) : (
          <>
            <button
              className="nav-item nav-group-toggle"
              type="button"
              aria-expanded={usersOpen}
              onClick={() => setUsersOpen((open) => !open)}
            >
              <Icon name="users" />
              Users <span className="nav-chevron">{usersOpen ? "−" : "+"}</span>
            </button>
            {usersOpen && (
              <div className="nav-submenu">
                {userLinks.map(([label, path]) => (
                  <NavLink
                    className="nav-item nav-subitem"
                    to={`/users/${path}`}
                    key={path}
                  >
                    {label}
                  </NavLink>
                ))}
              </div>
            )}
            <button
              className="nav-item nav-group-toggle"
              type="button"
              aria-expanded={servicesOpen}
              onClick={() => setServicesOpen((open) => !open)}
            >
              <Icon name="services" />
              Services{" "}
              <span className="nav-chevron">{servicesOpen ? "−" : "+"}</span>
            </button>
            {servicesOpen && (
              <div className="nav-submenu">
                <NavLink className="nav-item nav-subitem" to="/services">
                  All Services
                </NavLink>
                {serviceLinks.map(([label, path]) => (
                  <NavLink
                    className="nav-item nav-subitem"
                    to={`/services/${path}`}
                    key={path}
                  >
                    {label}
                  </NavLink>
                ))}
              </div>
            )}
            <NavLink className="nav-item" to="/payments">
              <Icon name="payments" />
              Payments
            </NavLink>
            <NavLink className="nav-item" to="/invoices">
              <Icon name="invoices" />
              Invoices
            </NavLink>
            <NavLink className="nav-item" to="/documents">
              <Icon name="documents" />
              Documents
            </NavLink>
            <NavLink className="nav-item" to="/leaves">
              <Icon name="leaves" />
              Leaves
            </NavLink>
            <NavLink className="nav-item" to="/attendances">
              <Icon name="attendance" />
              Attendances
            </NavLink>
          </>
        )}
        {!isProjectManager && !isUnitManager ? <NavLink className="nav-item" to="/tracking">
          <Icon name="orders" />
          Live Tracking
        </NavLink> : null}
        <NavLink className="nav-item" to="/reports">
          <Icon name="reports" />
          Reports
        </NavLink>
        <NavLink className="nav-item" to="/notifications">
          <Icon name="notification" />
          Notifications
        </NavLink>
        <NavLink className="nav-item" to="/settings">
          <Icon name="settings" />
          Settings
        </NavLink>
      </nav>
    </aside>
  );
}
