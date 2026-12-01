import React, { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { createServiceApi } from '../api/api.js';

type ServiceFields = {
  serviceName: string;
  location: string;
  status: 'Active' | 'Inactive';
  city: string;
  state: string;
  country: string;
  pincode: string;
};

export function CreateService() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<ServiceFields>({
    serviceName: '', location: '', status: 'Active', city: '', state: '', country: '', pincode: '',
  });
  const update = (key: keyof ServiceFields, value: string) => setFields((current) => ({ ...current, [key]: value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createServiceApi({
        service_name: fields.serviceName,
        location: fields.location,
        status: fields.status,
        city: fields.city,
        state: fields.state,
        country: fields.country,
        pincode: fields.pincode,
      });
      navigate('/services');
    } catch (requestError) {
      if (axios.isAxiosError<{ error?: { message?: string } }>(requestError)) {
        setError(requestError.response?.data?.error?.message || 'Could not create the service. Please try again.');
      } else {
        setError('Could not create the service. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <section className="create-pm-page create-um-page">
    <form className="create-pm-form create-um-form" onSubmit={handleSubmit}>
      <div className="create-um-form-heading"><button type="button" className="create-um-back-arrow" aria-label="Go back" title="Go back" onClick={() => navigate(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h12"/></svg></button><div><h2>Add Service</h2><span>Enter service and location details</span></div></div>
      <div className="create-um-columns">
        <section className="create-um-details"><h3>Service details</h3>
          <label>Service Name<input required maxLength={160} value={fields.serviceName} onChange={(event) => update('serviceName', event.target.value)} placeholder="Enter service name" /></label>
          <label>Location<input required maxLength={200} value={fields.location} onChange={(event) => update('location', event.target.value)} placeholder="Enter service location" /></label>
          <label>Status<select value={fields.status} onChange={(event) => update('status', event.target.value)}><option>Active</option><option>Inactive</option></select></label>
        </section>
        <section className="create-um-details"><h3>Location details</h3>
          <label>City<input required maxLength={120} value={fields.city} onChange={(event) => update('city', event.target.value)} placeholder="Enter city" /></label>
          <label>State<input required maxLength={120} value={fields.state} onChange={(event) => update('state', event.target.value)} placeholder="Enter state" /></label>
          <label>Country<input required maxLength={120} value={fields.country} onChange={(event) => update('country', event.target.value)} placeholder="Enter country" /></label>
          <label>Pincode<input required maxLength={16} value={fields.pincode} onChange={(event) => update('pincode', event.target.value)} placeholder="Enter pincode" /></label>
        </section>
      </div>
      {error && <p className="create-pm-error" role="alert">{error}</p>}
      <div className="create-pm-actions"><button type="button" className="create-pm-cancel" onClick={() => navigate('/services')}>Cancel</button><button type="submit" disabled={busy}>{busy ? 'Creating...' : 'Create Service'}</button></div>
    </form>
  </section>;
}




