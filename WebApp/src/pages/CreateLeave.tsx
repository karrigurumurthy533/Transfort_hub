import React, { useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { applyForLeaveApi } from '../api/api.js';
import type { ApplyLeavePayload } from '../api/api.js';

export function CreateLeave() {
  const navigate = useNavigate();
  const employee = useSelector((state: RootState) => state.auth.user?.full_name || 'Unit Manager');
  const [leaveType, setLeaveType] = useState('Annual');
  const [duration, setDuration] = useState<'single' | 'multiple'>('single');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!startDate || (duration === 'multiple' && !endDate)) {
      setError('Select the leave date or date range.');
      return;
    }
    if (duration === 'multiple' && endDate < startDate) {
      setError('End date must be on or after the start date.');
      return;
    }
    setSubmitting(true);
    setError('');
    const payload: ApplyLeavePayload = {
      start_date: startDate,
      end_date: duration === 'single' ? startDate : endDate,
      reason: reason.trim(),
      leave_type: leaveType as ApplyLeavePayload['leave_type'],
    };
    try {
      await applyForLeaveApi(payload);
      const formatDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const dates = duration === 'single' ? formatDate(startDate) : `${formatDate(startDate)} - ${formatDate(endDate)}`;
      const createdLeave = [employee, `${leaveType} leave`, dates, 'Pending'];
      navigate('/leaves', { replace: true, state: { createdLeave, reason } });
    } catch (failure) {
      const message = isAxiosError<{ message?: string; error?: { message?: string } }>(failure)
        ? failure.response?.data?.message || failure.response?.data?.error?.message || 'Could not submit leave request.'
        : failure instanceof Error ? failure.message : 'Could not submit leave request.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return <section className="create-pm-page create-um-page create-leave-page">
    <form className="create-pm-form create-um-form" onSubmit={handleSubmit}>
      <div className="create-um-form-heading"><button type="button" className="create-um-back-arrow" aria-label="Go back" title="Go back" onClick={() => navigate(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h12"/></svg></button><div><h2>Add Leave</h2><span>Enter employee and leave details</span></div></div>
      <div className="create-um-columns">
        <section className="create-um-details"><h3>Leave details</h3>
          <label>Leave type<select value={leaveType} onChange={(event) => setLeaveType(event.target.value)}><option>Annual</option><option>Sick</option><option>Personal</option><option>Other</option></select></label>
          <label>Reason<textarea required maxLength={1000} rows={4} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Enter leave reason" /></label>
        </section>
        <section className="create-um-documents create-leave-period"><h3>Leave duration</h3><p>Choose a single day or a date range.</p>
          <div className="create-leave-duration-options"><label className={duration === 'single' ? 'selected' : ''}><input type="radio" name="leave-duration" value="single" checked={duration === 'single'} onChange={() => setDuration('single')} /><span>Single day</span></label><label className={duration === 'multiple' ? 'selected' : ''}><input type="radio" name="leave-duration" value="multiple" checked={duration === 'multiple'} onChange={() => setDuration('multiple')} /><span>Multiple days</span></label></div>
          {duration === 'single' ? <label>Leave date<input type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label> : <><label>Start date<input type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label>End date<input type="date" required min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label></>}
        </section>
      </div>
      {error && <p className="create-pm-error" role="alert">{error}</p>}
      <div className="create-pm-actions"><button type="button" className="create-pm-cancel" onClick={() => navigate('/leaves')} disabled={submitting}>Cancel</button><button type="submit" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit leave request'}</button></div>
    </form>
  </section>;
}
