import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { listTeamAttendanceApi } from '../api/api.js';
import type { TeamAttendanceRecord } from '../api/api.js';

function localDateInput(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(value?: string | null) {
  return value ? new Date(value).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—';
}

function formatDuration(seconds?: number | null) {
  if (seconds == null) return 'In progress';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

export function AttendanceManagement() {
  const today = localDateInput(new Date());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [records, setRecords] = useState<TeamAttendanceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listTeamAttendanceApi({ from: from || undefined, to: to || undefined, limit: 200 });
      setRecords(response.attendance ?? []);
      setTotal(response.total ?? response.attendance?.length ?? 0);
    } catch (cause) {
      setError(axios.isAxiosError<{ error?: { message?: string } }>(cause)
        ? cause.response?.data?.error?.message || 'Could not load attendance records.'
        : 'Could not load attendance records.');
    } finally { setLoading(false); }
  }, [from, to]);

  useEffect(() => { void loadAttendance(); }, [loadAttendance]);

  const completed = records.filter((record) => record.check_out_at).length;
  const inProgress = records.length - completed;

  return <section className="vehicle-admin-page">
    <header className="vehicle-admin-heading"><div><span>TEAM OPERATIONS</span><h1>Attendance</h1><p>Attendance records for drivers in your authorized scope.</p></div><button type="button" onClick={() => void loadAttendance()} disabled={loading}>Refresh</button></header>
    <section className="attendance-summary-grid">
      <article><small>Records in range</small><strong>{total}</strong></article>
      <article><small>Checked out</small><strong>{completed}</strong></article>
      <article><small>In progress</small><strong>{inProgress}</strong></article>
    </section>
    <section className="vehicle-admin-card">
      <div className="attendance-filters"><label>From<input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} /></label><label>To<input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} /></label></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p className="vehicle-list-empty" role="status">Loading attendance…</p> : records.length === 0 ? <p className="vehicle-list-empty">No attendance records for this date range.</p> : <div className="vehicle-table-wrap"><table className="vehicle-table"><thead><tr><th>Driver</th><th>Unit Manager</th><th>Date</th><th>Check in</th><th>Check out</th><th>Duration</th><th>Status</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}>
        <td><strong>{record.driver?.full_name || 'Driver unavailable'}</strong><small>{record.driver?.user_code || ''}</small></td>
        <td>{record.driver?.unit_manager_name || 'Not assigned'}</td>
        <td>{formatDate(record.attendance_date)}</td><td>{formatTime(record.check_in_at)}</td><td>{formatTime(record.check_out_at)}</td><td>{formatDuration(record.duration_seconds)}</td>
        <td><span className={`attendance-status${record.check_out_at ? ' is-complete' : ' is-active'}`}>{record.check_out_at ? 'Completed' : 'In progress'}</span></td>
      </tr>)}</tbody></table></div>}
      {!loading && total > records.length && <p className="vehicle-list-empty">Showing {records.length} of {total} records. Narrow the date range to view records.</p>}
    </section>
  </section>;
}
