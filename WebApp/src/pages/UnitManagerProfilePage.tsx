import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getUnitManagerProfileApi } from '../api/api.js';
import type { UnitManagerProfileResponse } from '../api/api.js';
import { DataTablePage } from './DataTablePage';
import { SmallCenterLoader } from '../components/SmallCenterLoader';

export function UnitManagerProfilePage({ unitManagerId }: { unitManagerId: string }) {
  const [profile, setProfile] = useState<UnitManagerProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getUnitManagerProfileApi(unitManagerId)
      .then((data) => { if (active) setProfile(data); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load Unit Manager details.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [unitManagerId]);

  if (loading) return <section className="unit-manager-detail-page"><Link to="/users/unit-managers" className="driver-details-back">← Back to Unit Managers</Link><SmallCenterLoader label="Loading Unit Manager details…" /></section>;
  if (error || !profile) return <section className="driver-details-page"><Link to="/users/unit-managers" className="driver-details-back">← Back to Unit Managers</Link><p role="alert">{error || 'Unit Manager not found.'}</p></section>;

  const manager = profile.unit_manager;
  const rows = profile.drivers.map((driver) => [
    driver.full_name || '—', driver.email || '—', driver.mobile_number || '—',
    driver.kyc_status || driver.status || 'Pending',
  ]);

  return <section className="unit-manager-detail-page">
    <Link to="/users/unit-managers" className="driver-details-back">← Back to Unit Managers</Link>
    <header className="unit-manager-detail-banner">
      <span className="unit-manager-detail-avatar">{manager.full_name?.trim()?.charAt(0)?.toUpperCase() || 'U'}</span>
      <div><small>UNIT MANAGER</small><h1>{manager.full_name}</h1><p>{manager.user_code} · Joined {manager.joined_at ? new Date(manager.joined_at).toLocaleDateString() : '—'}</p></div>
      <span className={`driver-details-status ${(manager.status || 'active').toLowerCase()}`}>{manager.status || 'active'}</span>
    </header>
    <section className="driver-info-card unit-manager-contact-card"><header><div><h2>Unit Manager details</h2><p>Profile and contact information</p></div></header><div className="driver-detail-grid">
      <div className="driver-detail-item"><div><small>Full name</small><b>{manager.full_name || 'Not provided'}</b></div></div>
      <div className="driver-detail-item"><div><small>Email</small><b>{manager.email || 'Not provided'}</b></div></div>
      <div className="driver-detail-item"><div><small>Phone</small><b>{manager.mobile_number || 'Not provided'}</b></div></div>
      <div className="driver-detail-item"><div><small>Gender</small><b>{manager.gender || 'Not provided'}</b></div></div>
      <div className="driver-detail-item wide"><div><small>Address</small><b>{manager.full_address || 'Not provided'}</b></div></div>
    </div></section>
    <DataTablePage title="Assigned Drivers" description={`Drivers assigned to ${manager.full_name}.`} summaries={[
      { label: 'Assigned Drivers', value: String(profile.drivers.length), change: 'Current assignments', tone: 'blue' },
      { label: 'Active', value: String(profile.drivers.filter((driver) => driver.status === 'active').length), change: 'Active accounts', tone: 'mint' },
      { label: 'Inactive', value: String(profile.drivers.filter((driver) => driver.status === 'inactive').length), change: 'Inactive accounts', tone: 'sky' },
      { label: 'Pending KYC', value: String(profile.drivers.filter((driver) => ['PENDING', 'UNDER_REVIEW', 'NEEDS_CORRECTION'].includes(driver.kyc_status?.toUpperCase())).length), change: 'Awaiting review', tone: 'amber' },
    ]} columns={['Name', 'Email', 'Phone', 'KYC Status']} rows={rows} showAdd={false} onRowClick={(row) => {
      const driver = profile.drivers.find((item) => item.email === row[1]);
      if (driver?.id) navigate(`/users/delivery-agents/${driver.id}`);
    }} />
  </section>;
}
