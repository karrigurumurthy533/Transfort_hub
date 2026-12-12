import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { listLeavesApi, reviewLeaveApi } from '../api/api.js';
import type { LeaveRecord } from '../api/api.js';
import type { RootState } from '../store/store';
import { DataTablePage } from './DataTablePage';

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function LeavesPage() {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [savingId, setSavingId] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    listLeavesApi()
      .then((response) => { if (active) setLeaves(response.leaves ?? []); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load leave requests.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function canReview(leave: LeaveRecord) {
    if (leave.status !== 'pending') return false;
    const reviewerRole = leave.current_reviewer_role ?? (leave.applicant_role === 'driver' ? 'unit_manager' : 'admin');
    if (role === 'admin') return true;
    if (role === 'project_manager') return ['project_manager_or_admin', 'project_manager'].includes(reviewerRole);
    return role === 'unit_manager' && reviewerRole === 'unit_manager';
  }

  async function updateLeave(leaveId: string, status: 'approved' | 'rejected') {
    setSavingId(leaveId);
    setActionError('');
    try {
      const response = await reviewLeaveApi(leaveId, status);
      setLeaves((current) => current.map((leave) => leave.id === leaveId ? { ...leave, ...response.leave, status } : leave));
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not update this leave request.');
    } finally {
      setSavingId('');
    }
  }

  const rows = leaves.map((leave) => [
    leave.applicant_name || leave.driver_name || 'Unknown applicant',
    leave.leave_type,
    `${formatDate(leave.start_date)}${leave.end_date !== leave.start_date ? ` – ${formatDate(leave.end_date)}` : ''}`,
    leave.reason,
    leave.status,
  ]);

  return <section className="leaves-page">
    {(error || actionError) && <p role="alert" className="form-error">{error || actionError}</p>}
    {loading && <div className="small-center-loader" role="status"><span className="small-center-spinner" aria-hidden="true"/><small>Loading leave requests…</small></div>}
    {!loading && <DataTablePage title="Leave Requests" description="Leave applications from your team." headerAction={<Link to="/leaves/new" className="data-add-button">+ Apply for Leave</Link>} summaries={[
      { label: 'Total Requests', value: String(leaves.length), change: 'Visible to your role', tone: 'blue' },
      { label: 'Pending', value: String(leaves.filter((leave) => leave.status === 'pending').length), change: 'Awaiting review', tone: 'amber' },
      { label: 'Approved', value: String(leaves.filter((leave) => leave.status === 'approved').length), change: 'Approved requests', tone: 'mint' },
      { label: 'Rejected', value: String(leaves.filter((leave) => leave.status === 'rejected').length), change: 'Rejected requests', tone: 'sky' },
    ]} columns={['Applicant', 'Leave Type', 'Dates', 'Reason', 'Status']} rows={rows} showAdd={false} rowAction={(_row, index) => {
      const leave = leaves[index];
      if (!leave || !canReview(leave)) return <span className="leave-no-action">—</span>;
      return <div className="leave-review-actions"><button type="button" className="leave-approve-button" disabled={savingId === leave.id} onClick={() => void updateLeave(leave.id, 'approved')}>{savingId === leave.id ? 'Saving…' : 'Approve'}</button><button type="button" className="leave-reject-button" disabled={savingId === leave.id} onClick={() => void updateLeave(leave.id, 'rejected')}>Reject</button></div>;
    }} />}
  </section>;
}
