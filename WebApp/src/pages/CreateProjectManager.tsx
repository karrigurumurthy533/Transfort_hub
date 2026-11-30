import React, { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { createProjectManagerApi } from '../api/api.js';

export function CreateProjectManager() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [createdCode, setCreatedCode] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await createProjectManagerApi({
        full_name: fullName,
        email,
        ...(gender ? { gender } : {}),
        ...(mobileNumber ? { mobile_number: mobileNumber } : {}),
        ...(fullAddress ? { full_address: fullAddress } : {}),
      });
      setCreatedCode(response.user.user_code);
    } catch (requestError) {
      if (axios.isAxiosError<{ error?: { message?: string } }>(requestError)) {
        setError(requestError.response?.data?.error?.message || (requestError.response
          ? 'Could not create the Project Manager. Please check the submitted details and try again.'
          : 'Could not reach the API. Check the production API URL, CORS settings, and server status.'));
      } else {
        setError('Could not create the Project Manager. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <section className="create-pm-page">
    <header className="create-pm-heading"><div><span>ADMINISTRATION</span><h1>Create Project Manager</h1><p>A random temporary password will be emailed to the new account.</p></div><Link to="/users" className="create-pm-back">Back to users</Link></header>
    {createdCode ? (
      <div className="create-pm-success" role="status"><span className="create-pm-success-icon">✓</span><div><h2>Project Manager created</h2><p>User code: <strong>{createdCode}</strong></p><p>A temporary password was sent to <strong>{email}</strong>.</p></div><button type="button" onClick={() => navigate('/users')}>Done</button></div>
    ) : (
      <form className="create-pm-form" onSubmit={handleSubmit}>
        <div className="create-pm-form-heading"><h2>Project Manager details</h2><span>Role: PM</span></div>
        <label>Full Name<input required maxLength={160} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Enter full name" /></label>
        <label>Email<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label>
        <div className="create-pm-two-columns"><label>Gender<select value={gender} onChange={(event) => setGender(event.target.value)}><option value="">Select gender</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label><label>Mobile Number<input type="tel" maxLength={32} value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} placeholder="Enter mobile number" /></label></div>
        <label>Full Address<textarea maxLength={2000} rows={3} value={fullAddress} onChange={(event) => setFullAddress(event.target.value)} placeholder="Enter full address" /></label>
        <p className="create-pm-code-note">User code will be generated automatically (for example, <strong>PRO-1001</strong>). A temporary password will be sent to the email above.</p>
        {error && <p className="create-pm-error" role="alert">{error}</p>}
        <div className="create-pm-actions"><button type="button" className="create-pm-cancel" onClick={() => navigate('/users')}>Cancel</button><button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create Project Manager'}</button></div>
      </form>
    )}
  </section>;
}
