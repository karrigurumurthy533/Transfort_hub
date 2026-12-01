import React from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { DataTablePage } from './DataTablePage';
import type { RootState } from '../store/store';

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
const driverRows = [
  ['Arun Kumar', 'Driver', 'Nov 22, 2025', 'Active'],
  ['Nimal Perera', 'Driver', 'Nov 20, 2025', 'Active'],
  ['Kasun Silva', 'Driver', 'Nov 18, 2025', 'Pending'],
];

export function Users() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const { pathname } = useLocation();
  const isAdmin = role === 'admin';
  const adminPath = pathname.replace(/\/$/, '');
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
    ]} columns={['Name', 'Role', 'Joined On', 'Status']} rows={driverRows} />;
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




