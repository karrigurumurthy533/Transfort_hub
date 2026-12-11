import React from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { DataTablePage } from './DataTablePage';
import { DriverDetailsPage, type DriverDemoProfile } from './DriverDetailsPage';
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
const driverProfiles: Record<string, DriverDemoProfile> = {
  "arun-kumar": { id: "arun-kumar", name: "Arun Kumar", code: "DRV-2048", role: "Driver", joined: "Nov 22, 2025", status: "Active", email: "arun.kumar@example.com", phone: "+91 98765 43210", gender: "Male", dateOfBirth: "14 May 1996", address: "12 Lake View Road, Kukatpally, Hyderabad, Telangana", accountHolder: "Arun Kumar", accountNumber: "•••• •••• 4821", bank: "State Bank of India", ifsc: "SBIN0001234", branch: "Kukatpally", aadhaar: "aadhaar-demo.pdf", pan: "pan-demo.pdf" },
  "nimal-perera": { id: "nimal-perera", name: "Nimal Perera", code: "DRV-2051", role: "Driver", joined: "Nov 20, 2025", status: "Active", email: "nimal.perera@example.com", phone: "+94 77 123 4567", gender: "Male", dateOfBirth: "03 Feb 1993", address: "24 Park Street, Colombo 05, Sri Lanka", accountHolder: "Nimal Perera", accountNumber: "•••• •••• 7316", bank: "Bank of Ceylon", ifsc: "BOCE0000123", branch: "Colombo 05", aadhaar: "aadhaar-demo.pdf", pan: "pan-demo.pdf" },
  "kasun-silva": { id: "kasun-silva", name: "Kasun Silva", code: "DRV-2060", role: "Driver", joined: "Nov 18, 2025", status: "Pending", email: "kasun.silva@example.com", phone: "+94 71 234 5678", gender: "Male", dateOfBirth: "22 Aug 1998", address: "8 Temple Lane, Dehiwala, Sri Lanka", accountHolder: "Kasun Silva", accountNumber: "•••• •••• 9042", bank: "Commercial Bank", ifsc: "COMM0000456", branch: "Dehiwala", aadhaar: "aadhaar-demo.pdf", pan: "pan-demo.pdf" },
};

const driverSlug = (name: string) => name.toLowerCase().trim().replace(/\s+/g, "-");

export function Users() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const { pathname } = useLocation();
  const navigate = useNavigate();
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
    const driverId = pathname.match(/^\/users\/delivery-agents\/([^/]+)$/)?.[1];
    if (driverId && driverProfiles[driverId]) {
      return <DriverDetailsPage profile={driverProfiles[driverId]} />;
    }
    return <DataTablePage title="Drivers" description="Drivers assigned to your unit." summaries={[
      { label: 'Drivers', value: '24', change: 'Assigned to your unit', tone: 'blue' },
      { label: 'Active', value: '21', change: 'On duty', tone: 'mint' },
      { label: 'Pending', value: '3', change: 'Needs review', tone: 'amber' },
      { label: "Today's Leaves", value: '2', change: 'Drivers on leave today', tone: 'sky' },
    ]} columns={['Name', 'Role', 'Joined On', 'Status']} rows={driverRows} showAdd={false} onRowClick={(row) => navigate(`/users/delivery-agents/${driverSlug(row[0])}`)} />;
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




