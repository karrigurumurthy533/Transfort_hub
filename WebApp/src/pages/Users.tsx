import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { DataTablePage } from './DataTablePage';
import { DriverProfilePage } from './DriverProfilePage';
import { UnitManagerProfilePage } from './UnitManagerProfilePage';
import { ProjectManagerProfilePage } from './ProjectManagerProfilePage';
import { SmallCenterLoader } from '../components/SmallCenterLoader';
import type { RootState } from '../store/store';
import { assignDriverToUnitManagerApi, listDriversApi, listProjectManagersApi, listUnitManagersApi } from '../api/api.js';
import type { DriverListRecord, UnitManagerRecord } from '../api/api.js';

const adminRows = [
  ['Ravi Kumar', 'Staff', 'Nov 24, 2025', 'Active'],
  ['Suresh Reddy', 'Supervisor', 'Nov 24, 2025', 'Active'],
  ['Priya Sharma', 'Staff', 'Nov 23, 2025', 'Pending'],
  ['Arun Kumar', 'Delivery Agent', 'Nov 22, 2025', 'Active'],
  ['Meena Patel', 'Customer', 'Nov 20, 2025', 'Active'],
];
export function Users() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAdmin = role === 'admin';
  const adminPath = pathname.replace(/\/$/, '');
  const isDriverTable = adminPath === '/users/delivery-agents';
  const isUnitManagerTable = adminPath === '/users/unit-managers';
  const selectedDriverId = adminPath.match(/^\/users\/delivery-agents\/([^/]+)$/)?.[1];
  const selectedUnitManagerId = adminPath.match(/^\/users\/unit-managers\/([^/]+)$/)?.[1];
  const selectedProjectManagerId = adminPath.match(/^\/users\/project-managers\/([^/]+)$/)?.[1];
  const [drivers, setDrivers] = useState<DriverListRecord[]>([]);
  const [driversLoading, setDriversLoading] = useState(false);
  const [driversError, setDriversError] = useState('');
  const [unitManagers, setUnitManagers] = useState<UnitManagerRecord[]>([]);
  const [unitManagersLoading, setUnitManagersLoading] = useState(false);
  const [unitManagersError, setUnitManagersError] = useState('');
  const [projectManagers, setProjectManagers] = useState<UnitManagerRecord[]>([]);
  const [projectManagersLoading, setProjectManagersLoading] = useState(false);
  const [projectManagersError, setProjectManagersError] = useState('');
  const [assigningDriver, setAssigningDriver] = useState<DriverListRecord | null>(null);
  const [selectedManagerId, setSelectedManagerId] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSuccess, setAssignSuccess] = useState('');
  const [savingAssignment, setSavingAssignment] = useState(false);

  useEffect(() => {
    if (!assignSuccess) return;
    const timer = window.setTimeout(() => setAssignSuccess(''), 3200);
    return () => window.clearTimeout(timer);
  }, [assignSuccess]);

  useEffect(() => {
    if ((!isDriverTable || role !== 'project_manager') && !isUnitManagerTable) return;
    let active = true;
    setUnitManagersLoading(true);
    setUnitManagersError('');
    listUnitManagersApi().then((response) => { if (active) setUnitManagers(response.unit_managers ?? []); })
      .catch((error: unknown) => { if (active) setUnitManagersError(error instanceof Error ? error.message : 'Could not load Unit Managers.'); })
      .finally(() => { if (active) setUnitManagersLoading(false); });
    return () => { active = false; };
  }, [isDriverTable, isUnitManagerTable, role]);

  useEffect(() => {
    if (!isAdmin || adminPath !== '/users/project-managers') return;
    let active = true;
    setProjectManagersLoading(true);
    setProjectManagersError('');
    listProjectManagersApi()
      .then((response) => { if (active) setProjectManagers(response.project_managers ?? []); })
      .catch((error: unknown) => { if (active) setProjectManagersError(error instanceof Error ? error.message : 'Could not load Project Managers.'); })
      .finally(() => { if (active) setProjectManagersLoading(false); });
    return () => { active = false; };
  }, [isAdmin, adminPath]);

  async function assignDriver() {
    if (!assigningDriver?.id || !selectedManagerId) return;
    setSavingAssignment(true);
    setAssignError('');
    setAssignSuccess('');
    try {
      const response = await assignDriverToUnitManagerApi(assigningDriver.id, selectedManagerId);
      const manager = unitManagers.find((item) => item.id === selectedManagerId);
      const assignedManagerName = response.assigned_unit_manager?.full_name ?? manager?.full_name ?? '';
      setDrivers((current) => current.map((driver) => driver.id === assigningDriver.id
        ? { ...driver, assigned_unit_manager_id: selectedManagerId, assigned_unit_manager_name: assignedManagerName }
        : driver));
      setAssignSuccess('Driver assigned successfully.');
      setAssigningDriver(null);
    } catch (error) {
      setAssignError(error instanceof Error ? error.message : 'Could not assign this driver.');
    } finally {
      setSavingAssignment(false);
    }
  }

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
  if (selectedProjectManagerId && isAdmin) return <ProjectManagerProfilePage projectManagerId={selectedProjectManagerId} />;
  if (selectedUnitManagerId) return <UnitManagerProfilePage unitManagerId={selectedUnitManagerId} />;
  if (isAdmin && adminPath === '/users/project-managers' && projectManagersLoading) return <SmallCenterLoader label="Loading Project Managers..." />;
  if (isUnitManagerTable && unitManagersLoading) return <SmallCenterLoader label="Loading Unit Managers…" />;
  if (isDriverTable && driversLoading) return <SmallCenterLoader label="Loading drivers..." />;

  if (isDriverTable) {
    const rows = drivers.map((driver) => [
      driver.full_name || '—',
      driver.email || '—',
      driver.mobile_number || '—',
      driver.joined_at ? new Date(driver.joined_at).toLocaleDateString() : '—',
      driver.assigned_unit_manager_name || 'Not assigned',
      driver.kyc_status || driver.status || 'Pending',
    ]);
    return <>
      {driversError && <p role="alert" className="form-error">{driversError}</p>}
      {assignError && <p role="alert" className="form-error">{assignError}</p>}
      {assignSuccess && <div className="driver-assignment-toast" role="status"><span>✓</span>{assignSuccess}</div>}
      {assigningDriver && <div className="driver-assign-overlay" role="presentation" onClick={() => setAssigningDriver(null)}><section className="driver-assign-modal" role="dialog" aria-modal="true" aria-labelledby="assign-driver-title" onClick={(event) => event.stopPropagation()}><header><div><h2 id="assign-driver-title">Assign driver</h2><p>Choose a Unit Manager for {assigningDriver.full_name}.</p></div><button type="button" aria-label="Close" onClick={() => setAssigningDriver(null)}>×</button></header><div className="driver-assign-list">{unitManagers.length ? unitManagers.map((manager) => <label className={`driver-assign-manager${selectedManagerId === manager.id ? ' selected' : ''}`} key={manager.id}><input type="radio" name="unit-manager" value={manager.id} checked={selectedManagerId === manager.id} onChange={() => setSelectedManagerId(manager.id)} /><span className="driver-assign-avatar">{manager.full_name?.trim()?.charAt(0)?.toUpperCase() || 'U'}</span><span className="driver-assign-manager-info"><strong>{manager.full_name}</strong><small>{manager.email || 'Email not available'}</small><small>{manager.user_code}</small></span></label>) : <p className="driver-assign-empty">No active Unit Managers found.</p>}</div><footer><button type="button" className="driver-assign-cancel" onClick={() => setAssigningDriver(null)}>Cancel</button><button type="button" className="driver-assign-submit" disabled={!selectedManagerId || savingAssignment} onClick={assignDriver}>{savingAssignment ? 'Assigning…' : 'Assign'}</button></footer></section></div>}
      <DataTablePage key={adminPath} title="Drivers" description="Drivers registered in TransportHub." summaries={[
        { label: 'Drivers', value: String(drivers.length), change: 'Registered drivers', tone: 'blue' },
        { label: 'Active', value: String(drivers.filter((driver) => driver.status === 'active').length), change: 'Active accounts', tone: 'mint' },
        { label: 'Inactive', value: String(drivers.filter((driver) => driver.status?.toLowerCase() === 'inactive').length), change: 'Inactive accounts', tone: 'sky' },
        { label: 'Pending', value: String(drivers.filter((driver) => ['PENDING', 'UNDER_REVIEW', 'NEEDS_CORRECTION'].includes(driver.kyc_status?.toUpperCase())).length), change: 'KYC review', tone: 'amber' },
      ]} columns={['Name', 'Email', 'Phone', 'Joined On', 'Assigned To', 'KYC Status']} rows={rows} showAdd={false} onRowClick={(row) => {
        const driver = drivers.find((item) => item.email === row[1]);
        if (driver?.id) navigate(`/users/delivery-agents/${driver.id}`);
      }} rowAction={role === 'project_manager' ? (row) => {
        const driver = drivers.find((item) => item.email === row[1]);
        return <button className="table-row-action" type="button" disabled={!unitManagers.length} onClick={() => {
          if (!driver) return;
          setAssignError(''); setAssignSuccess(''); setSelectedManagerId(''); setAssigningDriver(driver);
        }}>Assign</button>;
      } : undefined} />
    </>;
  }
  if (isAdmin && adminPath === '/users/project-managers') {
    return <>
      {projectManagersError && <p role="alert" className="form-error">{projectManagersError}</p>}
      <DataTablePage title="Project Managers" description="Manage project managers." summaries={[
        { label: 'Project Managers', value: String(projectManagers.length), change: 'Registered project managers', tone: 'blue' },
        { label: 'Active', value: String(projectManagers.filter((manager) => manager.status === 'active').length), change: 'Currently active', tone: 'mint' },
        { label: 'Inactive', value: String(projectManagers.filter((manager) => manager.status === 'inactive').length), change: 'Inactive accounts', tone: 'amber' },
      ]} columns={['Name', 'User Code', 'Role', 'Joined On', 'Status']} rows={projectManagers.map((manager) => [manager.full_name, manager.user_code, 'Project Manager', manager.joined_at ? new Date(manager.joined_at).toLocaleDateString() : '—', manager.status || 'active'])} addHref="/users/project-managers/new" onRowClick={(row) => {
        const manager = projectManagers.find((item) => item.user_code === row[1]);
        if (manager?.id) navigate(`/users/project-managers/${manager.id}`);
      }} />
    </>;
  }
  if (isAdmin && adminPath === '/users/unit-managers') {
    return <DataTablePage title="Unit Managers" description="Manage unit managers." summaries={[
      { label: 'Unit Managers', value: String(unitManagers.length), change: 'Registered unit managers', tone: 'blue' },
      { label: 'Active', value: String(unitManagers.filter((manager) => manager.status === 'active').length), change: 'Currently active', tone: 'mint' },
      { label: 'Inactive', value: String(unitManagers.filter((manager) => manager.status === 'inactive').length), change: 'Inactive accounts', tone: 'amber' },
      { label: 'Pending', value: String(unitManagers.filter((manager) => manager.status?.toLowerCase() === 'pending').length), change: 'Awaiting review', tone: 'sky' },
    ]} columns={['Name', 'Email', 'Role', 'Joined On', 'Status']} rows={unitManagers.map((manager) => [manager.full_name, manager.email || '—', 'Unit Manager', manager.joined_at ? new Date(manager.joined_at).toLocaleDateString() : '—', manager.status || 'active'])} addHref="/users/unit-managers/new" onRowClick={(row) => {
      const manager = unitManagers.find((item) => item.email === row[1]);
      if (manager?.id) navigate(`/users/unit-managers/${manager.id}`);
    }} />;
  }
  const isProjectManager = role === 'project_manager';
  const isUnitManager = role === 'unit_manager';
  if (isProjectManager) {
    return <section className="unit-managers-page">
      {unitManagersError && <p role="alert" className="form-error">{unitManagersError}</p>}
      {unitManagersLoading && <div className="unit-managers-loading" role="status"><span />Loading Unit Managers…</div>}
      <DataTablePage key={adminPath} title="Unit Managers" description="Unit managers assigned to your projects." summaries={[
        { label: 'Unit Managers', value: String(unitManagers.length), change: 'Registered unit managers', tone: 'blue' },
        { label: 'Active', value: String(unitManagers.filter((manager) => manager.status === 'active').length), change: 'Currently active', tone: 'mint' },
        { label: 'Inactive', value: String(unitManagers.filter((manager) => manager.status === 'inactive').length), change: 'Inactive accounts', tone: 'amber' },
        { label: 'Pending', value: String(unitManagers.filter((manager) => manager.status?.toLowerCase() === 'pending').length), change: 'Awaiting review', tone: 'sky' },
      ]} columns={['Name', 'Email', 'Role', 'Joined On', 'Status']} rows={unitManagers.map((manager) => [manager.full_name, manager.email || '—', 'Unit Manager', manager.joined_at ? new Date(manager.joined_at).toLocaleDateString() : '—', manager.status || 'active'])} addHref="/users/unit-managers/new" onRowClick={(row) => {
        const manager = unitManagers.find((item) => item.email === row[1]);
        if (manager?.id) navigate(`/users/unit-managers/${manager.id}`);
      }} />
    </section>;
  }
  if (isUnitManager) {
    return <DataTablePage title="Drivers" description="Drivers assigned to your unit." summaries={[
      { label: 'Drivers', value: '24', change: 'Assigned to your unit', tone: 'blue' },
      { label: 'Active', value: '21', change: 'On duty', tone: 'mint' },
      { label: 'Pending', value: '3', change: 'Needs review', tone: 'amber' },
      { label: "Today's Leaves", value: '2', change: 'Drivers on leave today', tone: 'sky' },
    ]} columns={['Name', 'Role', 'Joined On', 'Status']} rows={[]} showAdd={false} loading />;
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




