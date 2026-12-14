import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProjectManagerProfileApi } from '../api/api.js';
import type { ProjectManagerProfileResponse } from '../api/api.js';
import { DataTablePage } from './DataTablePage';
import { SmallCenterLoader } from '../components/SmallCenterLoader';

export function ProjectManagerProfilePage({ projectManagerId }: { projectManagerId: string }) {
  const [profile, setProfile] = useState<ProjectManagerProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getProjectManagerProfileApi(projectManagerId)
      .then((data) => { if (active) setProfile(data); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load Project Manager details.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectManagerId]);

  if (loading) return <section className="unit-manager-detail-page"><Link to="/users/project-managers" className="driver-details-back">← Back to Project Managers</Link><SmallCenterLoader label="Loading Project Manager details…" /></section>;
  if (error || !profile) return <section className="driver-details-page"><Link to="/users/project-managers" className="driver-details-back">← Back to Project Managers</Link><p role="alert">{error || 'Project Manager not found.'}</p></section>;

  const manager = profile.project_manager;
  const unitManagerRows = profile.unit_managers.map((unitManager) => [
    unitManager.full_name || '—', unitManager.user_code || '—', unitManager.email || '—',
    unitManager.joined_at ? new Date(unitManager.joined_at).toLocaleDateString() : '—', unitManager.status || 'active',
  ]);
  const detail = (label: string, value?: string | null) => <div className="driver-detail-item"><div><small>{label}</small><b>{value || 'Not provided'}</b></div></div>;

  return <section className="unit-manager-detail-page">
    <Link to="/users/project-managers" className="driver-details-back">← Back to Project Managers</Link>
    <header className="unit-manager-detail-banner">
      <span className="unit-manager-detail-avatar">{manager.full_name?.trim()?.charAt(0)?.toUpperCase() || 'P'}</span>
      <div><small>PROJECT MANAGER</small><h1>{manager.full_name}</h1><p>{manager.user_code} · Joined {manager.joined_at ? new Date(manager.joined_at).toLocaleDateString() : '—'}</p></div>
      <span className={`driver-details-status ${(manager.status || 'active').toLowerCase()}`}>{manager.status || 'active'}</span>
    </header>
    <section className="driver-info-card unit-manager-contact-card"><header><div><h2>Project Manager details</h2><p>Profile and contact information</p></div></header><div className="driver-detail-grid">
      {detail('Full name', manager.full_name)}{detail('Email', manager.email)}{detail('Phone', manager.mobile_number)}{detail('Gender', manager.gender)}{detail('Address', manager.full_address)}
    </div></section>
    <DataTablePage title="Unit Managers" description={`Unit Managers created by ${manager.full_name}.`} summaries={[
      { label: 'Unit Managers', value: String(profile.unit_manager_count), change: 'Created by this Project Manager', tone: 'blue' },
      { label: 'Active', value: String(profile.unit_managers.filter((item) => item.status === 'active').length), change: 'Currently active', tone: 'mint' },
      { label: 'Inactive', value: String(profile.unit_managers.filter((item) => item.status === 'inactive').length), change: 'Inactive accounts', tone: 'amber' },
    ]} columns={['Name', 'User Code', 'Email', 'Joined On', 'Status']} rows={unitManagerRows} showAdd={false} />
  </section>;
}
