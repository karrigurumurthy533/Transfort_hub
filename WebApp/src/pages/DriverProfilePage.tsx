import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDriverProfileApi } from '../api/api.js';
import type { DriverProfileResponse } from '../api/api.js';

function Value({ label, value }: { label: string; value?: string | null }) {
  return <div className="driver-detail-item"><div><small>{label}</small><b>{value || 'Not provided'}</b></div></div>;
}

export function DriverProfilePage({ driverId }: { driverId: string }) {
  const [profile, setProfile] = useState<DriverProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getDriverProfileApi(driverId)
      .then((data) => { if (active) setProfile(data); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load driver profile.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [driverId]);

  if (loading) return <section className="driver-details-page"><Link to="/users/delivery-agents" className="driver-details-back">← Back to drivers</Link><p role="status">Loading driver profile…</p></section>;
  if (error || !profile) return <section className="driver-details-page"><Link to="/users/delivery-agents" className="driver-details-back">← Back to drivers</Link><p role="alert">{error || 'Driver profile not found.'}</p></section>;

  const { user, bank_details: bank, documents_by_type: documents, vehicle } = profile;
  const uploadedDocuments = Object.values(documents ?? {}).filter((doc) => {
    if (!doc?.url) return false;
    const type = doc.document_type.toLowerCase().replace(/[^a-z]/g, '');
    return type !== 'profilephoto' && !type.startsWith('pickup');
  });
  const status = user.kyc_status || user.status || 'PENDING';

  return <div className="driver-details-page">
    <Link to="/users/delivery-agents" className="driver-details-back">← Back to drivers</Link>
    <div className="driver-details-banner"><div><span className="driver-details-eyebrow">DRIVER PROFILE</span><h1>{user.full_name}</h1><p>{user.user_code} · Registered {user.joined_at ? new Date(user.joined_at).toLocaleDateString() : '—'}</p></div><span className={`driver-details-status ${status.toLowerCase()}`}>{status.replaceAll('_', ' ')}</span></div>
    <div className="driver-profile-layout">
      <aside className="driver-profile-sidebar">
        <section className="driver-photo-card"><div className="driver-photo-frame"><img src={user.profile_photo_url || '/driver-demo-photo.png'} alt={`${user.full_name} profile`} /></div><h2>{user.full_name}</h2><p>Driver</p></section>
        <section className="driver-quick-info"><h3>Contact</h3><Value label="Mobile number" value={user.mobile_number}/><Value label="Email address" value={user.email}/></section>
        <section className="driver-info-card driver-uploaded-documents-card"><header><div><h2>Uploaded documents</h2><p>Documents submitted during registration</p></div></header><div className="driver-uploaded-documents">{uploadedDocuments.length ? uploadedDocuments.map((doc) => <a className="driver-uploaded-document" href={doc!.url!} target="_blank" rel="noreferrer" key={doc!.id}><span className="driver-real-pdf-icon" aria-hidden="true"><b>PDF</b></span><span className="driver-document-meta"><b>{doc!.document_type.replaceAll('_', ' ')}</b><small>{doc!.file_name || 'Uploaded file'}</small><strong>{doc!.verification_status.replaceAll('_', ' ')}</strong></span></a>) : <p>No documents uploaded.</p>}</div></section>
      </aside>
      <main className="driver-profile-content">
        <section className="driver-info-card"><header><div><h2>Personal information</h2><p>Driver registration details</p></div></header><div className="driver-detail-grid"><Value label="Full name" value={user.full_name}/><Value label="Email" value={user.email}/><Value label="Phone" value={user.mobile_number}/><Value label="Gender" value={user.gender}/><Value label="Date of birth" value={user.date_of_birth}/><Value label="Driver ID" value={user.user_code}/><Value label="Residential address" value={user.full_address}/><Value label="KYC remarks" value={user.kyc_remarks}/></div></section>
        <section className="driver-info-card"><header><div><h2>Bank details</h2><p>Driver payout information</p></div></header><div className="driver-detail-grid"><Value label="Account holder" value={bank?.account_holder_name}/><Value label="Account number" value={bank?.account_number}/><Value label="Bank name" value={bank?.bank_name}/><Value label="IFSC code" value={bank?.ifsc_code}/><Value label="Branch" value={bank?.branch_name}/><Value label="UPI ID" value={bank?.upi_id}/></div></section>
        <section className="driver-info-card"><header><div><h2>Vehicle details</h2><p>Registered vehicle and RC</p></div></header>{vehicle ? <div className="driver-detail-grid"><Value label="Vehicle number" value={vehicle.vehicle_number}/><Value label="Vehicle type" value={vehicle.vehicle_type}/><Value label="Vehicle status" value={vehicle.status}/><Value label="RC document" value={vehicle.rc_file_name}/>{vehicle.rc_document_url && <a href={vehicle.rc_document_url} target="_blank" rel="noreferrer">Open RC document</a>}</div> : <p>No vehicle registered.</p>}</section>
      </main>
    </div>
  </div>;
}
