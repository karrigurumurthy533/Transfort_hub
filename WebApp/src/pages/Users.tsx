import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { DataTablePage } from './DataTablePage';
import { DriverProfilePage } from './DriverProfilePage';
import type { RootState } from '../store/store';
import { listDriversApi } from '../api/api.js';
import type { DriverListRecord } from '../api/api.js';

const adminRows = [
  ['Ravi Kumar', 'Staff', 'Nov 24, 2025', 'Active'],
  ['Suresh Reddy', 'Supervisor', 'Nov 24, 2025', 'Active'],
  ['Priya Sharma', 'Staff', 'Nov 23, 2025', 'Pending'],
  ['Arun Kumar', 'Delivery Agent', 'Nov 22, 2025', 'Active'],
  ['Meena Patel', 'Customer', 'Nov 20, 2025', 'Active'],
];
const unitManagerRows = [
  ['Suresh Reddy', 'Unit Manager', 'Nov 24, 2025', 'Active'],
  ['Priya Sharma', 'Unit Manager', 'Nov 23, 2025', 'Active'],
  ['Arun Kumar', 'Unit Manager', 'Nov 22, 2025', 'Pending'],
];
const projectManagerRows = [
  ['Ravi Kumar', 'Project Manager', 'Nov 24, 2025', 'Active'],
  ['Suresh Reddy', 'Project Manager', 'Nov 23, 2025', 'Active'],
];
export function Users() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAdmin = role === 'admin';
  const adminPath = pathname.replace(/\/$/, '');
  const isDriverTable = adminPath === '/users/delivery-agents';
  const selectedDriverId = adminPath.match(/^\/users\/delivery-agents\/([^/]+)$/)?.[1];
  const [drivers, setDrivers] = useState<DriverListRecord[]>([]);
  const [driversLoading, setDriversLoading] = useState(false);
  const [driversError, setDriversError] = useState('');

  useEffect(() => {
    if (!isDriverTable) return;
    let active = true;
    setDriversLoading(true);
    setDriversError('');
    listDriversApi()
      .then((response) => { if (active) setDrivers(response.drivers ?? []); })
      .catch((error: unknown) => {
        if (active) setDriversError(error instanceof Error ? error.message : 'Could not load drivers.');
      })
      .finally(() => { if (active) setDriversLoading(false); });
    return () => { active = false; };
  }, [isDriverTable]);

  if (selectedDriverId) return <DriverProfilePage driverId={selectedDriverId} />;

  if (isDriverTable) {
    const rows = drivers.map((driver) => [
      driver.full_name || '—',
      driver.email || '—',
      driver.mobile_number || '—',
      driver.joined_at ? new Date(driver.joined_at).toLocaleDateString() : '—',
      driver.kyc_status || driver.status || 'Pending',
    ]);
    return <>
      {driversError && <p role="alert" className="form-error">{driversError}</p>}
      {driversLoading && <p role="status">Loading drivers…</p>}
      <DataTablePage title="Drivers" description="Drivers registered in TransportHub." summaries={[
        { label: 'Drivers', value: String(drivers.length), change: 'Registered drivers', tone: 'blue' },
        { label: 'Active', value: String(drivers.filter((driver) => driver.status === 'active').length), change: 'Active accounts', tone: 'mint' },
        { label: 'Inactive', value: String(drivers.filter((driver) => driver.status?.toLowerCase() === 'inactive').length), change: 'Inactive accounts', tone: 'sky' },
        { label: 'Pending', value: String(drivers.filter((driver) => ['PENDING', 'UNDER_REVIEW', 'NEEDS_CORRECTION'].includes(driver.kyc_status?.toUpperCase())).length), change: 'KYC review', tone: 'amber' },
      ]} columns={['Name', 'Email', 'Phone', 'Joined On', 'KYC Status']} rows={rows} showAdd={false} onRowClick={(row) => {
        const driver = drivers.find((item) => item.email === row[1]);
        if (driver?.id) navigate(`/users/delivery-agents/${driver.id}`);
      }} />
    </>;
  }
  if (isAdmin && adminPath === '/users/project-managers') {
    return <DataTablePage title="Project Managers" description="Manage project managers." summaries={[
      { label: 'Project Managers', value: '18', change: 'Across projects', tone: 'blue' },
      { label: 'Active', value: '16', change: 'Currently active', tone: 'mint' },
      { label: 'Pending Reviews', value: '2', change: 'Needs attention', tone: 'amber' },
    ]} columns={['Name', 'Role', 'Joined On', 'Status']} rows={projectManagerRows} addHref="/users/project-managers/new" />;
  }
  if (isAdmin && adminPath === '/users/unit-managers') {
    return <DataTablePage title="Unit Managers" description="Manage unit managers." summaries={[
      { label: 'Unit Managers', value: '18', change: 'Assigned to projects', tone: 'blue' },
      { label: 'Active', value: '16', change: 'Currently active', tone: 'mint' },
      { label: 'Pending Reviews', value: '2', change: 'Needs attention', tone: 'amber' },
    ]} columns={['Name', 'Role', 'Joined On', 'Status']} rows={unitManagerRows} addHref="/users/unit-managers/new" />;
  }
  const isProjectManager = role === 'project_manager';
  const isUnitManager = role === 'unit_manager';
  if (isProjectManager) {
    return <DataTablePage title="Unit Managers" description="Unit managers assigned to your projects." summaries={[
      { label: 'Unit Managers', value: '18', change: 'Assigned to projects', tone: 'blue' },
      { label: 'Active', value: '16', change: 'Currently active', tone: 'mint' },
      { label: 'Pending Reviews', value: '2', change: 'Needs attention', tone: 'amber' },
      { label: 'Today on Leave', value: '2', change: 'Unit Managers on leave today', tone: 'sky' },
    ]} columns={['Name', 'Role', 'Joined On', 'Status']} rows={unitManagerRows} addHref="/users/unit-managers/new" />;
  }
  if (isUnitManager) {
    return <DataTablePage title="Drivers" description="Drivers assigned to your unit." summaries={[
      { label: 'Drivers', value: '24', change: 'Assigned to your unit', tone: 'blue' },
      { label: 'Active', value: '21', change: 'On duty', tone: 'mint' },
      { label: 'Pending', value: '3', change: 'Needs review', tone: 'amber' },
      { label: "Today's Leaves", value: '2', change: 'Drivers on leave today', tone: 'sky' },
    ]} columns={['Name', 'Role', 'Joined On', 'Status']} rows={[]} showAdd={false} />;
  }

  return <section className="users-admin-page">
    <DataTablePage title="Users" description="Manage drivers, supervisors, and staff." summaries={[
      { label: 'Total Users', value: '2,480', change: '+12.5%', tone: 'blue' },
      { label: 'Drivers', value: '124', change: 'Active', tone: 'sky' },
      { label: 'Supervisors', value: '18', change: 'Active', tone: 'cyan' },
      { label: 'Active Staff', value: '86', change: '+5.4%', tone: 'mint' },
    ]} columns={['Name', 'Role', 'Joined On', 'Status']} rows={adminRows} />
  </section>;
}




